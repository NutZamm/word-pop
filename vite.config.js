import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { buildWordFamilyCatalog } from "./scripts/wordFamilyCatalog.js";
import { buildVocabularyAuditReport } from "./scripts/auditVocabularySources.js";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const familyCatalogUrl = "/legacy/word-families.json";
const familyCatalogOutputPath = "legacy/word-families.json";

function wordFamilyCatalogPlugin() {
  let serializedCatalog;

  function getSerializedCatalog() {
    if (serializedCatalog !== undefined) return serializedCatalog;

    const catalog = buildWordFamilyCatalog(projectRoot);
    serializedCatalog = JSON.stringify(catalog);
    console.info(
      "[word-families] Validated " +
        catalog.families.length +
        " families from " +
        catalog.sourceRows.wordFamilies +
        " source rows; filtered members by CC0 vocabulary and safety scores"
    );
    return serializedCatalog;
  }

  return {
    name: "word-pop-word-families",
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const pathname = new URL(
          request.url || "/",
          "http://localhost"
        ).pathname;
        if (pathname !== familyCatalogUrl) return next();

        try {
          response.statusCode = 200;
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-store");
          response.end(getSerializedCatalog());
        } catch (error) {
          next(error);
        }
      });
    },
    buildStart() {
      getSerializedCatalog();
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: familyCatalogOutputPath,
        source: getSerializedCatalog()
      });
    }
  };
}

function vocabularyAuditReportPlugin() {
  return {
    name: "word-pop-vocabulary-source-audit",
    generateBundle() {
      let report;
      try {
        report = buildVocabularyAuditReport(projectRoot);
      } catch (error) {
        report = {
          auditVersion: 1,
          generatedAt: new Date().toISOString(),
          auditError: error && error.message ? error.message : String(error)
        };
      }
      this.emitFile({
        type: "asset",
        fileName: "data/vocabulary/metadata/audit-report.json",
        source: JSON.stringify(report, null, 2)
      });
    }
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    wordFamilyCatalogPlugin(),
    vocabularyAuditReportPlugin()
  ]
});
