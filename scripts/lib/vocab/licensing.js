export const SOURCE_CATALOG = {
  linguabaseVocabulary: {
    id: "linguabase-vocabulary-core",
    name: "Linguabase core vocabulary",
    license: "CC0-1.0",
    publishable: true,
    role: "primary_headwords"
  },
  linguabaseScores: {
    id: "linguabase-scores-labels-core",
    name: "Linguabase core scores and labels",
    license: "CC0-1.0",
    publishable: true,
    role: "model_estimates"
  },
  linguabaseFamilies: {
    id: "linguabase-word-families-core",
    name: "Linguabase core word families",
    license: "CC0-1.0",
    publishable: true,
    role: "heuristic_relationships"
  },
  wordpopOriginal: {
    id: "wordpop-original",
    name: "Word Pop original starter learning content",
    license: "Word Pop original",
    publishable: true,
    role: "starter_overlay"
  },
  cefrj: {
    id: "cefr-j-vocabulary-profile-1.5",
    name: "CEFR-J Vocabulary Profile 1.5",
    license: "Tono Laboratory / TUFS; citation required; redistribution not cleared",
    publishable: false,
    role: "quarantine"
  },
  octanove: {
    id: "octanove-vocabulary-profile-c1c2-1.0",
    name: "Octanove Vocabulary Profile C1/C2 1.0",
    license: "CC-BY-SA-4.0",
    publishable: false,
    role: "quarantine",
    obligations: [
      "Attribution required",
      "Share-Alike: adapted database would need to be CC BY-SA 4.0",
      "Indicate modifications"
    ]
  },
  gamezxzSnapshot: {
    id: "gamezxz-derived-snapshot",
    name: "Gamezxz-derived vocabulary snapshot",
    license: "unresolved",
    publishable: false,
    role: "quarantine"
  },
  tgat1: {
    id: "tgat1",
    name: "TGAT1 classifications",
    license: "no verified reusable source",
    publishable: false,
    role: "intentionally_empty"
  }
};

export const PUBLISHABLE_SOURCE_IDS = new Set(
  Object.values(SOURCE_CATALOG)
    .filter((source) => source.publishable)
    .map((source) => source.id)
);

export const QUARANTINED_SOURCE_IDS = new Set(
  Object.values(SOURCE_CATALOG)
    .filter((source) => !source.publishable)
    .map((source) => source.id)
);
