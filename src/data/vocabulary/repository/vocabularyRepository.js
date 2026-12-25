import { readFileSync } from "node:fs";
import path from "node:path";
import { letterBucket } from "../../../../scripts/lib/vocab/normalize.js";
import { wordIdBucket } from "../indexes/buildIndexes.js";

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

export function createVocabularyRepository(databaseRoot) {
  const manifest = readJson(path.join(databaseRoot, "manifest.json"));
  const chunkCache = new Map();

  function loadChunk(relativePath) {
    if (!chunkCache.has(relativePath)) {
      chunkCache.set(relativePath, readJson(path.join(databaseRoot, relativePath)));
    }
    return chunkCache.get(relativePath);
  }

  function lookupIndexRecord(idOrWord) {
    const needle = String(idOrWord || "");
    const searchKey = needle.replace(/^word_/, "").toLocaleLowerCase("en");
    const bucket = letterBucket(searchKey.charAt(0) ? searchKey : needle);
    const searchPath = path.join("indexes", "search", bucket + ".json");
    const searchIndex = loadChunk(searchPath);
    return (
      searchIndex.records.find((record) => record.id === needle) ||
      searchIndex.records.find((record) => record.normalized === needle.toLocaleLowerCase("en")) ||
      null
    );
  }

  return {
    manifest,
    getWordById(id) {
      const record = lookupIndexRecord(id);
      if (!record) return null;
      const chunk = loadChunk(record.chunk);
      return chunk.words.find((word) => word.id === record.id) || null;
    },
    searchPrefix(prefix, limit = manifest.pagination.pageSize) {
      const normalized = String(prefix || "").toLocaleLowerCase("en");
      if (!normalized) return [];
      const bucket = letterBucket(normalized);
      const searchIndex = loadChunk(path.join("indexes", "search", bucket + ".json"));
      return searchIndex.records
        .filter((record) => record.normalized.startsWith(normalized))
        .slice(0, limit);
    },
    listLetter(letter, page = 1) {
      const bucket = letterBucket(String(letter || "").toLocaleLowerCase("en"));
      const searchIndex = loadChunk(path.join("indexes", "search", bucket + ".json"));
      const pageSize = manifest.pagination.pageSize;
      const start = Math.max(0, (page - 1) * pageSize);
      return {
        page,
        pageSize,
        total: searchIndex.records.length,
        records: searchIndex.records.slice(start, start + pageSize)
      };
    },
    getFamily(familyId) {
      const familyIndex = loadChunk("indexes/families.json");
      const location = familyIndex.familyLocations[familyId];
      if (!location) return null;
      const chunk = loadChunk(location);
      return chunk.families.find((family) => family.id === familyId) || null;
    },
    getFamiliesForWord(wordId) {
      const familyIndex = loadChunk("indexes/families.json");
      const bucketPath = familyIndex.wordToFamilies[wordIdBucket(wordId)];
      if (!bucketPath) return [];
      const bucket = loadChunk(bucketPath);
      return bucket.wordToFamilies[wordId] || [];
    }
  };
}
