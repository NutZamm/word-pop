import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SCHEMA_VERSION, DATABASE_ID } from "../src/data/vocabulary/types/vocabulary.js";
import {
  buildAlphabeticalIndex,
  buildCategoryIndex,
  buildCefrIndex,
  buildFamilyIndex,
  writeSearchIndexes,
  writeWordToFamilyIndexes
} from "../src/data/vocabulary/indexes/buildIndexes.js";
import { familyIdFor, senseIdFor, wordIdFor } from "./lib/vocab/ids.js";
import {
  hashProtectedSources,
  readLinguabaseFamilies,
  readLinguabaseScores,
  readLinguabaseVocabulary,
  readQuarantineSources,
  readWordPopStarter,
  summarizeQuarantine
} from "./lib/vocab/readSources.js";
import { PUBLISHABLE_SOURCE_IDS, SOURCE_CATALOG } from "./lib/vocab/licensing.js";
import {
  letterBucket,
  normalizeSearchKey,
  normalizeSurface,
  stableCompare
} from "./lib/vocab/normalize.js";
import { classifyFamilyQuality, classifyWordQuality, unicodeFlagsFor } from "./lib/vocab/quality.js";
import {
  ensureDir,
  resetDir,
  sha256Text,
  stableStringify,
  writeJson
} from "./lib/vocab/io.js";
import { publicDatabaseRoot, quarantineRoot } from "./lib/vocab/paths.js";
import { buildVocabularyAuditReport } from "./auditVocabularySources.js";

const WORD_CHUNK_SIZE = 1500;
const FAMILY_CHUNK_SIZE = 800;
const PAGE_SIZE = 100;

function parseNumber(value) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseBoolean(value) {
  const text = String(value || "").trim().toLowerCase();
  if (text === "true") return true;
  if (text === "false") return false;
  return null;
}

function addSource(sources, id, fields) {
  const existing = sources.find((source) => source.id === id);
  if (existing) {
    fields.forEach((field) => {
      if (!existing.fields.includes(field)) existing.fields.push(field);
    });
    existing.fields.sort(stableCompare);
    return;
  }
  sources.push({ id, fields: Array.from(new Set(fields)).sort(stableCompare) });
}

function chunkPath(kind, bucket, index) {
  return path.posix.join(kind, bucket, String(index).padStart(3, "0") + ".json");
}

function assertSourcesUnchanged(before, after) {
  const changed = Object.keys(before).filter((key) => before[key] !== after[key]);
  if (changed.length) {
    throw new Error("Source files changed during database build: " + changed.join(", "));
  }
}

export function buildVocabularyDatabase(projectRoot) {
  const startedHashes = hashProtectedSources(projectRoot);
  const databaseRoot = publicDatabaseRoot(projectRoot);
  const quarantineDir = quarantineRoot(projectRoot);
  resetDir(databaseRoot);
  ensureDir(quarantineDir);

  console.error("[vocab] reading sources");
  const vocabulary = readLinguabaseVocabulary(projectRoot);
  const scores = readLinguabaseScores(projectRoot);
  const familiesSource = readLinguabaseFamilies(projectRoot);
  const starter = readWordPopStarter(projectRoot);
  const quarantine = readQuarantineSources(projectRoot);
  console.error("[vocab] sources loaded");

  const usedWordIds = new Set();
  const usedFamilyIds = new Set();
  const exactIndex = new Map();
  const casefoldIndex = new Map();
  const words = [];

  const starterByNormalized = new Map();
  starter.words.forEach((item) => {
    starterByNormalized.set(normalizeSearchKey(item.id || item.word), item);
  });

  vocabulary.records.forEach((record) => {
    const surface = normalizeSurface(record.word);
    const normalized = normalizeSearchKey(surface);
    if (!casefoldIndex.has(normalized)) casefoldIndex.set(normalized, []);
    casefoldIndex.get(normalized).push(surface);
  });

  vocabulary.records
    .slice()
    .sort((left, right) => {
      const byNormalized = stableCompare(
        normalizeSearchKey(left.word),
        normalizeSearchKey(right.word)
      );
      return byNormalized !== 0
        ? byNormalized
        : stableCompare(normalizeSurface(left.word), normalizeSurface(right.word));
    })
    .forEach((record) => {
      const surface = normalizeSurface(record.word);
      const normalized = normalizeSearchKey(surface);
      const score = scores.byWord.get(record.word) || scores.byWord.get(surface) || null;
      const casefoldCollision = (casefoldIndex.get(normalized) || []).length > 1;
      const unicodeFlags = unicodeFlagsFor(record.word).concat(unicodeFlagsFor(surface));
      const quality = classifyWordQuality({
        surface,
        scores: score,
        casefoldCollision,
        missingScores: !score,
        unicodeFlags
      });

      const id = wordIdFor(surface, usedWordIds);
      const sources = [];
      addSource(sources, SOURCE_CATALOG.linguabaseVocabulary.id, [
        "word",
        "familiarityScore",
        "familiarityRank",
        "inCore",
        "coreRank",
        "isMwe"
      ]);
      if (score) {
        addSource(sources, SOURCE_CATALOG.linguabaseScores.id, [
          "morphType",
          "contentRating",
          "sensitivity",
          "kidAppropriate"
        ]);
      }

      const entry = {
        id,
        word: surface,
        lemma: surface,
        lemmaStatus: "surface_form_unverified",
        normalized,
        surfaceForms: [record.word === surface ? surface : record.word, surface].filter(
          (value, index, list) => list.indexOf(value) === index
        ),
        pronunciation: { ipa: null, thai: null },
        partOfSpeech: [],
        meanings: [],
        senses: [],
        examples: [],
        wordFamily: { familyId: null, familyIds: [], members: [] },
        cefr: [],
        categories: [],
        synonyms: [],
        relatedWords: [],
        tags: [],
        sources,
        legacyIds: [],
        linguabase: {
          familiarityScore: parseNumber(record.familiarityScore),
          familiarityRank: parseNumber(record.familiarityRank),
          inCore: parseBoolean(record.inCore),
          coreRank: parseNumber(record.coreRank),
          isMwe: parseBoolean(record.isMwe),
          nChars: parseNumber(record.nChars),
          nWords: parseNumber(record.nWords),
          morphType: score && score.morph_type ? score.morph_type : null,
          scores: score
            ? {
                iconability: parseNumber(score.iconability),
                gameSuitability: parseNumber(score.game_suitability),
                kidAppropriate: parseNumber(score.kid_appropriate),
                kidFamiliar: parseNumber(score.kid_familiar),
                culturalScope: parseNumber(score.cultural_scope),
                americana: parseNumber(score.americana),
                timeStability: parseNumber(score.time_stability),
                sensitivity: parseNumber(score.sensitivity),
                concreteness: parseNumber(score.concreteness),
                register: parseNumber(score.register),
                domainSpecificity: parseNumber(score.domain_specificity),
                emotionalValence: parseNumber(score.emotional_valence),
                geographicEnglish: parseNumber(score.geographic_english),
                popCulture: parseNumber(score.pop_culture),
                religiosity: parseNumber(score.religiosity),
                contentRating: score.content_rating || null,
                estimateKind: "model_estimate"
              }
            : null
        },
        quality
      };

      const starterItem = starterByNormalized.get(normalized);
      if (starterItem && surface === normalizeSurface(starterItem.word || starterItem.id)) {
        const learning = starter.learningById.get(normalizeSearchKey(starterItem.id));
        entry.legacyIds = [starterItem.id];
        if (learning && learning.pos) entry.partOfSpeech = [learning.pos];
        if (learning && learning.thaiPronunciation) {
          entry.pronunciation.thai = learning.thaiPronunciation;
        }
        if (starterItem.category) entry.categories = [starterItem.category];
        if (starterItem.meaning) {
          const meaning = {
            language: "th",
            text: starterItem.meaning,
            sourceId: SOURCE_CATALOG.wordpopOriginal.id
          };
          entry.meanings = [meaning];
          const example = starterItem.example
            ? {
                en: starterItem.example,
                th: starterItem.exampleTh || null,
                sourceId: SOURCE_CATALOG.wordpopOriginal.id
              }
            : null;
          if (example) entry.examples = [example];
          entry.senses = [
            {
              id: senseIdFor(id, 0),
              meanings: [meaning],
              examples: example ? [example] : [],
              partOfSpeech: entry.partOfSpeech.slice(),
              sourceId: SOURCE_CATALOG.wordpopOriginal.id
            }
          ];
        }
        addSource(entry.sources, SOURCE_CATALOG.wordpopOriginal.id, [
          "meanings",
          "examples",
          "categories",
          "partOfSpeech",
          "pronunciation.thai",
          "legacyIds"
        ]);
        entry.quality.flags = Array.from(
          new Set(entry.quality.flags.concat(["wordpop_overlay_needs_review"]))
        ).sort(stableCompare);
        if (entry.quality.status === "unverified") {
          entry.quality.status = "needs_review";
          entry.quality.needsReview = true;
        }
      }

      if (exactIndex.has(surface)) {
        entry.quality.flags = Array.from(
          new Set(entry.quality.flags.concat(["exact_surface_collision"]))
        ).sort(stableCompare);
        if (entry.quality.status === "unverified") {
          entry.quality.status = "needs_review";
          entry.quality.needsReview = true;
        }
        const previous = exactIndex.get(surface);
        previous.quality.flags = Array.from(
          new Set(previous.quality.flags.concat(["exact_surface_collision"]))
        ).sort(stableCompare);
        if (previous.quality.status === "unverified") {
          previous.quality.status = "needs_review";
          previous.quality.needsReview = true;
        }
      }
      exactIndex.set(surface, entry);
      words.push(entry);
    });
  console.error("[vocab] canonical words " + words.length);

  const linguabaseNormalized = new Set(words.map((word) => word.normalized));
  const familyRowsByHeadword = new Map();
  familiesSource.rows.forEach((row) => {
    const headword = normalizeSurface(row.word);
    if (!familyRowsByHeadword.has(headword)) familyRowsByHeadword.set(headword, []);
    familyRowsByHeadword.get(headword).push(row);
  });

  function resolveWord(surface) {
    const exact = exactIndex.get(normalizeSurface(surface));
    if (exact) return { entry: exact, ambiguous: false };
    const matches = (casefoldIndex.get(normalizeSearchKey(surface)) || [])
      .map((form) => exactIndex.get(form))
      .filter(Boolean);
    if (matches.length === 1) return { entry: matches[0], ambiguous: false };
    if (matches.length > 1) return { entry: null, ambiguous: true };
    return { entry: null, ambiguous: false };
  }

  const families = [];
  Array.from(familyRowsByHeadword.keys())
    .sort(stableCompare)
    .forEach((headword) => {
      const rows = familyRowsByHeadword.get(headword);
      const flags = [];
      const relativeSet = new Set();
      let duplicateRelatives = false;
      let selfReference = false;
      rows.forEach((row) => {
        const relatives = String(row.relatives || "")
          .split("|")
          .map((value) => normalizeSurface(value))
          .filter(Boolean);
        const unique = new Set(relatives);
        const uniqueNormalized = new Set(relatives.map((value) => normalizeSearchKey(value)));
        if (unique.size < relatives.length || uniqueNormalized.size < relatives.length) {
          duplicateRelatives = true;
        }
        relatives.forEach((relative) => {
          if (relative === headword || normalizeSearchKey(relative) === normalizeSearchKey(headword)) {
            selfReference = true;
          }
          relativeSet.add(relative);
        });
      });
      if (duplicateRelatives) flags.push("duplicate_relatives");
      if (selfReference) flags.push("self_reference");

      const resolvedHead = resolveWord(headword);
      if (!resolvedHead.entry) flags.push("missing_headword_reference");
      if (resolvedHead.ambiguous) flags.push("ambiguous_headword_reference");

      const members = [];
      const relationships = [];
      const seenMemberIds = new Set();
      const memberWords = [headword, ...Array.from(relativeSet).filter((word) => word !== headword).sort(stableCompare)];
      memberWords.forEach((memberWord) => {
        const resolved = resolveWord(memberWord);
        if (!resolved.entry) flags.push("missing_member_reference");
        if (resolved.ambiguous) flags.push("ambiguous_member_reference");
        if (resolved.entry && seenMemberIds.has(resolved.entry.id)) {
          flags.push("duplicate_relatives");
          return;
        }
        if (resolved.entry) seenMemberIds.add(resolved.entry.id);
        const role = memberWord === headword ? "headword" : "heuristic_relative";
        members.push({
          word: resolved.entry ? resolved.entry.word : memberWord,
          wordId: resolved.entry ? resolved.entry.id : null,
          role,
          morphType:
            resolved.entry && resolved.entry.linguabase
              ? resolved.entry.linguabase.morphType
              : null
        });
        if (memberWord !== headword) {
          relationships.push({
            fromId: resolvedHead.entry ? resolvedHead.entry.id : null,
            toId: resolved.entry ? resolved.entry.id : null,
            toWord: memberWord,
            type: "heuristic_relative",
            verificationStatus: "unverified"
          });
        }
      });

      const quality = classifyFamilyQuality(flags);
      const family = {
        id: familyIdFor(headword, usedFamilyIds),
        headword: resolvedHead.entry ? resolvedHead.entry.word : headword,
        headwordId: resolvedHead.entry ? resolvedHead.entry.id : null,
        members,
        inflections: [],
        derivatives: [],
        relationships,
        source: {
          id: SOURCE_CATALOG.linguabaseFamilies.id,
          license: "CC0-1.0",
          relationshipKind: "heuristic",
          note: "Linguabase family links are heuristic groupings, not verified etymology or inflection labels."
        },
        verificationStatus: quality.status,
        quality
      };
      families.push(family);
    });
  console.error("[vocab] families " + families.length);

  const familyIndex = buildFamilyIndex(families);
  const familiesById = new Map(families.map((family) => [family.id, family]));
  words.forEach((word) => {
    const familyIds = familyIndex.wordToFamilies[word.id] || [];
    word.wordFamily.familyIds = familyIds;
    const ownFamilyId = familyIds.find((familyId) => {
      const family = familiesById.get(familyId);
      return family && family.headwordId === word.id;
    });
    word.wordFamily.familyId = ownFamilyId || familyIds[0] || null;
    const memberIds = new Set();
    familyIds.forEach((familyId) => {
      const family = familiesById.get(familyId);
      if (!family) return;
      family.members.forEach((member) => {
        if (member.wordId && member.wordId !== word.id) memberIds.add(member.wordId);
      });
    });
    const primaryFamily = word.wordFamily.familyId
      ? familiesById.get(word.wordFamily.familyId)
      : null;
    word.wordFamily.members = primaryFamily
      ? primaryFamily.members
          .map((member) => member.wordId)
          .filter((memberId) => memberId && memberId !== word.id)
          .sort(stableCompare)
      : [];
    word.relatedWords = Array.from(memberIds).sort(stableCompare).slice(0, 40);
  });
  console.error("[vocab] family links attached");

  const wordsByBucket = new Map();
  words.forEach((word) => {
    const bucket = letterBucket(word.normalized);
    if (!wordsByBucket.has(bucket)) wordsByBucket.set(bucket, []);
    wordsByBucket.get(bucket).push(word);
  });

  const wordIndexEntries = [];
  const wordChunks = [];
  Array.from(wordsByBucket.keys())
    .sort(stableCompare)
    .forEach((bucket) => {
      const bucketWords = wordsByBucket.get(bucket);
      for (let offset = 0, chunkIndex = 0; offset < bucketWords.length; offset += WORD_CHUNK_SIZE, chunkIndex += 1) {
        const slice = bucketWords.slice(offset, offset + WORD_CHUNK_SIZE);
        const relativePath = chunkPath("words", bucket, chunkIndex);
        writeJson(path.join(databaseRoot, relativePath), {
          bucket,
          chunk: chunkIndex,
          count: slice.length,
          words: slice
        });
        wordChunks.push({
          path: relativePath,
          bucket,
          chunk: chunkIndex,
          count: slice.length,
          firstId: slice[0].id,
          lastId: slice[slice.length - 1].id
        });
        slice.forEach((word) => {
          wordIndexEntries.push({
            id: word.id,
            word: word.word,
            normalized: word.normalized,
            chunk: relativePath
          });
        });
      }
    });

  const familyLocations = {};
  const familyChunks = [];
  for (let offset = 0, chunkIndex = 0; offset < families.length; offset += FAMILY_CHUNK_SIZE, chunkIndex += 1) {
    const slice = families.slice(offset, offset + FAMILY_CHUNK_SIZE);
    const relativePath = path.posix.join("families", String(chunkIndex).padStart(3, "0") + ".json");
    writeJson(path.join(databaseRoot, relativePath), {
      chunk: chunkIndex,
      count: slice.length,
      families: slice
    });
    familyChunks.push({
      path: relativePath,
      chunk: chunkIndex,
      count: slice.length,
      firstId: slice[0] ? slice[0].id : null,
      lastId: slice[slice.length - 1] ? slice[slice.length - 1].id : null
    });
    slice.forEach((family) => {
      familyLocations[family.id] = relativePath;
    });
  }

  const searchFiles = writeSearchIndexes(databaseRoot, wordIndexEntries);
  const wordFamilyIndexes = writeWordToFamilyIndexes(databaseRoot, familyIndex.wordToFamilies);
  const alphabetical = buildAlphabeticalIndex(wordIndexEntries);
  writeJson(path.join(databaseRoot, "indexes", "alphabetical.json"), alphabetical, true);
  writeJson(
    path.join(databaseRoot, "indexes", "families.json"),
    {
      familyCount: familyIndex.familyCount,
      familyLocations,
      wordToFamilies: wordFamilyIndexes.buckets
    }
  );
  writeJson(path.join(databaseRoot, "levels", "cefr.json"), buildCefrIndex(), true);
  writeJson(path.join(databaseRoot, "categories", "index.json"), buildCategoryIndex(words), true);

  const compactIndex = wordIndexEntries.map((entry) => ({
    id: entry.id,
    word: entry.word,
    normalized: entry.normalized,
    chunk: entry.chunk
  }));
  writeJson(path.join(databaseRoot, "vocabulary-index.json"), {
    count: compactIndex.length,
    records: compactIndex
  });

  const qualityCounts = { verified: 0, unverified: 0, needs_review: 0, excluded: 0 };
  const reviewItems = [];
  const excludedItems = [];
  words.forEach((word) => {
    qualityCounts[word.quality.status] += 1;
    if (word.quality.status === "needs_review") {
      reviewItems.push({ id: word.id, word: word.word, flags: word.quality.flags });
    }
    if (word.quality.status === "excluded") {
      excludedItems.push({ id: word.id, word: word.word, flags: word.quality.flags });
    }
  });
  families.forEach((family) => {
    if (family.quality.status === "needs_review") {
      reviewItems.push({
        id: family.id,
        word: family.headword,
        flags: family.quality.flags,
        kind: "family"
      });
    }
  });

  writeJson(path.join(databaseRoot, "review", "needs-review.json"), {
    count: reviewItems.length,
    items: reviewItems
  });
  writeJson(path.join(databaseRoot, "review", "excluded.json"), {
    count: excludedItems.length,
    items: excludedItems
  });

  const duplicateGroups = Array.from(casefoldIndex.entries())
    .filter(([, forms]) => forms.length > 1)
    .map(([normalized, forms]) => ({ normalized, forms: forms.slice().sort(stableCompare) }))
    .sort((left, right) => stableCompare(left.normalized, right.normalized));

  const relationshipCount = families.reduce(
    (total, family) => total + family.relationships.length,
    0
  );
  const sourceFingerprint = sha256Text(stableStringify(startedHashes));
  const quarantineSummary = summarizeQuarantine(quarantine, linguabaseNormalized);

  const statistics = {
    schemaVersion: SCHEMA_VERSION,
    sourceRecords: {
      linguabaseVocabulary: vocabulary.records.length,
      linguabaseScores: scores.meta.rows,
      linguabaseFamilies: familiesSource.rows.length,
      wordpopStarter: starter.words.length,
      cefrj: quarantine.cefrj.rows.length,
      octanove: quarantine.octanove.rows.length,
      gamezxzSnapshot: quarantine.snapshot.records.length
    },
    canonicalWords: words.length,
    uniqueNormalizedWords: linguabaseNormalized.size,
    uniqueExactWords: exactIndex.size,
    duplicateNormalizedGroups: duplicateGroups.length,
    duplicateNormalizedRecords: duplicateGroups.reduce(
      (total, group) => total + group.forms.length - 1,
      0
    ),
    wordFamilies: families.length,
    familyRelationships: relationshipCount,
    quality: qualityCounts,
    familyQuality: families.reduce(
      (counts, family) => {
        counts[family.quality.status] += 1;
        return counts;
      },
      { verified: 0, unverified: 0, needs_review: 0, excluded: 0 }
    ),
    jsonFiles: null,
    databaseBytes: null
  };

  const sourcesDocument = {
    publishable: Object.values(SOURCE_CATALOG).filter((source) => source.publishable),
    quarantined: Object.values(SOURCE_CATALOG).filter((source) => !source.publishable),
    notes: [
      "Public records use Linguabase CC0 fields and Word Pop original starter overlays only.",
      "CEFR-J, Octanove, Gamezxz snapshot, and TGAT1 are excluded from public word records.",
      "Linguabase scores are model estimates. Family links are heuristic."
    ]
  };

  const legacyIdMap = {};
  words.forEach((word) => {
    word.legacyIds.forEach((legacyId) => {
      legacyIdMap[legacyId] = word.id;
    });
  });

  writeJson(path.join(databaseRoot, "sources.json"), sourcesDocument, true);
  writeJson(path.join(databaseRoot, "metadata", "legacy-id-map.json"), legacyIdMap, true);
  writeJson(path.join(databaseRoot, "metadata", "duplicate-groups.json"), {
    count: duplicateGroups.length,
    groups: duplicateGroups
  });
  writeJson(path.join(databaseRoot, "metadata", "schema-version.json"), {
    schemaVersion: SCHEMA_VERSION,
    wordSchema: "src/data/vocabulary/schema/word-entry.schema.json",
    familySchema: "src/data/vocabulary/schema/word-family.schema.json"
  }, true);

  const auditReport = buildVocabularyAuditReport(projectRoot);
  writeJson(path.join(databaseRoot, "audit-report.json"), {
    ...auditReport,
    generatedAt: null,
    deterministic: true,
    sourceFingerprint
  }, true);

  writeJson(path.join(quarantineDir, "licensing-review.json"), {
    cefrj: {
      ...quarantineSummary.cefrj,
      licenseStatus: "needs_review_before_redistribution",
      decision: "kept_out_of_public_database"
    },
    octanove: {
      ...quarantineSummary.octanove,
      licenseStatus: "CC-BY-SA-4.0",
      attributionRequired: true,
      shareAlikeWouldApplyToAdaptedDatabase: true,
      decision: "kept_out_of_public_database"
    },
    snapshot: {
      ...quarantineSummary.snapshot,
      licenseStatus: "unresolved",
      decision: "kept_out_of_public_database"
    },
    tgat1: {
      tagsCreated: 0,
      decision: "left_empty"
    },
    extraLearningIdsMissingFromStarter: starter.extraLearningIds
  }, true);

  const manifest = {
    schemaVersion: SCHEMA_VERSION,
    databaseId: DATABASE_ID,
    sourceFingerprint,
    pagination: {
      pageSize: PAGE_SIZE,
      strategy: "chunk_then_page"
    },
    loading: {
      lazy: true,
      loadAllWordsIntoMemory: false,
      wordChunkSize: WORD_CHUNK_SIZE,
      familyChunkSize: FAMILY_CHUNK_SIZE
    },
    chunks: {
      words: wordChunks,
      families: familyChunks
    },
    indexes: {
      vocabulary: "vocabulary-index.json",
      alphabetical: "indexes/alphabetical.json",
      search: searchFiles,
      families: "indexes/families.json",
      wordToFamilies: wordFamilyIndexes.files,
      cefr: "levels/cefr.json",
      categories: "categories/index.json",
      legacyIds: "metadata/legacy-id-map.json"
    },
    files: {
      sources: "sources.json",
      statistics: "statistics.json",
      auditReport: "audit-report.json",
      needsReview: "review/needs-review.json",
      excluded: "review/excluded.json"
    }
  };
  writeJson(path.join(databaseRoot, "manifest.json"), manifest, true);

  const jsonFiles = [];
  function walk(current, prefix = "") {
    readdirSync(current, { withFileTypes: true }).forEach((entry) => {
      const relative = prefix ? prefix + "/" + entry.name : entry.name;
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) walk(absolute, relative);
      else if (entry.name.endsWith(".json")) jsonFiles.push(relative);
    });
  }
  walk(databaseRoot);
  jsonFiles.sort(stableCompare);

  let databaseBytes = 0;
  jsonFiles.forEach((relative) => {
    databaseBytes += statSync(path.join(databaseRoot, relative)).size;
  });
  statistics.jsonFiles = jsonFiles.length;
  statistics.databaseBytes = databaseBytes;
  writeJson(path.join(databaseRoot, "statistics.json"), statistics, true);

  const finishedHashes = hashProtectedSources(projectRoot);
  assertSourcesUnchanged(startedHashes, finishedHashes);

  return {
    databaseRoot,
    statistics,
    sourceFingerprint,
    publishableSourceIds: Array.from(PUBLISHABLE_SOURCE_IDS)
  };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const result = buildVocabularyDatabase(projectRoot);
  console.log(JSON.stringify({
    ok: true,
    databaseRoot: result.databaseRoot,
    statistics: result.statistics,
    sourceFingerprint: result.sourceFingerprint
  }, null, 2));
}
