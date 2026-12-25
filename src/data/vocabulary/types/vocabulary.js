/**
 * Canonical vocabulary types for the Word Pop central database.
 * Runtime code is JavaScript; these JSDoc typedefs document the contract.
 *
 * @typedef {"verified"|"unverified"|"needs_review"|"excluded"} QualityStatus
 *
 * @typedef {object} SourceRef
 * @property {string} id
 * @property {string[]} fields
 *
 * @typedef {object} QualityInfo
 * @property {QualityStatus} status
 * @property {boolean} needsReview
 * @property {string[]} flags
 *
 * @typedef {object} CanonicalWordEntry
 * @property {string} id
 * @property {string} word
 * @property {string|null} lemma
 * @property {string} lemmaStatus
 * @property {string} normalized
 * @property {string[]} surfaceForms
 * @property {{ipa: string|null, thai: string|null}} pronunciation
 * @property {string[]} partOfSpeech
 * @property {Array<{language: string, text: string, sourceId: string}>} meanings
 * @property {Array<object>} senses
 * @property {Array<{en: string, th: string|null, sourceId: string}>} examples
 * @property {{familyId: string|null, familyIds: string[], members: string[]}} wordFamily
 * @property {Array<{level: string, sourceId: string}>} cefr
 * @property {string[]} categories
 * @property {string[]} synonyms
 * @property {string[]} relatedWords
 * @property {string[]} tags
 * @property {SourceRef[]} sources
 * @property {string[]} legacyIds
 * @property {object|null} linguabase
 * @property {QualityInfo} quality
 *
 * @typedef {object} WordFamilyRecord
 * @property {string} id
 * @property {string} headword
 * @property {string|null} headwordId
 * @property {Array<{word: string, wordId: string|null, role: string, morphType: string|null}>} members
 * @property {string[]} inflections
 * @property {string[]} derivatives
 * @property {Array<object>} relationships
 * @property {object} source
 * @property {QualityStatus} verificationStatus
 * @property {QualityInfo} quality
 *
 * @typedef {object} VocabularyManifest
 * @property {number} schemaVersion
 * @property {string} databaseId
 * @property {string} sourceFingerprint
 * @property {object} pagination
 * @property {object} chunks
 * @property {object} indexes
 */

export const QUALITY_STATUSES = Object.freeze([
  "verified",
  "unverified",
  "needs_review",
  "excluded"
]);

export const SCHEMA_VERSION = 1;
export const DATABASE_ID = "word-pop-central-vocabulary";
