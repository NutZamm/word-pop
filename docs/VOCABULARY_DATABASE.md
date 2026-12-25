# Word Pop Central Vocabulary Database

This database is the single source of truth for vocabulary data. It is generated from licensed sources and is not wired into the website, lessons, or games in this round.

## Build

```bash
npm run vocab:audit
npm run vocab:build
npm run vocab:validate
```

The generator is deterministic: the same source files produce equivalent JSON. Source files are read only. `wordpop_state_v1`, learning progress, game progress, and legacy word IDs are not changed.

## Licensing

| Source | Status in public database |
| --- | --- |
| Linguabase core vocabulary, scores, word families (CC0 1.0) | Included |
| Word Pop original starter meanings, examples, categories, Thai pronunciation, POS | Included as overlay on the 60 starter words |
| CEFR-J Vocabulary Profile 1.5 | Inspected and quarantined; not merged |
| Octanove C1/C2 (CC BY-SA 4.0) | Inspected; attribution and share-alike reviewed; not merged |
| Gamezxz-derived `vocabulary-source.json` | Not imported |
| TGAT1 | Left empty; no placeholder tags |

Octanove is CC BY-SA 4.0. Mixing it into this database would require attribution and distributing the adapted dataset under the same license. That decision is deferred.

CEFR-J allows use with citation, but redistribution of the profile into a public app database is still treated as uncleared. Public `cefr` arrays stay empty.

## Schema

Canonical word records live under `public/data/vocabulary/words/`. Each record has a stable `id`, exact `word`, search `normalized` form, source attribution, and quality status.

- Lemma is the surface form until a verified lemmatizer or morphology source is added.
- Inflected forms such as `run`, `runs`, `running`, and `ran` remain separate entries.
- Case variants such as `pal` and `PAL` remain separate entries and are listed as duplicate normalized groups.
- Family links preserve those relationships without collapsing grammatical forms.
- Missing IPA, CEFR, synonyms, and TGAT tags stay `null` or empty.
- Linguabase scores are stored as model estimates.
- Linguabase families are stored as heuristic relationships, not verified etymology.

Word families are stored separately under `public/data/vocabulary/families/` and linked by ID.

## Loading

The manifest describes chunked JSON, alphabetical buckets, search indexes, family indexes, and pagination. Clients should load `manifest.json` first, then only the chunks they need.

Family lookup locations stay in `indexes/families.json`. The larger word-to-family map is split into letter buckets under `indexes/word-families/` so each published JSON file stays under GitHub's 100 MB file limit.

## Quality

Records are classified as `verified`, `unverified`, `needs_review`, or `excluded`. Problematic records are retained and listed in `review/needs-review.json` and `review/excluded.json`.

No record is marked `verified` in this build: Linguabase is a large model-assisted map, and Word Pop starter overlays have not been independently linguistically reviewed.

## Quarantine

Licensing inspection output is written to `data/vocabulary/quarantine/` and is not published with the app database.
