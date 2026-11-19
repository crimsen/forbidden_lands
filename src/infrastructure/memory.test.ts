import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createMemoryCharacterRepository,
  createMemoryRulesetRepository
} from "./memory";
import type { CharacterState } from "@/model/character";
import { seedRuleset } from "@/model/ruleset";
import { useCharacterStore } from "@/stores/character";

describe("memory repositories", () => {
  beforeEach(() => setActivePinia(createPinia()));

  const snapshot = (name: string): CharacterState => {
    const store = useCharacterStore();
    store.name = name;
    return JSON.parse(JSON.stringify(store.$state)) as CharacterState;
  };

  it("returns null before anything is stored", async () => {
    const repo = createMemoryCharacterRepository();
    expect(await repo.load("c1")).toBeNull();
  });

  it("returns the latest revision per character", async () => {
    const repo = createMemoryCharacterRepository();
    await repo.append("c1", snapshot("A"));
    await repo.append("c1", snapshot("B"));
    await repo.append("c2", snapshot("C"));

    expect((await repo.load("c1"))?.name).toBe("B");
    expect((await repo.load("c2"))?.name).toBe("C");
  });

  it("stores a snapshot, not a live reference", async () => {
    const repo = createMemoryCharacterRepository();
    const state = snapshot("A");
    await repo.append("c1", state);
    state.name = "geändert";

    expect((await repo.load("c1"))?.name).toBe("A");
  });

  it("ruleset repository returns the latest ruleset with its revision id", async () => {
    const repo = createMemoryRulesetRepository();
    expect(await repo.load()).toBeNull();

    const id = await repo.append(seedRuleset());

    const stored = await repo.load();
    expect(stored?.id).toBe(id);
    expect(stored?.ruleset.weapons.length).toBeGreaterThan(0);
  });
});
