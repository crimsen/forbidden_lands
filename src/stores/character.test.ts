import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useCharacterStore } from "./character";

describe("character store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("confirmSkill deducts the cumulative cost and applies the draft", () => {
    const store = useCharacterStore();
    const skill = store.skills.find(row => row.name === "Kraft");
    if (!skill) throw new Error("Kraft fehlt");
    store.xp = 100;
    skill.draft = 2; // 1*5 + 2*5 = 15

    store.confirmSkill("Kraft");

    expect(skill.value).toBe(2);
    expect(skill.draft).toBe(2);
    expect(store.xp).toBe(85);
  });

  it("confirmSkill ignores unknown names", () => {
    const store = useCharacterStore();
    store.xp = 100;

    store.confirmSkill("GibtEsNicht");

    expect(store.xp).toBe(100);
  });

  it("confirmTalent costs 3 EP per new level", () => {
    const store = useCharacterStore();
    store.xp = 100;
    store.learnTalent("Axtkämpfer");
    const row = store.talents.find(
      candidate => candidate.name === "Axtkämpfer"
    );
    if (!row) throw new Error("Axtkämpfer fehlt");

    store.confirmTalent("Axtkämpfer");

    expect(row.level).toBe(1);
    expect(store.xp).toBe(97);
  });

  it("magical talent costs triple without a teacher", () => {
    const store = useCharacterStore();
    store.profession = "Druide";
    store.xp = 100;
    store.learnTalent("Weg der Heilung", false);

    store.confirmTalent("Weg der Heilung");

    expect(store.xp).toBe(91); // 3 * 3
  });

  it("magical talent costs normal with a teacher", () => {
    const store = useCharacterStore();
    store.profession = "Druide";
    store.xp = 100;
    store.learnTalent("Weg der Heilung", true);

    store.confirmTalent("Weg der Heilung");

    expect(store.xp).toBe(97);
  });

  it("blocks foreign profession talents unless advanced mode", () => {
    const store = useCharacterStore();
    store.profession = "Druide";

    expect(store.canRaiseTalent("Weg der Klinge", 1)).toBe(false);

    store.advancedMode = true;
    expect(store.canRaiseTalent("Weg der Klinge", 1)).toBe(true);
  });

  it("blocks skipping a talent level", () => {
    const store = useCharacterStore();
    store.learnTalent("Axtkämpfer");

    expect(store.canRaiseTalent("Axtkämpfer", 3)).toBe(false);
    expect(store.canRaiseTalent("Axtkämpfer", 1)).toBe(true);
  });

  it("kin talents are not raisable via the list", () => {
    const store = useCharacterStore();
    expect(store.canRaiseTalent("Nachtaktiv", 1)).toBe(false);
  });

  it("removes a talent", () => {
    const store = useCharacterStore();
    store.learnTalent("Axtkämpfer");

    store.removeTalent("Axtkämpfer");

    expect(
      store.talents.find(row => row.name === "Axtkämpfer")
    ).toBeUndefined();
  });

  it("keeps talent levels non-negative", () => {
    const store = useCharacterStore();
    store.learnTalent("Axtkämpfer");
    const row = store.talents.find(
      candidate => candidate.name === "Axtkämpfer"
    );
    if (!row) throw new Error("Axtkämpfer fehlt");

    store.setTalentLevel("Axtkämpfer", -1);

    expect(row.level).toBe(0);
  });
});
