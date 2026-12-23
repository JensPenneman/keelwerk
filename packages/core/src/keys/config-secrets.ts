import type { Scope } from '../storage/scope.ts';
import type { StorageScope } from '../storage/storage-scope.ts';
import { defaultRandomSource } from './default-random-source.ts';
import type { DeriveScopeKey } from './derive-scope-key.ts';
import { openKwe } from './open-kwe.ts';
import type { RandomSource } from './random-source.ts';
import { sealKwe } from './seal-kwe.ts';

const prefix = 'kwc1';
/** The version of the backend-key derivation the stored text records; opening refuses any other. */
const keyVersion = '1';
const infoOf = (version: string): string => `keelwerk/config-secret/${version}`;

/** The scope whose key seals a text: the tenant's for a tenant's override, else the backend's. */
const scopeOf = (binding: ConfigSecretBinding): StorageScope =>
  binding.tenantId === undefined
    ? { level: 'backend', backendId: binding.backendId }
    : { level: 'tenant', backendId: binding.backendId, tenantId: binding.tenantId };

const bindingOf = (binding: ConfigSecretBinding) => ({
  namespace: 'config',
  streamId: binding.tenantId ?? binding.backendId,
  eventId: binding.moduleId,
  field: binding.field,
});

/**
 * Seals a module configuration secret under the backend key (5.7, S-70): AES-256-GCM through
 * `sealKwe` with a key derived from the backend's key, the backend, module and field as associated
 * data. The stored text is `kwc1.<backend id>.<module id>.<field>.<key version>.<nonce>.<ciphertext>`;
 * a tenant's override (G10) is sealed under the tenant's key and names the tenant after the backend:
 * `kwc1.<backend id>.<tenant id>.<module id>.<field>.<key version>.<nonce>.<ciphertext>`. Module ids
 * and field names contain no dot.
 */
async function seal(
  derive: DeriveScopeKey,
  binding: ConfigSecretBinding,
  plain: string,
  random: RandomSource = defaultRandomSource,
): Promise<string> {
  const material = await derive(scopeOf(binding), infoOf(keyVersion), 32);
  const envelope = sealKwe(
    { id: binding.tenantId ?? binding.backendId, material },
    new TextEncoder().encode(plain),
    bindingOf(binding),
    random,
    1,
  );
  return [
    prefix,
    binding.backendId,
    ...(binding.tenantId === undefined ? [] : [binding.tenantId]),
    binding.moduleId,
    binding.field,
    keyVersion,
    envelope.n,
    envelope.c,
  ].join('.');
}

/** Whether a reference text is a sealed configuration secret. */
function isText(text: string): boolean {
  return text.startsWith(`${prefix}.`);
}

/** What a sealed text names, `undefined` when it is malformed: 7 parts for a backend, 8 for a tenant. */
function parse(text: string): ParsedConfigSecret | undefined {
  const [version, backendId, ...rest] = text.split('.');
  if (version !== prefix || (rest.length !== 5 && rest.length !== 6)) return undefined;
  const tenantId = rest.length === 6 ? rest.shift() : undefined;
  const [moduleId, field, key, n, c] = rest;
  if (!backendId || tenantId === '' || !moduleId || !field || !key || !n || !c) return undefined;
  return {
    backendId,
    ...(tenantId === undefined ? {} : { tenantId }),
    moduleId,
    field,
    keyVersion: key,
    n,
    c,
  };
}

/**
 * Opens a sealed configuration secret; `undefined` when the text is malformed, records an unknown
 * key version or does not open. Pass a `derive` that does not create keys: a text naming a
 * backend without a key must not make one.
 */
async function open(derive: DeriveScopeKey, text: string): Promise<string | undefined> {
  const parsed = parse(text);
  if (parsed === undefined || parsed.keyVersion !== keyVersion) return undefined;
  const material = await derive(scopeOf(parsed), infoOf(parsed.keyVersion), 32);
  const plain = openKwe(
    { $kwe: 1, k: parsed.tenantId ?? parsed.backendId, n: parsed.n, c: parsed.c },
    material,
    bindingOf(parsed),
  );
  if (plain === undefined) return undefined;
  return new TextDecoder().decode(plain);
}

/** What names one configuration secret: the backend, the tenant of an override, the module and the field. */
interface ConfigSecretBinding {
  readonly backendId: string;
  /** A tenant's override (G10): the text names the tenant and is sealed under the tenant's key. */
  readonly tenantId?: string;
  readonly moduleId: string;
  readonly field: string;
}

/** A parsed configuration secret text. */
interface ParsedConfigSecret extends ConfigSecretBinding {
  readonly keyVersion: string;
  readonly n: string;
  readonly c: string;
}

/** Whether a parsed text opens in `scope`: the scope's backend, and for a tenant's text that tenant only. */
function belongsTo(parsed: ParsedConfigSecret, scope: Scope): boolean {
  if (scope.level !== 'backend' && scope.level !== 'tenant') return false;
  if (parsed.backendId !== scope.backendId) return false;
  return (
    parsed.tenantId === undefined ||
    (scope.level === 'tenant' && scope.tenantId === parsed.tenantId)
  );
}

/** Module configuration secrets under the backend key (5.7, S-70): `seal` at `createBackend`, `open` at reveal, `isText` to tell the form, `parse` to read what a text names. */
export const configSecrets: {
  readonly seal: typeof seal;
  readonly open: typeof open;
  readonly isText: typeof isText;
  readonly parse: typeof parse;
  readonly belongsTo: typeof belongsTo;
} = { seal, open, isText, parse, belongsTo };
