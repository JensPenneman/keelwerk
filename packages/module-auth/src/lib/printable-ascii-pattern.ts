/** Printable ASCII; refuses a lone surrogate, so no digest of the input throws. */
export const printableAsciiPattern = '^[\\x20-\\x7E]*$';
