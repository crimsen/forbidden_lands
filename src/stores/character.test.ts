import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";
import { useCharacterStore } from "./character";
import { blankWeapon } from "@/model/weapons";
import { ARMOR_ITEMS } from "@/model/armor";
import { blankItem } from "@/model/items";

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

  it("starts with the unarmed weapon", () => {
    const store = useCharacterStore();
    expect(store.weapons.some(weapon => weapon.name === "Unbewaffnet")).toBe(
      true
    );
  });

  it("adds, updates and removes weapons", () => {
    const store = useCharacterStore();
    const initial = store.weapons.length;

    store.addWeapon({ ...blankWeapon(), name: "Testwaffe" });
    expect(store.weapons.length).toBe(initial + 1);

    const index = store.weapons.findIndex(
      weapon => weapon.name === "Testwaffe"
    );
    store.updateWeapon(index, {
      ...blankWeapon(),
      name: "Testwaffe",
      damage: 5
    });
    expect(store.weapons[index]?.damage).toBe(5);

    store.removeWeapon(index);
    expect(
      store.weapons.find(weapon => weapon.name === "Testwaffe")
    ).toBeUndefined();
  });

  it("equips and clears armor slots", () => {
    const store = useCharacterStore();
    const helmet = ARMOR_ITEMS.find(item => item.part === "Kopf");
    if (!helmet) throw new Error("Kopf-Rüstung fehlt");

    store.setArmor(helmet);
    expect(store.armor.Kopf?.name).toBe(helmet.name);

    store.clearArmor("Kopf");
    expect(store.armor.Kopf).toBeNull();
  });

  it("sums the load of carried gear", () => {
    const store = useCharacterStore();
    expect(store.currentLoad).toBe(0);
    expect(store.capacity).toBe(10); // Stärke 5 × 2

    store.addItem({
      ...blankItem(),
      name: "Seil, 10 Meter",
      weight: "Normal",
      quantity: 2
    });

    expect(store.currentLoad).toBe(2);
    expect(store.remainingLoad).toBe(8);
  });

  it("adds the Packesel bonus to the capacity", () => {
    const store = useCharacterStore();
    store.xp = 100;

    store.learnTalent("Packesel");
    store.confirmTalent("Packesel");

    expect(store.capacity).toBe(12); // 10 + 2
  });

  it("counts a consumable as one carried item while it has a die", () => {
    const store = useCharacterStore();

    store.addConsumableUnit("Nahrung");
    expect(store.currentLoad).toBe(1);

    store.useConsumable("Nahrung"); // W6 → aufgebraucht
    expect(store.currentLoad).toBe(0);
  });

  it("routes consumable items to the resource die instead of the inventory", () => {
    const store = useCharacterStore();

    store.addItem({ ...blankItem(), name: "Fackeln" });
    expect(store.items).toHaveLength(0);
    expect(store.consumables.find(row => row.name === "Fackeln")?.die).toBe(
      "W6"
    );

    store.addItem({ ...blankItem(), name: "Seil, 10 Meter" });
    expect(store.items.map(item => item.name)).toContain("Seil, 10 Meter");
  });

  it("creates a separate consumable die per arrow kind", () => {
    const store = useCharacterStore();

    store.addItem({ ...blankItem(), name: "Pfeile, Holzspitze" });
    store.addItem({ ...blankItem(), name: "Pfeile, Eisenspitze" });

    expect(
      store.consumables.find(row => row.name === "Pfeile (Holzspitze)")?.die
    ).toBe("W6");
    expect(
      store.consumables.find(row => row.name === "Pfeile (Eisenspitze)")?.die
    ).toBe("W6");
  });

  it("manages willpower points", () => {
    const store = useCharacterStore();

    store.gainWillpower(3);
    expect(store.willpower).toBe(3);

    store.spendWillpower(1);
    expect(store.willpower).toBe(2);

    store.spendWillpower(5);
    expect(store.willpower).toBe(0);
  });

  it("manages experience points", () => {
    const store = useCharacterStore();

    store.gainExperience(5);
    expect(store.xp).toBe(5);

    store.spendExperience(2);
    expect(store.xp).toBe(3);

    store.spendExperience(10);
    expect(store.xp).toBe(0);
  });

  it("adds and removes spells in the spellbook without duplicates", () => {
    const store = useCharacterStore();

    store.addToSpellbook("Magie entdecken");
    store.addToSpellbook("Magie entdecken");
    expect(store.spellbook).toEqual(["Magie entdecken"]);

    store.removeFromSpellbook("Magie entdecken");
    expect(store.spellbook).toEqual([]);
  });

  it("shows spells only up to the magic talent rank", () => {
    const store = useCharacterStore();
    expect(store.castableSpells.length).toBe(0);

    store.profession = "Druide";
    store.xp = 100;
    store.learnTalent("Weg der Heilung");
    store.confirmTalent("Weg der Heilung"); // Stufe 1

    expect(
      store.castableSpells.some(spell => spell.name === "Seelenheilung")
    ).toBe(true);
    expect(
      store.castableSpells.some(spell => spell.name === "Wiederbelebung")
    ).toBe(false);
  });
});
