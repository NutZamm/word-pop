import { hasLatinLetter, inspectUnicode, normalizeSurface } from "./normalize.js";

const RESTRICTED_RATINGS = new Set(["R", "X"]);

export function classifyWordQuality({
  surface,
  scores,
  casefoldCollision,
  missingScores,
  unicodeFlags
}) {
  const flags = [...unicodeFlags];
  const word = normalizeSurface(surface);

  if (!word) flags.push("missing_word");
  if (!hasLatinLetter(word)) flags.push("invalid_english_form");
  if (missingScores) flags.push("missing_scores");
  if (casefoldCollision) flags.push("casefold_collision");
  if (scores && RESTRICTED_RATINGS.has(String(scores.content_rating || "").toUpperCase())) {
    flags.push("restricted_content_rating");
  }
  if (scores && String(scores.content_rating || "").toUpperCase() === "PG-13") {
    flags.push("audience_review");
  }

  let status = "unverified";
  if (flags.includes("invalid_english_form") || flags.includes("missing_word") || flags.includes("invalid_unicode")) {
    status = "excluded";
  } else if (
    flags.includes("missing_scores") ||
    flags.includes("casefold_collision") ||
    flags.includes("restricted_content_rating") ||
    flags.includes("non_nfkc") ||
    flags.includes("irregular_whitespace")
  ) {
    status = "needs_review";
  }

  return {
    status,
    needsReview: status === "needs_review" || status === "excluded",
    flags: Array.from(new Set(flags)).sort()
  };
}

export function classifyFamilyQuality(flags) {
  const unique = Array.from(new Set(flags)).sort();
  let status = "unverified";
  if (
    unique.includes("missing_headword_reference") ||
    unique.includes("duplicate_relatives") ||
    unique.includes("self_reference") ||
    unique.includes("missing_member_reference") ||
    unique.includes("ambiguous_member_reference")
  ) {
    status = "needs_review";
  }
  return {
    status,
    needsReview: status === "needs_review",
    flags: unique
  };
}

export function unicodeFlagsFor(value) {
  return inspectUnicode(value);
}
