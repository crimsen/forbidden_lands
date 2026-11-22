import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { seedRuleset } from "@/model/ruleset";
import { STATES } from "@/model/states";
import { useCatalogStore } from "./catalog";

describe("catalog store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("liefert die Zustände aus dem Regelwerk", () => {
    const store = useCatalogStore();
    const ruleset = seedRuleset();
    ruleset.states = [{ id: "x", name: "X", icon: "mdi-x", rule: "r" }];

    store.hydrate(ruleset);

    expect(store.states).toEqual(ruleset.states);
  });

  it("fällt auf die statischen Zustände zurück, wenn das Regelwerk keine hat", () => {
    const store = useCatalogStore();
    const ruleset = seedRuleset();
    ruleset.states = [];

    store.hydrate(ruleset);

    expect(store.states).toEqual(STATES);
  });
});
