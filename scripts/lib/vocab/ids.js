import { createHash } from "node:crypto";
import { normalizeSurface } from "./normalize.js";

function encodeIdBody(surface) {
  const normalized = normalizeSurface(surface);
  let body = "";
  for (const character of normalized) {
    if (/[A-Za-z0-9]/.test(character)) {
      body += character;
    } else if (character === " ") {
      body += "_";
    } else if (character === "-" || character === ".") {
      body += character;
    } else {
      body += "_" + character.codePointAt(0).toString(16) + "_";
    }
  }
  body = body.replace(/_+/g, "_").replace(/^_|_$/g, "");
  return body || "empty";
}

function shortHash(value) {
  return createHash("sha256").update(value).digest("hex").slice(0, 10);
}

export function createStableId(prefix, surface, usedIds) {
  const base = prefix + encodeIdBody(surface);
  if (!usedIds.has(base)) {
    usedIds.add(base);
    return base;
  }

  const withHash = base + "_" + shortHash(normalizeSurface(surface));
  if (!usedIds.has(withHash)) {
    usedIds.add(withHash);
    return withHash;
  }

  let counter = 2;
  while (usedIds.has(withHash + "_" + counter)) counter += 1;
  const unique = withHash + "_" + counter;
  usedIds.add(unique);
  return unique;
}

export function wordIdFor(surface, usedIds) {
  return createStableId("word_", surface, usedIds);
}

export function familyIdFor(surface, usedIds) {
  return createStableId("family_", surface, usedIds);
}

export function senseIdFor(wordId, index) {
  return wordId + "_sense_" + String(index + 1).padStart(2, "0");
}
