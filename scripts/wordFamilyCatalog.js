import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const FAMILY_SOURCE_PATH = [
  "data_sources",
  "linguabase",
  "word_families.core.tsv.gzip"
];
const VOCABULARY_SOURCE_PATH = [
  "data_sources",
  "linguabase",
  "vocabulary.core.tsv.gzip"
];
const SCORES_SOURCE_PATH = [
  "data_sources",
  "linguabase",
  "scores_labels.core.tsv.gzip"
];

function normalizeWord(value) {
  return String(value || "").normalize("NFC").trim().toLowerCase();
}

function parseTsvLine(line) {
  const fields = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "\t" && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += character;
    }
  }

  fields.push(field);
  return fields;
}

function visitGzipTsv(projectRoot, relativePath, requiredColumns, visitor) {
  const filePath = path.join(projectRoot, ...relativePath);
  let source;
  try {
    source = gunzipSync(readFileSync(filePath)).toString("utf8");
  } catch (error) {
    throw new Error(
      "Could not read Linguabase input " + relativePath.join("/") + ": " +
        (error && error.message ? error.message : String(error))
    );
  }

  const headerEnd = source.indexOf("\n");
  if (headerEnd === -1) {
    throw new Error("Linguabase TSV has no header: " + relativePath.join("/"));
  }

  const header = parseTsvLine(source.slice(0, headerEnd).replace(/\r$/, ""));
  const columnIndexes = requiredColumns.map((column) => header.indexOf(column));
  const missingColumns = requiredColumns.filter(
    (column, index) => columnIndexes[index] === -1
  );
  if (missingColumns.length) {
    throw new Error(
      "Linguabase TSV is missing columns in " +
        relativePath.join("/") +
        ": " +
        missingColumns.join(", ")
    );
  }

  let rows = 0;
  let offset = headerEnd + 1;
  while (offset < source.length) {
    let lineEnd = source.indexOf("\n", offset);
    if (lineEnd === -1) lineEnd = source.length;
    const line = source.slice(offset, lineEnd).replace(/\r$/, "");
    offset = lineEnd + 1;
    if (!line) continue;

    const fields = parseTsvLine(line);
    visitor(columnIndexes.map((index) => fields[index] || ""));
    rows += 1;
  }

  if (!rows) {
    throw new Error("Linguabase TSV is empty: " + relativePath.join("/"));
  }
  return rows;
}

function starterWordIds(projectRoot) {
  const source = readFileSync(
    path.join(projectRoot, "public", "legacy", "words.js"),
    "utf8"
  );
  const start = source.indexOf("words: [");
  const end = start === -1 ? -1 : source.indexOf("\n  ]", start);
  if (start === -1 || end === -1) {
    throw new Error("Could not identify Word Pop's built-in starter words");
  }

  const section = source.slice(start, end);
  const ids = Array.from(section.matchAll(/\bid:\s*"([^"]+)"/g), (match) =>
    normalizeWord(match[1])
  );
  if (!ids.length) {
    throw new Error("Word Pop's built-in starter deck contains no word IDs");
  }
  return new Set(ids);
}

export function buildWordFamilyCatalog(projectRoot) {
  const vocabulary = new Set();
  const vocabularyRows = visitGzipTsv(
    projectRoot,
    VOCABULARY_SOURCE_PATH,
    ["word"],
    ([word]) => {
      const normalized = normalizeWord(word);
      if (normalized) vocabulary.add(normalized);
    }
  );

  const safeWords = new Set();
  const scoreRows = visitGzipTsv(
    projectRoot,
    SCORES_SOURCE_PATH,
    ["word", "content_rating", "sensitivity", "kid_appropriate"],
    ([word, contentRating, sensitivityValue, kidAppropriateValue]) => {
      const normalized = normalizeWord(word);
      const sensitivity = Number(sensitivityValue);
      const kidAppropriate = Number(kidAppropriateValue);
      if (
        normalized &&
        contentRating.trim().toUpperCase() === "G" &&
        Number.isFinite(sensitivity) &&
        sensitivity >= 4 &&
        Number.isFinite(kidAppropriate) &&
        kidAppropriate >= 4
      ) {
        safeWords.add(normalized);
      }
    }
  );

  const starterIds = starterWordIds(projectRoot);
  const familyMembers = new Map();
  const familyRows = visitGzipTsv(
    projectRoot,
    FAMILY_SOURCE_PATH,
    ["word", "relatives"],
    ([headwordValue, relativesValue]) => {
      const headword = normalizeWord(headwordValue);
      if (
        !headword ||
        !starterIds.has(headword) ||
        !vocabulary.has(headword) ||
        !safeWords.has(headword)
      ) {
        return;
      }

      let relatives = familyMembers.get(headword);
      if (!relatives) {
        relatives = new Set();
        familyMembers.set(headword, relatives);
      }
      relativesValue.split("|").forEach((value) => {
        const relative = normalizeWord(value);
        if (
          relative &&
          relative !== headword &&
          vocabulary.has(relative) &&
          safeWords.has(relative)
        ) {
          relatives.add(relative);
        }
      });
    }
  );

  const families = Array.from(familyMembers.entries())
    .map(([headword, relatives]) => ({
      id: headword,
      headword,
      members: [headword, ...Array.from(relatives).sort()]
    }))
    .filter((family) => family.members.length > 1)
    .sort((first, second) => first.id.localeCompare(second.id, "en"));

  const uniqueIds = new Set(families.map((family) => family.id));
  if (!families.length || uniqueIds.size !== families.length) {
    throw new Error("Linguabase produced no valid Word Pop word families");
  }
  families.forEach((family) => {
    if (
      family.id !== family.headword ||
      family.id !== family.id.toLowerCase() ||
      family.members.some((member) => !vocabulary.has(member) || !safeWords.has(member))
    ) {
      throw new Error("Invalid or unsafe Word Pop family: " + family.id);
    }
  });

  return {
    source: "Linguabase core word families",
    license: "CC0 1.0 Universal",
    audienceFilter: {
      content_rating: "G",
      sensitivity_minimum: 4,
      kid_appropriate_minimum: 4
    },
    families,
    sourceRows: {
      vocabulary: vocabularyRows,
      scores: scoreRows,
      wordFamilies: familyRows
    }
  };
}
