import type { AssetPackConfig } from "@assetpack/core";
import { AssetPack } from "@assetpack/core";
import { pixiPipes } from "@assetpack/core/pixi";
import { readFile, writeFile } from "node:fs/promises";
import type { Plugin, ResolvedConfig } from "vite";

type ManifestAsset = {
  src: string[];
};

type ManifestBundle = {
  assets: ManifestAsset[];
};

type Manifest = {
  bundles: ManifestBundle[];
};

const manifestPath = "./src/manifest.json";

const pickPngSource = (sources: string[]): string | undefined => {
  const selectors = [
    (src: string) => src.endsWith(".png.json") && !src.includes("@"),
    (src: string) => src.endsWith(".png") && !src.includes("@"),
    (src: string) => src.endsWith(".png.json"),
    (src: string) => src.endsWith(".png"),
  ];

  for (const selector of selectors) {
    const match = sources.find(selector);
    if (match) {
      return match;
    }
  }

  return undefined;
};

const keepOnlyPngSources = async () => {
  const manifestRaw = await readFile(manifestPath, "utf8");
  const manifest = JSON.parse(manifestRaw) as Manifest;

  manifest.bundles.forEach((bundle) => {
    bundle.assets.forEach((asset) => {
      const pngSource = pickPngSource(asset.src);
      if (pngSource) {
        asset.src = [pngSource];
      }
    });
  });

  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8",
  );
};

export function assetpackPlugin() {
  const apConfig = {
    entry: "./raw-assets",
    pipes: [
      ...pixiPipes({
        cacheBust: false,
        manifest: {
          output: "./src/manifest.json",
        },
      }),
    ],
  } as AssetPackConfig;
  let mode: ResolvedConfig["command"];
  let ap: AssetPack | undefined;

  return {
    name: "vite-plugin-assetpack",
    configResolved(resolvedConfig) {
      mode = resolvedConfig.command;
      if (!resolvedConfig.publicDir) return;
      if (apConfig.output) return;
      // remove the root from the public dir
      const publicDir = resolvedConfig.publicDir.replace(process.cwd(), "");

      if (process.platform === "win32") {
        apConfig.output = `${publicDir}/assets/`;
      } else {
        apConfig.output = `.${publicDir}/assets/`;
      }
    },
    buildStart: async () => {
      if (mode === "serve") {
        if (ap) return;
        ap = new AssetPack(apConfig);
        await ap.watch();
        await keepOnlyPngSources();
      } else {
        await new AssetPack(apConfig).run();
        await keepOnlyPngSources();
      }
    },
    buildEnd: async () => {
      if (ap) {
        await ap.stop();
        ap = undefined;
      }
    },
  } as Plugin;
}