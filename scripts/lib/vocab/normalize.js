const CONTROL_OR_REPLACEMENT = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uFFFD]/u;
const LATIN_LETTER = /\p{Script=Latin}/u;

export function normalizeSurface(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .trim()
    .replace(/\s+/gu, " ");
}

export function normalizeSearchKey(value) {
  return normalizeSurface(value).toLocaleLowerCase("en");
}

export function inspectUnicode(value) {
  const text = String(value ?? "");
  const flags = [];
  if (!text) flags.push("empty");
  if (text !== text.normalize("NFKC")) flags.push("non_nfkc");
  if (CONTROL_OR_REPLACEMENT.test(text)) flags.push("invalid_unicode");
  if (/\s{2,}/u.test(text) || text !== text.trim()) flags.push("irregular_whitespace");
  return flags;
}

export function hasLatinLetter(value) {
  return LATIN_LETTER.test(String(value ?? ""));
}

export function letterBucket(normalized) {
  const first = String(normalized || "").charAt(0);
  if (first >= "a" && first <= "z") return first;
  if (first >= "0" && first <= "9") return "0-9";
  return "other";
}

export function stableCompare(left, right) {
  const a = String(left);
  const b = String(right);
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
