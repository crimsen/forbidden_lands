import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { seedRuleset } from "@/model/ruleset";
import { applyCharacterAction } from "./characterActions";
import { useCatalogStore } from "./catalog";
import { useCharacterStore } from "./character";

const setup = () => {
  setActivePinia(createPinia());
  useCatalogStore().hydrate(seedRuleset());
  const character = useCharacterStore();
  character.reset();
  return character;
};

describe("applyCharacterAction", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("weist unbekannte Aktionen ab", () => {
    const store = setup();
    expect(applyCharacterAction(store, "shell.run", { cmd: "rm" })).toBe(false);
    expect(applyCharacterAction(store, "attribute.health", null)).toBe(false);
  });

  it("setzt Attributschaden mit Klammerung", () => {
    const store = setup();
    store.attributes["Stärke"] = { value: 3, health: 0 };
    expect(
      applyCharacterAction(store, "attribute.health", {
        attribute: "Stärke",
        delta: 5
      })
    ).toBe(true);
    expect(store.attributes["Stärke"]?.health).toBe(3);
    applyCharacterAction(store, "attribute.health", {
      attribute: "Stärke",
      delta: -10
    });
    expect(store.attributes["Stärke"]?.health).toBe(0);
  });

  it("setzt nur erlaubte Freitextfelder", () => {
    const store = setup();
    expect(
      applyCharacterAction(store, "text.set", {
        field: "name",
        value: "Ayla"
      })
    ).toBe(true);
    expect(store.name).toBe("Ayla");
    // `picture` steht nicht auf der Allowlist.
    expect(
      applyCharacterAction(store, "text.set", {
        field: "picture",
        value: "data:…"
      })
    ).toBe(false);
  });

  it("ändert Ressourcen und Geld", () => {
    const store = setup();
    applyCharacterAction(store, "resource", { field: "willpower", delta: 2 });
    expect(store.willpower).toBe(2);
    applyCharacterAction(store, "resource", { field: "willpower", delta: -1 });
    expect(store.willpower).toBe(1);
    applyCharacterAction(store, "money.set", { field: "copper", value: 12 });
    expect(store.money.silver).toBe(1);
    expect(store.money.copper).toBe(2);
  });

  it("schaltet Zustände um", () => {
    const store = setup();
    applyCharacterAction(store, "state.toggle", { id: "hungrig" });
    expect(store.activeStates).toContain("hungrig");
    applyCharacterAction(store, "state.toggle", { id: "hungrig" });
    expect(store.activeStates).not.toContain("hungrig");
  });
});
