import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const outDir = path.resolve(projectRoot, "dist-inline");

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toDataUrl = (filePath, buffer) => {
  const ext = path.extname(filePath).toLowerCase();
  const fileName = path.posix.basename(filePath);
  const mimeByExt = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".json": "application/json",
    ".mp3": "audio/mpeg",
    ".ogg": "audio/ogg",
    ".wav": "audio/wav",
  };

  const mime = mimeByExt[ext] ?? "application/octet-stream";
  return `data:${mime};name=${encodeURIComponent(fileName)};base64,${buffer.toString("base64")}`;
};

const collectFiles = async (dir) => {
  const result = [];
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await collectFiles(fullPath)));
    } else {
      result.push(fullPath);
    }
  }

  return result;
};

const normalizeRelativePath = (value) => value.split(path.sep).join("/");

const isInlineCandidate = (relativePath, excludedFiles) => {
  const normalized = normalizeRelativePath(relativePath);
  if (excludedFiles.has(normalized)) {
    return false;
  }

  return !normalized.endsWith(".html");
};

const inlineAssetReferences = (content, assetMap) => {
  let updated = content;

  for (const [assetPath, dataUrl] of assetMap) {
    const escaped = escapeRegExp(assetPath);
    updated = updated.replace(
      new RegExp(`(["'])${escaped}(["'])`, "g"),
      `$1${dataUrl}$2`,
    );

    updated = updated.replace(
      new RegExp(`(\\burl\\()${escaped}(\\))`, "g"),
      `$1${dataUrl}$2`,
    );
  }

  return updated;
};

await build({
  configFile: path.resolve(projectRoot, "vite.inline.config.ts"),
  mode: "production",
});

const htmlPath = path.join(outDir, "index.html");
let html = await readFile(htmlPath, "utf8");

const scriptMatches = [
  ...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g),
];
const styleMatches = [
  ...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g),
];
const scriptFiles = scriptMatches.map((match) => match[1].replace(/^\//, ""));
const styleFiles = styleMatches.map((match) => match[1].replace(/^\//, ""));

let scriptContent = "";
for (const match of scriptMatches) {
  const src = match[1].replace(/^\//, "");
  const fullPath = path.join(outDir, src);
  scriptContent += `\n${await readFile(fullPath, "utf8")}`;
}

let styleContent = "";
for (const match of styleMatches) {
  const href = match[1].replace(/^\//, "");
  const fullPath = path.join(outDir, href);
  styleContent += `\n${await readFile(fullPath, "utf8")}`;
}

const excludedFiles = new Set([...scriptFiles, ...styleFiles, "index.html"]);
const assetMap = new Map();
const outFiles = await collectFiles(outDir);
const fileBufferMap = new Map();

for (const filePath of outFiles) {
  const relativePath = normalizeRelativePath(path.relative(outDir, filePath));
  fileBufferMap.set(relativePath, await readFile(filePath));
}

const dataUrlCache = new Map();
const getDataUrlByRelativePath = (relativePath) => {
  const normalizedPath = normalizeRelativePath(relativePath);
  const cached = dataUrlCache.get(normalizedPath);
  if (cached) {
    return cached;
  }

  const fileBuffer = fileBufferMap.get(normalizedPath);
  if (!fileBuffer) {
    return undefined;
  }

  let sourceBuffer = fileBuffer;
  const extension = path.extname(normalizedPath).toLowerCase();
  if (extension === ".json") {
    try {
      const json = JSON.parse(fileBuffer.toString("utf8"));
      const imageName = json?.meta?.image;
      if (typeof imageName === "string" && imageName.length > 0) {
        const dirName = path.posix.dirname(normalizedPath);
        const imageRelativePath = path.posix.join(dirName, imageName);
        const imageDataUrl = getDataUrlByRelativePath(imageRelativePath);
        if (imageDataUrl) {
          json.meta.image = imageDataUrl;
          sourceBuffer = Buffer.from(JSON.stringify(json), "utf8");
        }
      }
    } catch {
      // keep original JSON if it cannot be parsed
    }
  }

  const dataUrl = toDataUrl(normalizedPath, sourceBuffer);
  dataUrlCache.set(normalizedPath, dataUrl);
  return dataUrl;
};

for (const filePath of outFiles) {
  const relativePath = normalizeRelativePath(path.relative(outDir, filePath));

  if (!isInlineCandidate(relativePath, excludedFiles)) {
    continue;
  }

  const dataUrl = getDataUrlByRelativePath(relativePath);
  if (!dataUrl) {
    continue;
  }

  assetMap.set(relativePath, dataUrl);
  assetMap.set(`/${relativePath}`, dataUrl);
  assetMap.set(`./${relativePath}`, dataUrl);

  if (relativePath.startsWith("assets/")) {
    const withoutAssetsPrefix = relativePath.slice("assets/".length);
    assetMap.set(withoutAssetsPrefix, dataUrl);
    assetMap.set(`/${withoutAssetsPrefix}`, dataUrl);
    assetMap.set(`./${withoutAssetsPrefix}`, dataUrl);
  }
}

scriptContent = inlineAssetReferences(scriptContent, assetMap);
styleContent = inlineAssetReferences(styleContent, assetMap);

html = inlineAssetReferences(html, assetMap)
  .replace(/<script[^>]*src="[^"]+"[^>]*><\/script>/g, "")
  .replace(/<link[^>]*rel="stylesheet"[^>]*href="[^"]+"[^>]*>/g, "")
  .replace("</head>", `<style>${styleContent.trim()}</style></head>`)
  .replace("</body>", `<script>${scriptContent.trim()}</script></body>`);

await writeFile(path.join(outDir, "index.inline.html"), html, "utf8");

for (const match of [...scriptMatches, ...styleMatches]) {
  const relativeFile = match[1].replace(/^\//, "");
  const fullPath = path.join(outDir, relativeFile);
  await rm(fullPath, { force: true });
}

for (const filePath of outFiles) {
  const relativePath = normalizeRelativePath(path.relative(outDir, filePath));
  if (!isInlineCandidate(relativePath, excludedFiles)) {
    continue;
  }

  await rm(filePath, { force: true });
}

console.log(
  "Inline build created:",
  path.relative(projectRoot, path.join(outDir, "index.inline.html")),
);