import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { QUALITY_STATUSES } from "../src/data/vocabulary/types/vocabulary.js";
import { wordIdBucket } from "../src/data/vocabulary/indexes/buildIndexes.js";
import { PUBLISHABLE_SOURCE_IDS, QUARANTINED_SOURCE_IDS } from "./lib/vocab/licensing.js";
import { publicDatabaseRoot } from "./lib/vocab/paths.js";
import { hashProtectedSources } from "./lib/vocab/readSources.js";
import { writeJson } from "./lib/vocab/io.js";

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function walkJson(root) {
  const files = [];
  function walk(current, prefix = "") {
    readdirSync(current, { withFileTypes: true }).forEach((entry) => {
      const relative = prefix ? prefix + "/" + entry.name : entry.name;
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) walk(absolute, relative);
      else if (entry.name.endsWith(".json")) files.push(relative);
    });
  }
  walk(root);
  return files.sort();
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function validateVocabularyDatabase(projectRoot) {
  const databaseRoot = publicDatabaseRoot(projectRoot);
  const errors = [];
  const warnings = [];

  if (!existsSync(databaseRoot)) {
    return { ok: false, errors: ["Public vocabulary database is missing"], warnings };
  }

  const requiredFiles = [
    "manifest.json",
    "vocabulary-index.json",
    "sources.json",
    "statistics.json",
    "audit-report.json",
    "indexes/alphabetical.json",
    "indexes/families.json",
    "levels/cefr.json",
    "categories/index.json",
    "review/needs-review.json",
    "review/excluded.json",
    "metadata/legacy-id-map.json"
  ];
  requiredFiles.forEach((relative) => {
    if (!existsSync(path.join(databaseRoot, relative))) {
      errors.push("Missing required file: " + relative);
    }
  });
  if (errors.length) return { ok: false, errors, warnings };

  const manifest = readJson(path.join(databaseRoot, "manifest.json"));
  const index = readJson(path.join(databaseRoot, "vocabulary-index.json"));
  const familyIndex = readJson(path.join(databaseRoot, "indexes/families.json"));
  const wordToFamilies = {};
  const wordFamilyBuckets = familyIndex.wordToFamilies && typeof familyIndex.wordToFamilies === "object"
    ? familyIndex.wordToFamilies
    : {};
  Object.entries(wordFamilyBuckets).forEach(([bucket, relative]) => {
    if (typeof relative !== "string" || !existsSync(path.join(databaseRoot, relative))) {
      errors.push("Missing word-to-family index for bucket " + bucket);
      return;
    }
    const bucketIndex = readJson(path.join(databaseRoot, relative));
    if (!isPlainObject(bucketIndex.wordToFamilies)) {
      errors.push("Word-to-family bucket has no map: " + relative);
      return;
    }
    Object.entries(bucketIndex.wordToFamilies).forEach(([wordId, familyIds]) => {
      if (wordIdBucket(wordId) !== bucket) {
        errors.push(wordId + " is stored in the wrong word-to-family bucket");
      }
      if (!Array.isArray(familyIds)) {
        errors.push(wordId + " has an invalid family id list");
        return;
      }
      wordToFamilies[wordId] = familyIds;
    });
  });
  const cefrIndex = readJson(path.join(databaseRoot, "levels/cefr.json"));
  const sources = readJson(path.join(databaseRoot, "sources.json"));
  const statistics = readJson(path.join(databaseRoot, "statistics.json"));
  const legacyMap = readJson(path.join(databaseRoot, "metadata/legacy-id-map.json"));

  const wordsById = new Map();
  const seenNormalized = new Map();
  let loadedWords = 0;

  manifest.chunks.words.forEach((chunkInfo) => {
    const chunkPath = path.join(databaseRoot, chunkInfo.path);
    if (!existsSync(chunkPath)) {
      errors.push("Missing word chunk: " + chunkInfo.path);
      return;
    }
    const chunk = readJson(chunkPath);
    if (!Array.isArray(chunk.words)) {
      errors.push("Word chunk has no words array: " + chunkInfo.path);
      return;
    }
    if (chunk.words.length !== chunkInfo.count) {
      errors.push("Word chunk count mismatch: " + chunkInfo.path);
    }
    chunk.words.forEach((word) => {
      loadedWords += 1;
      if (!word || typeof word.id !== "string" || !/^word_[A-Za-z0-9._-]+$/.test(word.id)) {
        errors.push("Invalid word id in " + chunkInfo.path);
        return;
      }
      if (wordsById.has(word.id)) errors.push("Duplicate word id: " + word.id);
      wordsById.set(word.id, word);

      ["word", "normalized", "lemmaStatus"].forEach((field) => {
        if (typeof word[field] !== "string" || !word[field]) {
          errors.push(word.id + " missing " + field);
        }
      });
      if (!isPlainObject(word.pronunciation) || !("ipa" in word.pronunciation)) {
        errors.push(word.id + " has invalid pronunciation");
      }
      ["partOfSpeech", "meanings", "senses", "examples", "cefr", "categories", "synonyms", "relatedWords", "tags", "sources", "legacyIds"].forEach((field) => {
        if (!Array.isArray(word[field])) errors.push(word.id + " field " + field + " is not an array");
      });
      if (!isPlainObject(word.wordFamily) || !Array.isArray(word.wordFamily.members)) {
        errors.push(word.id + " has invalid wordFamily");
      }
      if (!isPlainObject(word.quality) || !QUALITY_STATUSES.includes(word.quality.status)) {
        errors.push(word.id + " has invalid quality status");
      }
      if (!Array.isArray(word.sources) || word.sources.length === 0) {
        errors.push(word.id + " is missing source attribution");
      } else {
        word.sources.forEach((source) => {
          if (!source || !PUBLISHABLE_SOURCE_IDS.has(source.id)) {
            errors.push(word.id + " uses non-publishable source " + (source && source.id));
          }
          if (source && QUARANTINED_SOURCE_IDS.has(source.id)) {
            errors.push(word.id + " mixes quarantined source " + source.id);
          }
        });
      }
      if (Array.isArray(word.cefr) && word.cefr.length) {
        errors.push(word.id + " has CEFR values before licensing clearance");
      }
      if (Array.isArray(word.tags) && word.tags.some((tag) => String(tag).toLowerCase().includes("tgat"))) {
        errors.push(word.id + " has a TGAT tag without a verified source");
      }
      if (word.pronunciation && word.pronunciation.ipa) {
        warnings.push(word.id + " has IPA; confirm source before treating as verified");
      }
      if (!seenNormalized.has(word.normalized)) seenNormalized.set(word.normalized, []);
      seenNormalized.get(word.normalized).push(word.id);
    });
  });

  if (loadedWords !== index.count) {
    errors.push("Loaded word count does not match vocabulary-index.json");
  }
  if (statistics.canonicalWords !== loadedWords) {
    errors.push("statistics.canonicalWords does not match loaded words");
  }

  index.records.forEach((record) => {
    if (!wordsById.has(record.id)) errors.push("Index id missing from chunks: " + record.id);
    if (!existsSync(path.join(databaseRoot, record.chunk))) {
      errors.push("Index points to missing chunk: " + record.chunk);
    }
  });

  const familiesById = new Map();
  let relationshipCount = 0;
  manifest.chunks.families.forEach((chunkInfo) => {
    const chunk = readJson(path.join(databaseRoot, chunkInfo.path));
    chunk.families.forEach((family) => {
      if (familiesById.has(family.id)) errors.push("Duplicate family id: " + family.id);
      familiesById.set(family.id, family);
      if (!/^family_[A-Za-z0-9._-]+$/.test(family.id)) {
        errors.push("Invalid family id: " + family.id);
      }
      if (family.source && family.source.id !== "linguabase-word-families-core") {
        errors.push(family.id + " has unexpected family source");
      }
      if (family.source && family.source.relationshipKind !== "heuristic") {
        errors.push(family.id + " does not mark relationships as heuristic");
      }
      const memberIds = new Set();
      family.members.forEach((member) => {
        if (member.wordId) {
          if (!wordsById.has(member.wordId)) {
            errors.push(family.id + " references missing word " + member.wordId);
          }
          if (memberIds.has(member.wordId)) {
            errors.push(family.id + " has duplicate member " + member.wordId);
          }
          memberIds.add(member.wordId);
        }
      });
      family.relationships.forEach((relationship) => {
        relationshipCount += 1;
        if (relationship.fromId && relationship.toId && relationship.fromId === relationship.toId) {
          warnings.push(family.id + " has a self-referencing relationship flagged for review");
        }
        if (relationship.toId && !wordsById.has(relationship.toId)) {
          errors.push(family.id + " relationship target missing: " + relationship.toId);
        }
        if (relationship.type !== "heuristic_relative") {
          errors.push(family.id + " has unsupported relationship type");
        }
      });
      if (family.inflections.length || family.derivatives.length) {
        warnings.push(family.id + " has inflection/derivative labels; confirm they were sourced");
      }
      if (!familyIndex.familyLocations || familyIndex.familyLocations[family.id] !== chunkInfo.path) {
        errors.push(family.id + " is missing from familyLocations");
      }
    });
  });

  Object.entries(wordToFamilies).forEach(([wordId, familyIds]) => {
    if (!wordsById.has(wordId)) errors.push("Word-to-family index references missing word " + wordId);
    familyIds.forEach((familyId) => {
      if (!familiesById.has(familyId)) {
        errors.push(wordId + " references missing family " + familyId);
      }
    });
  });

  wordsById.forEach((word) => {
    word.wordFamily.familyIds.forEach((familyId) => {
      if (!familiesById.has(familyId)) {
        errors.push(word.id + " references missing family " + familyId);
      }
    });
    word.wordFamily.members.forEach((memberId) => {
      if (!wordsById.has(memberId)) {
        errors.push(word.id + " family member missing: " + memberId);
      }
    });
  });

  Object.entries(legacyMap).forEach(([legacyId, wordId]) => {
    if (!wordsById.has(wordId)) errors.push("Legacy id " + legacyId + " maps to missing " + wordId);
    const word = wordsById.get(wordId);
    if (word && !word.legacyIds.includes(legacyId)) {
      errors.push("Legacy id " + legacyId + " is not stored on " + wordId);
    }
  });

  ["A1", "A2", "B1", "B2", "C1", "C2"].forEach((level) => {
    if (!Array.isArray(cefrIndex.levels[level]) || cefrIndex.levels[level].length) {
      errors.push("Public CEFR index must remain empty for " + level);
    }
  });

  if (statistics.familyRelationships !== relationshipCount) {
    errors.push("statistics.familyRelationships does not match counted relationships");
  }
  if (statistics.wordFamilies !== familiesById.size) {
    errors.push("statistics.wordFamilies does not match loaded families");
  }

  const jsonFiles = walkJson(databaseRoot);
  let databaseBytes = 0;
  const maxGithubFileBytes = 100 * 1024 * 1024;
  jsonFiles.forEach((relative) => {
    const bytes = statSync(path.join(databaseRoot, relative)).size;
    databaseBytes += bytes;
    if (bytes > maxGithubFileBytes) {
      errors.push(relative + " exceeds GitHub's 100 MB file limit");
    }
  });

  const sourceHashes = hashProtectedSources(projectRoot);
  const report = {
    ok: errors.length === 0,
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 200),
    warnings: warnings.slice(0, 50),
    loadedWords,
    loadedFamilies: familiesById.size,
    relationshipCount,
    jsonFiles: jsonFiles.length,
    databaseBytes,
    sourceHashesPresent: Object.values(sourceHashes).filter(Boolean).length,
    publishableSources: sources.publishable.map((source) => source.id)
  };

  writeJson(path.join(databaseRoot, "metadata", "validation-report.json"), report, true);
  return report;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const report = validateVocabularyDatabase(projectRoot);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
