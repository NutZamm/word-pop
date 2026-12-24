function textOrNull(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function stringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.map(textOrNull).filter(Boolean);
}

export function normalizeVocabularyRecord(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    throw new Error("Vocabulary source contains an invalid record");
  }

  const example = Array.isArray(item.examples) ? item.examples[0] : null;

  return {
    word: textOrNull(item.word) || "",
    ipa: textOrNull(item.ipa),
    pronunciation_th: null,
    translation: textOrNull(item.translations && item.translations.th),
    part_of_speech: textOrNull(item.pos),
    level: textOrNull(item.level),
    category: stringArray(item.cats),
    definition: textOrNull(item.definition),
    example: textOrNull(example && example.en),
    example_translation: textOrNull(
      example && example.translations && example.translations.th
    ),
    synonyms: stringArray(item.synonyms),
    antonyms: [],
    audio_url: null
  };
}

export function normalizeVocabularyBank(source) {
  if (!Array.isArray(source)) {
    throw new Error("Vocabulary source must be an array");
  }

  return source.map((item, index) => {
    const record = normalizeVocabularyRecord(item);
    if (!record.word) {
      throw new Error("Vocabulary source record " + index + " has no word");
    }
    return record;
  });
}
