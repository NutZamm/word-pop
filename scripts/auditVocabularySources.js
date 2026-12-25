import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { gunzipSync } from "node:zlib";

const SOURCE_FILES = {
  cefrj: ["data_sources", "cefr-j", "cefrj-vocabulary-profile-1.5.csv"],
  octanove: ["data_sources", "cefr-j", "octanove-vocabulary-profile-c1c2-1.0.csv"],
  vocabulary: ["data_sources", "linguabase", "vocabulary.core.tsv.gzip"],
  scores: ["data_sources", "linguabase", "scores_labels.core.tsv.gzip"],
  families: ["data_sources", "linguabase", "word_families.core.tsv.gzip"],
  legacySnapshot: ["migration-backup", "vocabulary-source.json"],
  currentWords: ["public", "legacy", "words.js"],
  currentLearning: ["public", "legacy", "learning-content.js"],
  backupWords: ["migration-backup", "words.js"],
  backupLearning: ["migration-backup", "learning-content.js"]
};

function normalizeWord(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\s+/gu, " ")
    .toLocaleLowerCase("en");
}

function textValue(value) {
  return typeof value === "string" ? value.trim() : "";
}

function decodeBuffer(buffer) {
  const hasUtf8Bom =
    buffer.length >= 3 &&
    buffer[0] === 0xef &&
    buffer[1] === 0xbb &&
    buffer[2] === 0xbf;
  const withoutBom = hasUtf8Bom ? buffer.subarray(3) : buffer;

  for (const encoding of ["utf-8", "shift_jis", "windows-1252"]) {
    try {
      return {
        text: new TextDecoder(encoding, { fatal: true }).decode(withoutBom),
        encoding: hasUtf8Bom && encoding === "utf-8" ? "UTF-8 with BOM" : encoding
      };
    } catch (error) {
      // Try the next decoder; the source is only decoded, never rewritten.
    }
  }

  return {
    text: new TextDecoder("utf-8").decode(withoutBom),
    encoding: "UTF-8 with replacement characters"
  };
}

function visitDelimitedRows(text, delimiter, visitor) {
  let row = [];
  let field = "";
  let quoted = false;
  let sawContent = false;
  let recordNumber = 0;

  function finishField() {
    row.push(field);
    field = "";
  }

  function finishRow() {
    finishField();
    const isBlank = row.length === 1 && row[0] === "";
    if (!isBlank) {
      visitor(row, recordNumber);
      recordNumber += 1;
    }
    row = [];
    sawContent = false;
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      sawContent = true;
    } else if (character === delimiter && !quoted) {
      finishField();
      sawContent = true;
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      finishRow();
    } else {
      field += character;
      sawContent = true;
    }
  }

  if (sawContent || field.length || row.length) finishRow();
  return recordNumber;
}

function readSource(projectRoot, relativePath, compressed = false) {
  const absolutePath = path.join(projectRoot, ...relativePath);
  const raw = readFileSync(absolutePath);
  const payload = compressed ? gunzipSync(raw) : raw;
  const decoded = decodeBuffer(payload);
  return {
    text: decoded.text,
    metadata: {
      path: relativePath.join("/"),
      bytes: statSync(absolutePath).size,
      encoding: decoded.encoding,
      compression: compressed ? "gzip" : "none",
      availableInBuildContext: true
    }
  };
}

function createWordIndex() {
  const entries = new Map();
  let missingWordRecords = 0;

  function add(wordValue, partOfSpeech) {
    const rawWord = textValue(wordValue);
    const key = normalizeWord(rawWord);
    if (!key) {
      missingWordRecords += 1;
      return;
    }

    const pos = normalizeWord(partOfSpeech);
    const current = entries.get(key);
    if (!current) {
      entries.set(key, {
        count: 1,
        firstForm: rawWord,
        exactCount: 1,
        formCounts: null,
        firstPos: pos,
        posSet: null
      });
      return;
    }

    current.count += 1;
    if (current.formCounts) {
      current.formCounts.set(rawWord, (current.formCounts.get(rawWord) || 0) + 1);
    } else if (rawWord === current.firstForm) {
      current.exactCount += 1;
    } else {
      current.formCounts = new Map([
        [current.firstForm, current.exactCount],
        [rawWord, 1]
      ]);
    }

    if (pos) {
      if (!current.firstPos) {
        current.firstPos = pos;
      } else if (pos !== current.firstPos) {
        if (!current.posSet) current.posSet = new Set([current.firstPos]);
        current.posSet.add(pos);
      }
    }
  }

  function summary() {
    let duplicateGroups = 0;
    let duplicateRows = 0;
    let exactDuplicateGroups = 0;
    let exactDuplicateRows = 0;
    let normalizationCollisionGroups = 0;
    let multiPosGroups = 0;
    const duplicateSamples = [];

    entries.forEach((entry, word) => {
      if (entry.count > 1) {
        duplicateGroups += 1;
        duplicateRows += entry.count - 1;
        const forms = entry.formCounts || new Map([[entry.firstForm, entry.exactCount]]);
        let distinctForms = 0;
        forms.forEach((count) => {
          distinctForms += 1;
          if (count > 1) {
            exactDuplicateGroups += 1;
            exactDuplicateRows += count - 1;
          }
        });
        if (distinctForms > 1) normalizationCollisionGroups += 1;
        if (duplicateSamples.length < 30) {
          duplicateSamples.push({
            canonical: word,
            occurrences: entry.count,
            spellings: Array.from(forms.keys()).slice(0, 8),
            partOfSpeech: entry.posSet ? Array.from(entry.posSet) : entry.firstPos ? [entry.firstPos] : []
          });
        }
      }
      if (entry.posSet && entry.posSet.size > 1) multiPosGroups += 1;
    });

    return {
      rows: Array.from(entries.values()).reduce((total, entry) => total + entry.count, 0) + missingWordRecords,
      uniqueCanonicalWords: entries.size,
      missingWordRecords,
      duplicateGroups,
      duplicateRows,
      exactDuplicateGroups,
      exactDuplicateRows,
      normalizationCollisionGroups,
      multiPosGroups,
      duplicateSamples
    };
  }

  return { entries, add, summary };
}

function addCompletenessCounts(counts, fields) {
  Object.entries(fields).forEach(([name, value]) => {
    if (counts[name] === undefined) counts[name] = { present: 0, missing: 0 };
    const present = Array.isArray(value)
      ? value.length > 0
      : value !== null && value !== undefined && String(value).trim() !== "";
    counts[name][present ? "present" : "missing"] += 1;
  });
}

function tableSource(projectRoot, sourceKey, delimiter, options = {}) {
  const relativePath = SOURCE_FILES[sourceKey];
  const source = readSource(projectRoot, relativePath, options.compressed === true);
  let headers = [];
  const wordIndex = createWordIndex();
  const levelCounts = {};
  const posCounts = {};
  const completeness = {};
  let rows = 0;
  let relations = 0;
  let relationRowsWithEmpty = 0;
  let relationRowsWithSelf = 0;
  let relationRowsWithDuplicateMember = 0;
  let relationMembersMissingFromVocabulary = 0;
  let familyRootsMissingFromVocabulary = 0;
  const eligibleFamilyRootIds = new Set();
  let vocabularyIndex = options.vocabularyIndex;
  let safeWords = options.safeWords;
  let starterIds = options.starterIds;
  const familyRootIds = new Set();

  visitDelimitedRows(source.text, delimiter, (values, recordNumber) => {
    if (recordNumber === 0) {
      headers = values.map((value) => value.trim());
      return;
    }
    rows += 1;
    const valueAt = (name) => {
      const index = headers.indexOf(name);
      return index < 0 ? "" : values[index] || "";
    };

    if (sourceKey === "cefrj" || sourceKey === "octanove") {
      const word = valueAt("headword");
      const pos = valueAt("pos");
      wordIndex.add(word, pos);
      const level = textValue(valueAt("CEFR")).toUpperCase();
      if (level) levelCounts[level] = (levelCounts[level] || 0) + 1;
      if (pos) posCounts[pos] = (posCounts[pos] || 0) + 1;
      addCompletenessCounts(completeness, {
        headword: word,
        partOfSpeech: pos,
        cefr: level,
        ...(sourceKey === "cefrj"
          ? {
              coreInventory1: valueAt("CoreInventory 1"),
              coreInventory2: valueAt("CoreInventory 2"),
              threshold: valueAt("Threshold")
            }
          : { notes: valueAt("notes") })
      });
      return;
    }

    if (sourceKey === "vocabulary") {
      const word = valueAt("word");
      wordIndex.add(word, "");
      addCompletenessCounts(completeness, {
        word,
        familiarityScore: valueAt("familiarity_score"),
        familiarityRank: valueAt("familiarity_rank"),
        inCore: valueAt("in_core"),
        coreRank: valueAt("core_rank"),
        multiWordExpression: valueAt("is_mwe")
      });
      return;
    }

    if (sourceKey === "scores") {
      const word = valueAt("word");
      const sensitivity = Number(valueAt("sensitivity"));
      const kidAppropriate = Number(valueAt("kid_appropriate"));
      wordIndex.add(word, "");
      addCompletenessCounts(completeness, {
        word,
        contentRating: valueAt("content_rating"),
        sensitivity: valueAt("sensitivity"),
        kidAppropriate: valueAt("kid_appropriate")
      });
      if (
        normalizeWord(valueAt("content_rating")) === "g" &&
        Number.isFinite(sensitivity) &&
        sensitivity >= 4 &&
        Number.isFinite(kidAppropriate) &&
        kidAppropriate >= 4
      ) {
        safeWords.add(normalizeWord(word));
      }
      return;
    }

    if (sourceKey === "families") {
      const root = normalizeWord(valueAt("word"));
      const members = valueAt("relatives")
        .split("|")
        .map(normalizeWord)
        .filter(Boolean);
      wordIndex.add(valueAt("word"), "");
      if (!members.length) relationRowsWithEmpty += 1;
      const memberSet = new Set(members);
      if (memberSet.size < members.length) relationRowsWithDuplicateMember += 1;
      relations += members.length;
      if (root && memberSet.has(root)) relationRowsWithSelf += 1;
      if (root && vocabularyIndex && !vocabularyIndex.has(root)) {
        familyRootsMissingFromVocabulary += 1;
      }
      if (vocabularyIndex) {
        members.forEach((member) => {
          if (!vocabularyIndex.has(member)) relationMembersMissingFromVocabulary += 1;
        });
      }
      if (root) familyRootIds.add(root);
      if (
        root &&
        starterIds && starterIds.has(root) &&
        vocabularyIndex && vocabularyIndex.has(root) &&
        safeWords && safeWords.has(root)
      ) {
        const safeMembers = new Set(
          members.filter((member) =>
            member !== root && vocabularyIndex.has(member) && safeWords.has(member)
          )
        );
        if (safeMembers.size) eligibleFamilyRootIds.add(root);
      }
      return;
    }
  });

  const wordSummary = wordIndex.summary();
  wordSummary.duplicateSamples = [];
  return {
    metadata: source.metadata,
    format: delimiter === "," ? "CSV" : "TSV",
    columns: headers,
    rows,
    wordSummary,
    levelCounts,
    partOfSpeechCounts: posCounts,
    fieldCompleteness: completeness,
    ...(sourceKey === "families"
      ? {
          familyIntegrity: {
            uniqueRoots: familyRootIds.size,
            relationshipEntries: relations,
            rootsMissingFromVocabulary: familyRootsMissingFromVocabulary,
            membersMissingFromVocabulary: relationMembersMissingFromVocabulary,
            rowsWithEmptyRelatives: relationRowsWithEmpty,
            rowsWithSelfReferences: relationRowsWithSelf,
            rowsWithDuplicateRelatives: relationRowsWithDuplicateMember,
            starterDeckFamiliesPassingSafeJoin: eligibleFamilyRootIds.size
          }
        }
      : {})
  };
}

function optionalTableSource(projectRoot, sourceKey, delimiter, fallbackColumns) {
  try {
    return tableSource(projectRoot, sourceKey, delimiter);
  } catch (error) {
    if (!error || error.code !== "ENOENT") throw error;
    return {
      metadata: {
        path: SOURCE_FILES[sourceKey].join("/"),
        bytes: null,
        encoding: "not inspected in build context",
        compression: "none",
        availableInBuildContext: false,
        note: "Excluded from the publish context by .gitignore; retained locally."
      },
      format: delimiter === "," ? "CSV" : "TSV",
      columns: fallbackColumns,
      rows: null,
      wordSummary: null,
      levelCounts: null,
      partOfSpeechCounts: null,
      fieldCompleteness: null
    };
  }
}

function summarizeRecords(records, getWord, getPos = () => "") {
  const index = createWordIndex();
  records.forEach((record) => index.add(getWord(record), getPos(record)));
  return index.summary();
}

function summarizeJsonVocabulary(projectRoot, sourceKey) {
  const relativePath = SOURCE_FILES[sourceKey];
  const source = readSource(projectRoot, relativePath);
  const records = JSON.parse(source.text);
  if (!Array.isArray(records)) {
    throw new Error("Expected a JSON array in " + relativePath.join("/"));
  }

  const wordSummary = summarizeRecords(records, (item) => item && item.word, (item) => item && item.pos);
  wordSummary.duplicateSamples = [];
  const levels = {};
  const pos = {};
  const completeness = {};
  records.forEach((item) => {
    const level = textValue(item && item.level).toUpperCase();
    const partOfSpeech = textValue(item && item.pos).toLowerCase();
    if (level) levels[level] = (levels[level] || 0) + 1;
    if (partOfSpeech) pos[partOfSpeech] = (pos[partOfSpeech] || 0) + 1;
    addCompletenessCounts(completeness, {
      word: item && item.word,
      partOfSpeech,
      cefr: level,
      thaiMeaning: item && item.translations && item.translations.th,
      ipa: item && item.ipa,
      definition: item && item.definition,
      englishExample: item && Array.isArray(item.examples) && item.examples[0] && item.examples[0].en,
      thaiExample: item && Array.isArray(item.examples) && item.examples[0] && item.examples[0].translations && item.examples[0].translations.th,
      categories: item && item.cats,
      synonyms: item && item.synonyms
    });
  });

  return {
    metadata: source.metadata,
    format: "JSON array",
    rows: records.length,
    columns: records.length ? Object.keys(records[0]) : [],
    wordSummary,
    levelCounts: levels,
    partOfSpeechCounts: pos,
    fieldCompleteness: completeness
  };
}

function readLegacyGlobal(projectRoot, sourceKey, globalName) {
  const relativePath = SOURCE_FILES[sourceKey];
  const source = readSource(projectRoot, relativePath);
  const sandbox = { window: {} };
  vm.runInNewContext(source.text, sandbox, {
    filename: relativePath.join("/"),
    timeout: 3000
  });
  return {
    metadata: source.metadata,
    data: sandbox.window[globalName]
  };
}

function summarizeLegacyFiles(projectRoot, sourceKey, learningKey) {
  const wordFile = readLegacyGlobal(projectRoot, sourceKey, "WORD_POP_DATA");
  const learningFile = readLegacyGlobal(projectRoot, learningKey, "WORD_POP_LEARNING");
  const words = Array.isArray(wordFile.data && wordFile.data.words)
    ? wordFile.data.words
    : [];
  const learningVocabulary = Array.isArray(learningFile.data && learningFile.data.vocabulary)
    ? learningFile.data.vocabulary
    : [];
  const wordSummary = summarizeRecords(words, (item) => item && (item.word || item.id));
  const learningSummary = summarizeRecords(
    learningVocabulary,
    (item) => item && item.id,
    (item) => item && item.pos
  );
  const wordIds = new Set(words.map((item) => normalizeWord(item && item.id)).filter(Boolean));
  const learningIds = new Set(
    learningVocabulary.map((item) => normalizeWord(item && item.id)).filter(Boolean)
  );
  let learningIdsMissingFromWords = 0;
  learningIds.forEach((id) => {
    if (!wordIds.has(id)) learningIdsMissingFromWords += 1;
  });

  const completeness = {};
  words.forEach((item) => {
    addCompletenessCounts(completeness, {
      id: item && item.id,
      word: item && item.word,
      thaiMeaning: item && item.meaning,
      category: item && item.category,
      cefr: item && item.level,
      ipa: item && item.phonetic,
      englishExample: item && item.example,
      thaiExample: item && item.exampleTh
    });
  });

  return {
    words: {
      metadata: wordFile.metadata,
      rows: words.length,
      columns: words.length ? Object.keys(words[0]) : [],
      wordSummary,
      fieldCompleteness: completeness,
      categoryCounts: words.reduce((counts, item) => {
        const category = textValue(item && item.category) || "(missing)";
        counts[category] = (counts[category] || 0) + 1;
        return counts;
      }, {})
    },
    learningContent: {
      metadata: learningFile.metadata,
      modules: Array.isArray(learningFile.data && learningFile.data.modules)
        ? learningFile.data.modules.length
        : 0,
      vocabularyMetadataRows: learningVocabulary.length,
      columns: learningVocabulary.length ? Object.keys(learningVocabulary[0]) : [],
      wordSummary: learningSummary,
      learningIdsMissingFromWords
    }
  };
}

function compareWordSources(sourceIndexes) {
  const sourceEntries = Object.entries(sourceIndexes).filter(([, index]) => index);
  const allWords = new Set();
  let rawRows = 0;
  sourceEntries.forEach(([, index]) => {
    index.entries.forEach((entry, key) => {
      allWords.add(key);
      rawRows += entry.count;
    });
  });

  const pairwiseOverlap = {};
  for (let firstIndex = 0; firstIndex < sourceEntries.length; firstIndex += 1) {
    const [firstName, first] = sourceEntries[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < sourceEntries.length; secondIndex += 1) {
      const [secondName, second] = sourceEntries[secondIndex];
      const smaller = first.entries.size <= second.entries.size ? first : second;
      const larger = smaller === first ? second : first;
      let overlap = 0;
      smaller.entries.forEach((value, word) => {
        if (larger.entries.has(word)) overlap += 1;
      });
      pairwiseOverlap[firstName + " vs " + secondName] = overlap;
    }
  }

  return {
    includedSourceSets: sourceEntries.map(([name]) => name),
    unavailableSourceSets: Object.entries(sourceIndexes)
      .filter(([, index]) => !index)
      .map(([name]) => name),
    rawWordRecords: rawRows,
    uniqueCanonicalFormsAcrossSources: allWords.size,
    duplicateOccurrencesAgainstUnion: rawRows - allWords.size,
    pairwiseNormalizedOverlaps: pairwiseOverlap,
    mergePerformed: false
  };
}

export function buildVocabularyAuditReport(projectRoot) {
  const legacy = summarizeLegacyFiles(projectRoot, "currentWords", "currentLearning");
  const backupLegacy = summarizeLegacyFiles(projectRoot, "backupWords", "backupLearning");
  const snapshot = summarizeJsonVocabulary(projectRoot, "legacySnapshot");
  const starterIds = new Set(
    readLegacyGlobal(projectRoot, "currentWords", "WORD_POP_DATA").data.words
      .map((word) => normalizeWord(word.id))
      .filter(Boolean)
  );
  const safeWords = new Set();

  const cefrj = optionalTableSource(projectRoot, "cefrj", ",", [
    "headword",
    "pos",
    "CEFR",
    "CoreInventory 1",
    "CoreInventory 2",
    "Threshold"
  ]);
  const octanove = optionalTableSource(projectRoot, "octanove", ",", [
    "headword",
    "pos",
    "CEFR",
    "notes"
  ]);
  const vocabulary = tableSource(projectRoot, "vocabulary", "\t", { compressed: true });
  const vocabularyIndex = new Set();
  // Build a compact lookup directly from the source; no vocabulary records are emitted.
  const vocabularySource = readSource(projectRoot, SOURCE_FILES.vocabulary, true);
  let vocabularyHeaders = [];
  visitDelimitedRows(vocabularySource.text, "\t", (values, recordNumber) => {
    if (recordNumber === 0) {
      vocabularyHeaders = values.map((value) => value.trim());
      return;
    }
    const wordIndex = vocabularyHeaders.indexOf("word");
    if (wordIndex >= 0) {
      const word = normalizeWord(values[wordIndex]);
      if (word) vocabularyIndex.add(word);
    }
  });

  const scores = tableSource(projectRoot, "scores", "\t", {
    compressed: true,
    vocabularyIndex,
    safeWords
  });
  const families = tableSource(projectRoot, "families", "\t", {
    compressed: true,
    vocabularyIndex,
    safeWords,
    starterIds
  });

  const snapshotRecords = JSON.parse(readSource(projectRoot, SOURCE_FILES.legacySnapshot).text);
  const snapshotIndex = summarizeRecords(snapshotRecords, (item) => item && item.word, (item) => item && item.pos);
  const sourceIndexes = {
    currentStarterDeck: createWordIndex(),
    backupSnapshot: createWordIndex(),
    linguabaseVocabulary: createWordIndex(),
    cefrj: cefrj.metadata.availableInBuildContext ? createWordIndex() : null,
    octanove: octanove.metadata.availableInBuildContext ? createWordIndex() : null
  };
  snapshotRecords.forEach((item) => sourceIndexes.backupSnapshot.add(item && item.word, item && item.pos));
  readLegacyGlobal(projectRoot, "currentWords", "WORD_POP_DATA").data.words.forEach((item) =>
    sourceIndexes.currentStarterDeck.add(item && (item.word || item.id), "")
  );
  const sourceTexts = {
    vocabulary: readSource(projectRoot, SOURCE_FILES.vocabulary, true)
  };
  if (sourceIndexes.cefrj) sourceTexts.cefrj = readSource(projectRoot, SOURCE_FILES.cefrj);
  if (sourceIndexes.octanove) sourceTexts.octanove = readSource(projectRoot, SOURCE_FILES.octanove);
  const indexesToFill = [
    ["linguabaseVocabulary", sourceTexts.vocabulary, "\t", "word", ""],
    ["cefrj", sourceTexts.cefrj, ",", "headword", "pos"],
    ["octanove", sourceTexts.octanove, ",", "headword", "pos"]
  ];
  indexesToFill.forEach(([indexName, source, delimiter, wordColumn, posColumn]) => {
    if (!source || !sourceIndexes[indexName]) return;
    let headers = [];
    visitDelimitedRows(source.text, delimiter, (values, recordNumber) => {
      if (recordNumber === 0) {
        headers = values.map((value) => value.trim());
        return;
      }
      const wordColumnIndex = headers.indexOf(wordColumn);
      const posColumnIndex = headers.indexOf(posColumn);
      sourceIndexes[indexName].add(
        wordColumnIndex >= 0 ? values[wordColumnIndex] : "",
        posColumnIndex >= 0 ? values[posColumnIndex] : ""
      );
    });
  });

  const mergedEligibleSourceIndexes = {
    currentStarterDeck: sourceIndexes.currentStarterDeck,
    linguabaseVocabulary: sourceIndexes.linguabaseVocabulary
  };

  return {
    auditVersion: 1,
    generatedAt: new Date().toISOString(),
    scope: "Read-only source audit; no source data was edited or merged.",
    sources: {
      cefrj: {
        ...cefrj,
        licenseStatus: "needs_review_before_redistribution",
        note: "The checked terms do not clearly grant redistribution rights."
      },
      octanove: {
        ...octanove,
        licenseStatus: "CC-BY-SA-4.0_attribution_and_sharealike_review_required",
        note: "Kept outside a combined public dataset until attribution and share-alike treatment are approved."
      },
      linguabaseVocabulary: {
        ...vocabulary,
        sourceSet: "Linguabase core vocabulary",
        licenseStatus: "CC0-1.0",
        note: "English headwords and vocabulary metadata; does not supply Thai meanings, IPA, examples, or CEFR levels."
      },
      linguabaseScores: {
        ...scores,
        sourceSet: "Linguabase core scores_labels",
        licenseStatus: "CC0-1.0",
        note: "Scores are model estimates; retain their source and audience-filter provenance."
      },
      linguabaseFamilies: {
        ...families,
        sourceSet: "Linguabase core word_families",
        licenseStatus: "CC0-1.0",
        note: "Relationships are heuristic judgments, not definitive etymology."
      },
      legacySnapshot: {
        ...snapshot,
        licenseStatus: "not_cleared_for_redistribution",
        note: "Retain unchanged in migration-backup; do not merge or publish its vocabulary until rights are cleared."
      },
      currentWordPop: {
        words: legacy.words,
        learningContent: legacy.learningContent,
        licenseStatus: "Word Pop runtime source; source/field provenance should be retained per field."
      },
      backupWordPop: {
        words: backupLegacy.words,
        learningContent: backupLegacy.learningContent,
        licenseStatus: "Historical backup; retain unchanged."
      }
    },
    crossSourceComparison: compareWordSources({
      currentStarterDeck: sourceIndexes.currentStarterDeck,
      backupSnapshot: sourceIndexes.backupSnapshot,
      linguabaseVocabulary: sourceIndexes.linguabaseVocabulary,
      cefrj: sourceIndexes.cefrj,
      octanove: sourceIndexes.octanove
    }),
    eligibleInitialSources: ["Current Word Pop starter deck", "Linguabase core fields under CC0"],
    excludedUntilClearedOrReviewed: [
      "migration-backup/vocabulary-source.json (Gamezxz-derived snapshot rights unresolved)",
      "data_sources/cefr-j/cefrj-vocabulary-profile-1.5.csv (redistribution terms unclear)",
      "data_sources/cefr-j/octanove-vocabulary-profile-c1c2-1.0.csv (CC BY-SA obligations need explicit handling)",
      "TGAT1 classifications (no verified reusable source in project)"
    ],
    dataIntegrity: {
      wordFamilyReferenceCheck: families.familyIntegrity,
      normalizedSnapshotUniqueWords: snapshotIndex.uniqueCanonicalWords,
      currentStarterDeckUniqueWords: sourceIndexes.currentStarterDeck.summary().uniqueCanonicalWords,
      vocabularyCoreUniqueWords: vocabularyIndex.size,
      currentLearningMetadataRows: legacy.learningContent.vocabularyMetadataRows,
      currentLearningIdsMissingFromStarterDeck: legacy.learningContent.learningIdsMissingFromWords,
      mergePerformed: false,
      afterMergeCounts: null
    },
    duplicatePolicy: {
      normalization: "NFKC; trim; collapse whitespace; lowercase English; preserve punctuation and diacritics.",
      meanings: "Keep homonyms and distinct senses separate; never merge solely by surface spelling.",
      morphology: "Keep inflections as separate surface forms and link only through explicit, attributed family relationships.",
      stableIdRecommendation: "Use a canonical lemma ID with sense IDs beneath it; retain legacy word IDs in an alias map for saved progress."
    }
  };
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const projectRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
  const report = buildVocabularyAuditReport(projectRoot);
  process.stdout.write(JSON.stringify({ ...report, generatedAt: null, deterministic: true }, null, 2) + "\n");
}
