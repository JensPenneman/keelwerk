import { decodeBase64Url } from '@keelwerk/core/wire';
import { parseClientData } from './parse-client-data.ts';

/** The `challenge` member (an own string) of base64url client data, or undefined when it cannot be read. */
export function clientDataChallenge(clientDataJson: string): string | undefined {
  const bytes = decodeBase64Url(clientDataJson);
  const data = bytes === undefined ? undefined : parseClientData(bytes);
  if (data === undefined || !Object.hasOwn(data, 'challenge')) return undefined;
  const challenge = Reflect.get(data, 'challenge');
  return typeof challenge === 'string' ? challenge : undefined;
}
