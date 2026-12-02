import { getBuiltinProviders } from "@earendil-works/pi-ai/providers/all";

/**
 * Newest version first among the models of a provider pi ships.
 *
 * pi's catalogs list each provider's models by id, so `claude-opus-4-5` comes
 * before `claude-opus-5-5` and the newest version of a model is the last of
 * its kind. Models whose ids are the same up to their first version number
 * (`claude-opus-`) are listed together, highest version first, where the first
 * of them was; models with the same version, and those without one, keep
 * pi's order. Providers from models.json or an extension keep the order their
 * author gave (#783).
 */

const VERSION = /^(\D*?)(\d+(?:\.\d+)*)$/;

/** Where an id's version starts, and the version: `claude-opus-4-5` → `claude-opus-`, [4, 5]. */
export function modelVersion(id: string): { family: string; version: number[] } | null {
  const tokens = id.split("-");
  for (let i = 0; i < tokens.length; i++) {
    const match = VERSION.exec(tokens[i]);
    // A number of 100 or more is a year or a date, not a version (codestral-2508).
    if (!match || Number(match[2].split(".")[0]) >= 100) continue;
    const family = [...tokens.slice(0, i), match[1]].join("-");
    const version = match[2].split(".").map(Number);
    // Anthropic writes 4.5 as claude-opus-4-5.
    while (/^\d{1,2}$/.test(tokens[i + 1] ?? "")) version.push(Number(tokens[++i]));
    return { family, version };
  }
  return null;
}

function higherFirst(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (b[i] ?? -1) - (a[i] ?? -1);
    if (difference !== 0) return difference;
  }
  return 0;
}

export function newestModelsFirst<T extends { provider: string; id: string }>(models: readonly T[]): T[] {
  const builtin = new Set<string>(getBuiltinProviders());
  // One group per provider and family, in the order of their first model.
  const groups = new Map<string, { model: T; version: number[] }[]>();
  models.forEach((model, index) => {
    const parsed = builtin.has(model.provider) ? modelVersion(model.id) : null;
    const key = parsed ? `${model.provider}\n${parsed.family}` : String(index);
    const entry = { model, version: parsed?.version ?? [] };
    const group = groups.get(key);
    if (group) group.push(entry);
    else groups.set(key, [entry]);
  });
  // Array.prototype.sort is stable: the same version keeps pi's order.
  return [...groups.values()].flatMap((group) => group
    .sort((a, b) => higherFirst(a.version, b.version))
    .map((entry) => entry.model));
}
