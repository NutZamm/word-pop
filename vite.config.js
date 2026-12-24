import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { normalizeVocabularyBank } from "./scripts/vocabularySchema.js";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const vocabularySourcePath = path.join(
  projectRoot,
  "migration-backup",
  "vocabulary-source.json"
);
const vocabularyUrl = "/legacy/vocabulary-source.json";
const vocabularyOutputPath = "legacy/vocabulary-source.json";
const vocabularyFields = [
  "word",
  "ipa",
  "pronunciation_th",
  "translation",
  "part_of_speech",
  "level",
  "category",
  "definition",
  "example",
  "example_translation",
  "synonyms",
  "antonyms",
  "audio_url"
];

function vocabularySchemaPlugin() {
  let serializedVocabulary;

  function getSerializedVocabulary() {
    if (serializedVocabulary !== undefined) return serializedVocabulary;

    const source = JSON.parse(readFileSync(vocabularySourcePath, "utf8"));
    const vocabulary = normalizeVocabularyBank(source);

    if (vocabulary.length < 3000) {
      throw new Error("Normalized vocabulary bank is too small");
    }

    vocabulary.forEach((record, index) => {
      const hasExpectedFields =
        Object.keys(record).length === vocabularyFields.length &&
        vocabularyFields.every((field) =>
          Object.prototype.hasOwnProperty.call(record, field)
        );
      if (!hasExpectedFields || typeof record.word !== "string") {
        throw new Error("Normalized vocabulary record " + index + " is invalid");
      }
    });

    const playableWordCount = new Set(
      vocabulary
        .filter((record) => record.translation)
        .map((record) => record.word.toLowerCase())
    ).size;
    if (playableWordCount < 3000) {
      throw new Error("Normalized vocabulary bank has too few translated words");
    }

    serializedVocabulary = JSON.stringify(vocabulary);
    console.info(
      "[vocabulary-schema] Normalized " +
        vocabulary.length +
        " records; " +
        playableWordCount +
        " have Thai translations"
    );
    return serializedVocabulary;
  }

  return {
    name: "word-pop-vocabulary-schema",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(
          request.url || "/",
          "http://localhost"
        ).pathname;
        if (pathname !== vocabularyUrl) return next();

        try {
          response.statusCode = 200;
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(getSerializedVocabulary());
        } catch (error) {
          next(error);
        }
      });
    },
    buildStart() {
      getSerializedVocabulary();
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: vocabularyOutputPath,
        source: getSerializedVocabulary()
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), vocabularySchemaPlugin()]
});
