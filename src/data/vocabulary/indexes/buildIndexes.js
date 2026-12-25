import path from "node:path";
import { letterBucket, stableCompare } from "../../../../scripts/lib/vocab/normalize.js";
import { writeJson } from "../../../../scripts/lib/vocab/io.js";

export function buildAlphabeticalIndex(wordIndexEntries) {
  const buckets = {};
  wordIndexEntries.forEach((entry) => {
    const bucket = letterBucket(entry.normalized);
    if (!buckets[bucket]) {
      buckets[bucket] = { count: 0, chunks: new Set(), ids: [] };
    }
    buckets[bucket].count += 1;
    buckets[bucket].chunks.add(entry.chunk);
    buckets[bucket].ids.push(entry.id);
  });

  const alphabetical = {};
  Object.keys(buckets)
    .sort(stableCompare)
    .forEach((bucket) => {
      alphabetical[bucket] = {
        count: buckets[bucket].count,
        chunks: Array.from(buckets[bucket].chunks).sort(stableCompare),
        firstId: buckets[bucket].ids[0] || null,
        lastId: buckets[bucket].ids[buckets[bucket].ids.length - 1] || null
      };
    });
  return alphabetical;
}

export function writeSearchIndexes(databaseRoot, wordIndexEntries) {
  const byLetter = new Map();
  wordIndexEntries.forEach((entry) => {
    const bucket = letterBucket(entry.normalized);
    if (!byLetter.has(bucket)) byLetter.set(bucket, []);
    byLetter.get(bucket).push({
      id: entry.id,
      word: entry.word,
      normalized: entry.normalized,
      chunk: entry.chunk
    });
  });

  const files = [];
  Array.from(byLetter.keys())
    .sort(stableCompare)
    .forEach((bucket) => {
      const records = byLetter.get(bucket).sort((left, right) => {
        const byNormalized = stableCompare(left.normalized, right.normalized);
        return byNormalized !== 0 ? byNormalized : stableCompare(left.word, right.word);
      });
      const relativePath = path.join("indexes", "search", bucket + ".json");
      writeJson(path.join(databaseRoot, relativePath), {
        bucket,
        count: records.length,
        records
      });
      files.push(relativePath.replace(/\\/g, "/"));
    });
  return files;
}

export function wordIdBucket(wordId) {
  const body = String(wordId || "").replace(/^word_/, "");
  return letterBucket(body.toLocaleLowerCase("en"));
}

export function buildFamilyIndex(families) {
  const byWordId = {};
  families.forEach((family) => {
    family.members.forEach((member) => {
      if (!member.wordId) return;
      if (!byWordId[member.wordId]) byWordId[member.wordId] = [];
      if (!byWordId[member.wordId].includes(family.id)) {
        byWordId[member.wordId].push(family.id);
      }
    });
  });
  Object.keys(byWordId).forEach((wordId) => {
    byWordId[wordId].sort(stableCompare);
  });
  return {
    familyCount: families.length,
    wordToFamilies: byWordId
  };
}

export function writeWordToFamilyIndexes(databaseRoot, wordToFamilies) {
  const byLetter = new Map();
  Object.keys(wordToFamilies)
    .sort(stableCompare)
    .forEach((wordId) => {
      const bucket = wordIdBucket(wordId);
      if (!byLetter.has(bucket)) byLetter.set(bucket, {});
      byLetter.get(bucket)[wordId] = wordToFamilies[wordId];
    });

  const files = [];
  const buckets = {};
  Array.from(byLetter.keys())
    .sort(stableCompare)
    .forEach((bucket) => {
      const records = byLetter.get(bucket);
      const relativePath = path.posix.join("indexes", "word-families", bucket + ".json");
      writeJson(path.join(databaseRoot, relativePath), {
        bucket,
        count: Object.keys(records).length,
        wordToFamilies: records
      });
      files.push(relativePath);
      buckets[bucket] = relativePath;
    });
  return { files, buckets };
}

export function buildCefrIndex() {
  return {
    status: "quarantined",
    note: "CEFR-J and Octanove remain outside the public database until licensing is cleared. TGAT1 tags are intentionally empty.",
    levels: {
      A1: [],
      A2: [],
      B1: [],
      B2: [],
      C1: [],
      C2: []
    }
  };
}

export function buildCategoryIndex(words) {
  const categories = {};
  words.forEach((word) => {
    word.categories.forEach((category) => {
      if (!categories[category]) categories[category] = [];
      categories[category].push(word.id);
    });
  });
  Object.keys(categories).forEach((category) => {
    categories[category].sort(stableCompare);
  });
  return {
    source: "wordpop-original",
    note: "Only Word Pop starter categories are published. Linguabase does not supply learner categories.",
    categories
  };
}
