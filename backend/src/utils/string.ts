/** Escapes regex metacharacters so user input can be used in a RegExp safely. */
export const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
