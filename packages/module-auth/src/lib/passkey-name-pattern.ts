/** Any character but a control character, with no lone surrogate; compiles under the u and v flags and without a flag. */
export const passkeyNamePattern =
  '^(?:[^\\x00-\\x1F\\x7F-\\x9F\\uD800-\\uDFFF]|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF])*$';
