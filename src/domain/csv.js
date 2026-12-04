/**
 * CSV for the flashcard app import: header `English;German;Notes`, one phrase per line, CRLF line ends.
 * A field containing ; " or a line break is quoted, inner quotes doubled (RFC 4180 with ; as separator).
 */
const HEADER = "English;German;Notes";

const field = v => {
  const s = String(v ?? "").trim();
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export const toCsv = phrases =>
  [HEADER, ...phrases.map(p => [p.en, p.de, p.kontext].map(field).join(";"))].join("\r\n") + "\r\n";
