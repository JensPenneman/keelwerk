/**
 * The text every write of the file sink starts with, followed by a line feed (WP-81): a tab and
 * `{"type":"write"}`. It ends whatever line came before: a line cut off by a write that failed ends
 * with it, a complete line is followed by it on a line of its own. Stored, final once written.
 */
export const ledgerWriteMark = '\t{"type":"write"}';
