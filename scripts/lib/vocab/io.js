import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

export function sha256File(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

export function sha256Text(text) {
  return createHash("sha256").update(text).digest("hex");
}

export function readDecodedFile(filePath, compressed = false) {
  const raw = readFileSync(filePath);
  const payload = compressed ? gunzipSync(raw) : raw;
  const hasUtf8Bom =
    payload.length >= 3 &&
    payload[0] === 0xef &&
    payload[1] === 0xbb &&
    payload[2] === 0xbf;
  const withoutBom = hasUtf8Bom ? payload.subarray(3) : payload;
  return {
    text: new TextDecoder("utf-8").decode(withoutBom),
    bytes: statSync(filePath).size,
    sha256: createHash("sha256").update(raw).digest("hex")
  };
}

export function ensureDir(dirPath) {
  mkdirSync(dirPath, { recursive: true });
}

export function resetDir(dirPath) {
  rmSync(dirPath, { recursive: true, force: true });
  mkdirSync(dirPath, { recursive: true });
}

function sortValue(value) {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === "object") {
    const sorted = {};
    Object.keys(value)
      .sort()
      .forEach((key) => {
        sorted[key] = sortValue(value[key]);
      });
    return sorted;
  }
  return value;
}

export function stableStringify(value, pretty = false) {
  return JSON.stringify(sortValue(value), null, pretty ? 2 : 0);
}

export function writeJson(filePath, value, pretty = false) {
  ensureDir(path.dirname(filePath));
  const text = stableStringify(value, pretty) + "\n";
  writeFileSync(filePath, text);
  return {
    path: filePath,
    bytes: Buffer.byteLength(text),
    sha256: sha256Text(text)
  };
}

export function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}
