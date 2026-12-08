import { canonicalizeJson, type StandardResult, type StandardSchemaV1 } from '@keelwerk/core';

const mostChars = 4096;

type Results = Readonly<Record<string, unknown>>;

function validate(value: unknown): StandardResult<Results> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { issues: [{ message: 'expected an object' }] };
  }
  try {
    if (canonicalizeJson(value).length > mostChars) {
      return { issues: [{ message: `is longer than ${mostChars} characters` }] };
    }
  } catch {
    return { issues: [{ message: 'is not plain JSON' }] };
  }
  return { value: value as Results };
}

const standard = {
  version: 1 as const,
  vendor: 'keelwerk',
  validate,
  /** Standard JSON Schema, so the surface can describe the field (section 16.2.3). */
  jsonSchema: { input: () => ({ type: 'object' }), output: () => ({ type: 'object' }) },
};

/**
 * The `clientExtensionResults` member of a browser's WebAuthn answer: a plain object of at most
 * 4096 characters of canonical JSON, whatever it holds. A value the command fingerprint cannot
 * canonicalise (an infinite number, a lone surrogate) is a validation issue here, never an internal
 * error later. The browser always sends it; no extension is acted on (a passkey is judged by its
 * signature, never by an extension), so the member is checked for size and then ignored.
 */
export const clientExtensionResults: StandardSchemaV1<Results, Results> = {
  '~standard': standard,
};
