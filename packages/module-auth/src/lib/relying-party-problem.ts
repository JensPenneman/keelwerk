const hostName =
  /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;
const lastLabelWithLetter = /(^|\.)[a-z0-9-]*[a-z][a-z0-9-]*$/;
const maxOrigins = 8;

function originProblem(origin: string, rpId: string): string | undefined {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return `The origin ${origin} is not an origin.`;
  }
  if (url.origin !== origin) return `The origin ${origin} must be scheme, host and port only.`;
  const own = url.hostname === rpId || url.hostname.endsWith(`.${rpId}`);
  if (url.protocol === 'https:' && own) return undefined;
  if (url.protocol === 'http:' && rpId === 'localhost' && url.hostname === 'localhost') {
    return undefined;
  }
  return `The origin ${origin} is not https on the relying party id or a host under it.`;
}

/**
 * Why a relying party id and its origins are not acceptable (17.2.2), or undefined when they are:
 * a lower-case host name that is no IP address, and one to eight origins that are https on that
 * host or a host under it (http only for localhost), each exactly as `new URL` spells its origin.
 */
export function relyingPartyProblem(rpId: string, origins: readonly string[]): string | undefined {
  if (!hostName.test(rpId) || !lastLabelWithLetter.test(rpId)) {
    return 'The relying party id must be a lower-case host name, not an IP address.';
  }
  if (origins.length < 1 || origins.length > maxOrigins) {
    return `There must be between 1 and ${maxOrigins} origins.`;
  }
  for (const origin of origins) {
    const problem = originProblem(origin, rpId);
    if (problem !== undefined) return problem;
  }
  return undefined;
}
