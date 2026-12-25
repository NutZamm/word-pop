import path from "node:path";

export const SOURCE_PATHS = {
  linguabaseVocabulary: ["data_sources", "linguabase", "vocabulary.core.tsv.gzip"],
  linguabaseScores: ["data_sources", "linguabase", "scores_labels.core.tsv.gzip"],
  linguabaseFamilies: ["data_sources", "linguabase", "word_families.core.tsv.gzip"],
  cefrj: ["data_sources", "cefr-j", "cefrj-vocabulary-profile-1.5.csv"],
  octanoveProfile: ["data_sources", "cefr-j", "octanove-vocabulary-profile-c1c2-1.0.csv"],
  octanoveAlt: ["data_sources", "cefr-j", "octanove-vocabulary-cefr-c1c2-1.0.csv"],
  snapshot: ["migration-backup", "vocabulary-source.json"],
  starterWords: ["public", "legacy", "words.js"],
  learningContent: ["public", "legacy", "learning-content.js"],
  backupWords: ["migration-backup", "words.js"],
  backupLearning: ["migration-backup", "learning-content.js"]
};

export function resolveProjectPath(projectRoot, relativeParts) {
  return path.join(projectRoot, ...relativeParts);
}

export function publicDatabaseRoot(projectRoot) {
  return path.join(projectRoot, "public", "data", "vocabulary");
}

export function quarantineRoot(projectRoot) {
  return path.join(projectRoot, "data", "vocabulary", "quarantine");
}
