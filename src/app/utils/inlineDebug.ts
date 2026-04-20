import { Assets, Texture } from "pixi.js";

const EXPECTED_FRAME_IDS = [
  "button.png",
  "CTA.png",
  "overlay.png",
  "like.png",
  "back.png",
  "shelve_white.png",
  "shelve_yellow.png",
  "shelve_pink.png",
  "shelve_blue.png",
  "shelve_green.png",
  "shelve_orange.png",
  "orange_cat_idle.png",
  "green_cat_idle.png",
  "blue_cat_idle.png",
  "pink_cat_idle.png",
  "yellow_cat_idle.png",
  "white_cat_idle.png",
];

const toStatus = (assetId: string) => {
  const hasInCache = Assets.cache.has(assetId);
  const hasTexture = Texture.from(assetId) !== Texture.EMPTY;

  return {
    assetId,
    hasInCache,
    hasTexture,
  };
};

export const reportInlineBundleDebug = (
  bundleNames: string[],
  loadResult: unknown,
) => {
  if (!INLINE_BUILD) {
    return;
  }

  const report = {
    at: new Date().toISOString(),
    bundleNames,
    expectedFrames: EXPECTED_FRAME_IDS.map(toStatus),
    loadResultType: typeof loadResult,
    loadResultSummary: Array.isArray(loadResult)
      ? `array(${loadResult.length})`
      : loadResult && typeof loadResult === "object"
        ? `object(${Object.keys(loadResult as Record<string, unknown>).length})`
        : String(loadResult),
  };

  const debugGlobal = window as Window & {
    __INLINE_DEBUG__?: (typeof report)[];
  };
  debugGlobal.__INLINE_DEBUG__ ??= [];
  debugGlobal.__INLINE_DEBUG__.push(report);
};