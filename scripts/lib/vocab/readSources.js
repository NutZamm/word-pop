import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { SOURCE_PATHS, resolveProjectPath } from "./paths.js";
import { readDecodedFile, sha256File } from "./io.js";
import { parseTable, visitDelimitedRows } from "./tsv.js";
import { normalizeSearchKey, normalizeSurface } from "./normalize.js";

function fileMeta(projectRoot, parts, extra = {}) {
  const absolutePath = resolveProjectPath(projectRoot, parts);
  if (!existsSync(absolutePath)) {
    return {
      path: parts.join("/"),
      available: false,
      bytes: null,
      sha256: null,
      ...extra
    };
  }
  return {
    path: parts.join("/"),
    available: true,
    bytes: readDecodedFile(absolutePath, false).bytes,
    sha256: sha256File(absolutePath),
    ...extra
  };
}

export function hashProtectedSources(projectRoot) {
  const hashes = {};
  Object.entries(SOURCE_PATHS).forEach(([key, parts]) => {
    const absolutePath = resolveProjectPath(projectRoot, parts);
    hashes[key] = existsSync(absolutePath) ? sha256File(absolutePath) : null;
  });
  return hashes;
}

export function readLinguabaseVocabulary(projectRoot) {
  const filePath = resolveProjectPath(projectRoot, SOURCE_PATHS.linguabaseVocabulary);
  const decoded = readDecodedFile(filePath, true);
  const records = [];
  visitDelimitedRows(decoded.text, "\t", (values, recordNumber) => {
    if (recordNumber === 0) return;
    records.push({
      word: values[0] || "",
      familiarityScore: values[1] || "",
      familiarityRank: values[2] || "",
      inCore: values[3] || "",
      coreRank: values[4] || "",
      isMwe: values[5] || "",
      nChars: values[6] || "",
      nWords: values[7] || ""
    });
  });
  return {
    records,
    meta: {
      ...fileMeta(projectRoot, SOURCE_PATHS.linguabaseVocabulary, { compression: "gzip" }),
      rows: records.length
    }
  };
}

export function readLinguabaseScores(projectRoot) {
  const filePath = resolveProjectPath(projectRoot, SOURCE_PATHS.linguabaseScores);
  const decoded = readDecodedFile(filePath, true);
  const byWord = new Map();
  let rows = 0;
  let headers = [];
  visitDelimitedRows(decoded.text, "\t", (values, recordNumber) => {
    if (recordNumber === 0) {
      headers = values.map((value) => value.trim());
      return;
    }
    rows += 1;
    const record = {};
    headers.forEach((header, index) => {
      record[header] = values[index] == null ? "" : values[index];
    });
    const word = record.word || "";
    if (!byWord.has(word)) byWord.set(word, record);
  });
  return {
    byWord,
    meta: {
      ...fileMeta(projectRoot, SOURCE_PATHS.linguabaseScores, { compression: "gzip" }),
      rows,
      uniqueExactWords: byWord.size
    }
  };
}

export function readLinguabaseFamilies(projectRoot) {
  const filePath = resolveProjectPath(projectRoot, SOURCE_PATHS.linguabaseFamilies);
  const decoded = readDecodedFile(filePath, true);
  const rows = [];
  visitDelimitedRows(decoded.text, "\t", (values, recordNumber) => {
    if (recordNumber === 0) return;
    rows.push({
      word: values[0] || "",
      relatives: values[1] || ""
    });
  });
  return {
    rows,
    meta: {
      ...fileMeta(projectRoot, SOURCE_PATHS.linguabaseFamilies, { compression: "gzip" }),
      rows: rows.length
    }
  };
}

function readLegacyGlobal(projectRoot, parts, globalName) {
  const filePath = resolveProjectPath(projectRoot, parts);
  const source = readFileSync(filePath, "utf8");
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, {
    filename: parts.join("/"),
    timeout: 5000
  });
  return sandbox.window[globalName];
}

export function readWordPopStarter(projectRoot) {
  const data = readLegacyGlobal(projectRoot, SOURCE_PATHS.starterWords, "WORD_POP_DATA");
  const learning = readLegacyGlobal(
    projectRoot,
    SOURCE_PATHS.learningContent,
    "WORD_POP_LEARNING"
  );
  const words = Array.isArray(data && data.words) ? data.words : [];
  const categories = Array.isArray(data && data.categories) ? data.categories : [];
  const learningVocabulary = Array.isArray(learning && learning.vocabulary)
    ? learning.vocabulary
    : [];
  const learningById = new Map(
    learningVocabulary.map((item) => [normalizeSearchKey(item && item.id), item])
  );

  return {
    words: words.map((item) => ({
      id: item.id,
      word: item.word,
      meaning: item.meaning || null,
      example: item.example || null,
      exampleTh: item.exampleTh || null,
      category: item.category || null,
      runtimeLevel: item.level || null,
      runtimePhonetic: item.phonetic || null
    })),
    categories,
    learningById,
    extraLearningIds: learningVocabulary
      .map((item) => item && item.id)
      .filter((id) => id && !words.some((word) => word.id === id)),
    meta: {
      words: fileMeta(projectRoot, SOURCE_PATHS.starterWords),
      learning: fileMeta(projectRoot, SOURCE_PATHS.learningContent),
      starterCount: words.length,
      learningCount: learningVocabulary.length
    }
  };
}

function readOptionalCsv(projectRoot, parts) {
  const absolutePath = resolveProjectPath(projectRoot, parts);
  if (!existsSync(absolutePath)) {
    return { available: false, rows: [], meta: fileMeta(projectRoot, parts) };
  }
  const decoded = readDecodedFile(absolutePath, false);
  const table = parseTable(decoded.text, ",");
  return {
    available: true,
    rows: table.rows,
    headers: table.headers,
    meta: {
      ...fileMeta(projectRoot, parts),
      rows: table.rows.length,
      encodingNote: "inspected locally; not copied into the public database"
    }
  };
}

export function readQuarantineSources(projectRoot) {
  const octanovePrimary = readOptionalCsv(projectRoot, SOURCE_PATHS.octanoveProfile);
  const octanove = octanovePrimary.available
    ? octanovePrimary
    : readOptionalCsv(projectRoot, SOURCE_PATHS.octanoveAlt);
  const cefrj = readOptionalCsv(projectRoot, SOURCE_PATHS.cefrj);
  const snapshotPath = resolveProjectPath(projectRoot, SOURCE_PATHS.snapshot);
  const snapshot = JSON.parse(readFileSync(snapshotPath, "utf8"));

  return {
    cefrj,
    octanove,
    snapshot: {
      records: Array.isArray(snapshot) ? snapshot : [],
      meta: {
        ...fileMeta(projectRoot, SOURCE_PATHS.snapshot),
        rows: Array.isArray(snapshot) ? snapshot.length : 0
      }
    }
  };
}

export function summarizeQuarantine(quarantine, linguabaseNormalized) {
  function overlap(rows, getWord) {
    const unique = new Set();
    rows.forEach((row) => {
      const key = normalizeSearchKey(getWord(row));
      if (key) unique.add(key);
    });
    let shared = 0;
    unique.forEach((word) => {
      if (linguabaseNormalized.has(word)) shared += 1;
    });
    return { unique: unique.size, overlapWithLinguabase: shared };
  }

  return {
    cefrj: {
      available: quarantine.cefrj.available,
      rows: quarantine.cefrj.rows.length,
      ...overlap(quarantine.cefrj.rows, (row) => row.headword),
      mergedIntoPublicDatabase: false
    },
    octanove: {
      available: quarantine.octanove.available,
      rows: quarantine.octanove.rows.length,
      ...overlap(quarantine.octanove.rows, (row) => row.headword),
      mergedIntoPublicDatabase: false
    },
    snapshot: {
      rows: quarantine.snapshot.records.length,
      ...overlap(quarantine.snapshot.records, (row) => row && row.word),
      mergedIntoPublicDatabase: false
    }
  };
}

export function collectSourceInventory(projectRoot) {
  return {
    linguabaseVocabulary: fileMeta(projectRoot, SOURCE_PATHS.linguabaseVocabulary, {
      compression: "gzip"
    }),
    linguabaseScores: fileMeta(projectRoot, SOURCE_PATHS.linguabaseScores, {
      compression: "gzip"
    }),
    linguabaseFamilies: fileMeta(projectRoot, SOURCE_PATHS.linguabaseFamilies, {
      compression: "gzip"
    }),
    cefrj: fileMeta(projectRoot, SOURCE_PATHS.cefrj),
    octanove: existsSync(resolveProjectPath(projectRoot, SOURCE_PATHS.octanoveProfile))
      ? fileMeta(projectRoot, SOURCE_PATHS.octanoveProfile)
      : fileMeta(projectRoot, SOURCE_PATHS.octanoveAlt),
    snapshot: fileMeta(projectRoot, SOURCE_PATHS.snapshot),
    starterWords: fileMeta(projectRoot, SOURCE_PATHS.starterWords),
    learningContent: fileMeta(projectRoot, SOURCE_PATHS.learningContent)
  };
}

export { normalizeSurface, normalizeSearchKey, path };
