/** Base64url text without padding; refuses a lone surrogate, so no digest of the input throws. */
export const base64urlPattern = '^[A-Za-z0-9_-]*$';
