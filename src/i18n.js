// Multi-language messages shown by the code (action results, toasts, status):
// English is mandatory, the SDK lets Gladys pick the user's language.

/** Build a `{ en, fr, de, es }` message. */
export function msg(en, fr, de, es) {
  return { en, fr, de, es };
}
