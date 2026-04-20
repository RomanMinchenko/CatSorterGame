import { Assets, Spritesheet, Texture } from "pixi.js";
import type { SpritesheetData } from "pixi.js";

type SpritesheetLike = SpritesheetData & {
  meta: SpritesheetData["meta"] & {
    image: string;
  };
};

const processedSheets = new Set<string>();

const isSpritesheetLike = (value: unknown): value is SpritesheetLike => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<SpritesheetLike>;
  return (
    typeof candidate.frames === "object" &&
    candidate.frames !== null &&
    typeof candidate.meta?.image === "string"
  );
};

const getLoadEntries = (value: unknown): unknown[] => {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    return Object.values(value);
  }

  return [value];
};

const collectSpritesheetCandidates = (
  value: unknown,
  output: Set<SpritesheetLike>,
  depth = 0,
) => {
  if (!value || depth > 4) {
    return;
  }

  if (isSpritesheetLike(value)) {
    output.add(value);
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) =>
      collectSpritesheetCandidates(item, output, depth + 1),
    );
    return;
  }

  if (typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((item) =>
      collectSpritesheetCandidates(item, output, depth + 1),
    );
  }
};

export const hydrateInlineSpritesheets = async (loadResult: unknown) => {
  if (!INLINE_BUILD) {
    return;
  }

  const entries = getLoadEntries(loadResult);
  const candidates = new Set<SpritesheetLike>();
  entries.forEach((entry) => collectSpritesheetCandidates(entry, candidates));

  const aliasSeeds = [
    "gameplay",
    "gameplay/gameplay",
    "ui",
    "ui/ui",
    "cta",
    "cta/cta",
  ];
  aliasSeeds.forEach((alias) => {
    try {
      collectSpritesheetCandidates(Assets.get(alias), candidates);
    } catch {
      // ignore unavailable aliases
    }
  });

  if (candidates.size === 0) {
    console.warn("[INLINE_FIX] No spritesheet candidates found", {
      loadResultType: typeof loadResult,
      aliasesChecked: aliasSeeds,
    });
  }

  for (const entry of Array.from(candidates)) {
    if (!entry.meta?.image) {
      continue;
    }

    const signature = `${entry.meta.image}|${Object.keys(entry.frames).length}`;
    if (processedSheets.has(signature)) {
      continue;
    }

    let textureResource: unknown;
    try {
      textureResource = await Assets.load(entry.meta.image);
    } catch (error) {
      console.warn("[INLINE_FIX] Unable to load spritesheet image:", {
        image: entry.meta.image,
        error,
      });
      continue;
    }

    const texture =
      textureResource instanceof Texture
        ? textureResource
        : Texture.from(textureResource as string);
    if (texture === Texture.EMPTY) {
      console.warn(
        "[INLINE_FIX] Texture is EMPTY for image:",
        entry.meta.image,
      );
      continue;
    }

    const spritesheet = new Spritesheet(
      texture.source,
      entry as SpritesheetData,
    );
    await spritesheet.parse();

    for (const [frameId, frameTexture] of Object.entries(
      spritesheet.textures,
    )) {
      Assets.cache.set(frameId, frameTexture);
    }

    processedSheets.add(signature);
  }
};