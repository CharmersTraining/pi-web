import assert from "node:assert/strict";
import test from "node:test";
import { getBuiltinModels, getBuiltinProviders } from "@earendil-works/pi-ai/providers/all";

async function loadSubject() {
  try {
    const { createJiti } = await import("jiti");
    return createJiti(import.meta.url).import("./model-order.ts");
  } catch {
    return import("./model-order.ts");
  }
}

const { modelVersion, newestModelsFirst } = await loadSubject();

const ids = (provider) => newestModelsFirst(getBuiltinModels(provider)).map((model) => model.id);

function before(list, a, b) {
  assert.ok(list.includes(a) && list.includes(b), `${a} and ${b} are in the catalog`);
  assert.ok(list.indexOf(a) < list.indexOf(b), `${a} before ${b}`);
}

test("reads the family and version of an id", () => {
  assert.deepEqual(modelVersion("claude-opus-5-5"), { family: "claude-opus-", version: [5, 5] });
  assert.deepEqual(modelVersion("claude-opus-4-5-20251101"), { family: "claude-opus-", version: [4, 5] });
  assert.deepEqual(modelVersion("gpt-6.2-astra"), { family: "gpt-", version: [6, 2] });
  assert.deepEqual(modelVersion("anthropic/claude-opus-4.5"), { family: "anthropic/claude-opus-", version: [4, 5] });
  assert.deepEqual(modelVersion("qwen3.8-max"), { family: "qwen", version: [3, 8] });
  assert.equal(modelVersion("codestral-2508"), null);
  assert.equal(modelVersion("gpt-oss-120b"), null);
  assert.equal(modelVersion("chat-latest"), null);
});

// pi's own catalog, as installed: a new model that breaks the rule fails here.
test("each model of pi's catalog is listed newest version first", () => {
  const anthropic = ids("anthropic");
  before(anthropic, "claude-opus-5-5", "claude-opus-5");
  before(anthropic, "claude-opus-5", "claude-opus-4-8");
  before(anthropic, "claude-opus-4-6", "claude-opus-4-5");
  before(anthropic, "claude-sonnet-5-5", "claude-sonnet-4-6");
  before(anthropic, "claude-haiku-5-5", "claude-haiku-4-5");
  // A snapshot stays after its alias; families stay where pi had them.
  before(anthropic, "claude-opus-4-5", "claude-opus-4-5-20251101");
  before(anthropic, "claude-haiku-4-5-20251001", "claude-opus-5-5");
  before(anthropic, "claude-opus-4-5-20251101", "claude-sonnet-5-5");

  const openai = ids("openai");
  assert.deepEqual(openai.slice(0, 2), ["chat-latest", "gpt-6.2-astra"]);
  before(openai, "gpt-6.1-sol", "gpt-6-sol");
  before(openai, "gpt-6-sol", "gpt-5.6-sol");
  before(openai, "gpt-5.5", "gpt-5");
  before(openai, "gpt-4.1", "gpt-4o");

  const google = ids("google");
  before(google, "gemini-4-argon", "gemini-3.8-flash");
  before(google, "gemini-3.1-pro-preview", "gemini-2.5-pro");

  // A gateway keeps its vendors apart.
  const copilot = ids("github-copilot");
  before(copilot, "claude-opus-5.5", "claude-opus-4.8");
  before(copilot, "claude-sonnet-4.6", "gemini-4-argon");
  before(copilot, "gemini-3.8-flash", "gpt-6.2-astra");
  const openrouter = ids("openrouter");
  before(openrouter, "anthropic/claude-opus-5.5", "anthropic/claude-opus-4.5");
  before(openrouter, "anthropic/claude-opus-4.1", "anthropic/claude-sonnet-5.5");
});

test("only reorders models within a family, keeping every model once", () => {
  for (const provider of getBuiltinProviders()) {
    const models = getBuiltinModels(provider);
    const ordered = newestModelsFirst(models);
    assert.equal(ordered.length, models.length, provider);
    assert.deepEqual(new Set(ordered), new Set(models), provider);
    // The ids before each family's first model are the same as in pi's list.
    const firstOfFamily = new Map();
    for (const model of models) {
      const key = modelVersion(model.id)?.family ?? model.id;
      if (!firstOfFamily.has(key)) firstOfFamily.set(key, firstOfFamily.size);
    }
    const families = ordered.map((model) => firstOfFamily.get(modelVersion(model.id)?.family ?? model.id));
    assert.deepEqual(families, [...families].sort((a, b) => a - b), provider);
  }
});

test("models.json and extension providers keep their own order (#783)", () => {
  const custom = [
    { provider: "my-gateway", id: "claude-opus-4-5" },
    { provider: "my-gateway", id: "claude-opus-5-5" },
  ];
  assert.deepEqual(newestModelsFirst(custom), custom);
  const mixed = [{ provider: "anthropic", id: "claude-opus-4-5" }, ...custom, { provider: "anthropic", id: "claude-opus-5-5" }];
  assert.deepEqual(newestModelsFirst(mixed).map((model) => `${model.provider}/${model.id}`), [
    "anthropic/claude-opus-5-5",
    "anthropic/claude-opus-4-5",
    "my-gateway/claude-opus-4-5",
    "my-gateway/claude-opus-5-5",
  ]);
});
