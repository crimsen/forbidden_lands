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

  it("takes the attribute names from the catalog and starts them at 0", () => {
    const store = useCharacterStore();

    expect(Object.keys(store.attributes)).toEqual([
      "Stärke",
      "Geschicklichkeit",
      "Verstand",
      "Empathie"
    ]);
    expect(Object.values(store.attributes).every(row => row.value === 0)).toBe(
      true
    );
  });

  it("reconciles attributes that are new in the catalog", () => {
    const store = useCharacterStore();
    store.attributes["Stärke"]!.value = 3;

    store.reconcileAttributes(["Stärke", "Weisheit"]);

    expect(store.attributes["Stärke"]!.value).toBe(3);
    expect(store.attributes["Weisheit"]).toEqual({ value: 0, health: 0 });
  });

  it("reset restores the catalog defaults", () => {
    const store = useCharacterStore();
    store.name = "X";
    store.xp = 42;
    store.picture = "data:image/png;base64,AAAA";
    store.pride = "Stolz";
    store.darkSecret = "Geheim";
    store.reputation = 5;
    store.talents.push({
      name: "Axtkämpfer",
      level: 1,
      draft: 1,
      hasTeacher: false
    });
    store.addMount();
    store.attributes["Stärke"]!.value = 3;
    store.togglePanel("weapons");

    store.reset();

    expect(store.name).toBe("");
    expect(store.xp).toBe(0);
    expect(store.picture).toBeUndefined();
    expect(store.pride).toBe("");
    expect(store.darkSecret).toBe("");
    expect(store.reputation).toBe(0);
    expect(store.talents).toHaveLength(0);
    expect(store.mounts).toHaveLength(0);
    expect(store.collapsedPanels).toEqual([]);
    expect(store.attributes["Stärke"]!.value).toBe(0);
    expect(store.skills.length).toBeGreaterThan(0);
    expect(
      store.characterGear.weapons.some(
        entry => entry.data.name === "Unbewaffnet"
      )
    ).toBe(true);
  });

  it("applies a creation setup", () => {
    const store = useCharacterStore();
    store.name = "Alt";
    store.xp = 99;

    store.applySetup({
      name: "Neu",
      kin: "Zwerge",
      profession: "Kämpfer",
      attributes: { Stärke: 6, Geschicklichkeit: 4, Verstand: 2, Empathie: 2 },
      skills: { Kraft: 3, Ausdauer: 2 },
      professionTalent: "Axtkämpfer",
      professionTalentLevel: 1,
      generalTalents: [{ name: "Bogner", level: 2 }],
      pride: "Stolz",
      darkSecret: "Geheim",
      appearance: { face: "F", body: "K", clothing: "K" },
      reputation: 1,
      advancedMode: true,
      equipment: {
        rolledSilver: 6,
        granted: [{ kind: "weapon", name: "Messer" }],
        bought: [{ kind: "item", name: "Seil, 10 Meter" }],
        supplies: [{ name: "Pfeile", die: "W10" }],
        mount: "Reitpferd"
      }
    });

    expect(store.name).toBe("Neu");
    expect(store.kin).toBe("Zwerge");
    expect(store.profession).toBe("Kämpfer");
    expect(store.attributes["Stärke"]!.value).toBe(6);
    expect(store.skills.find(row => row.name === "Kraft")?.value).toBe(3);
    expect(store.skills.find(row => row.name === "Heimlichkeit")?.value).toBe(
      0
    );
    expect(store.talents).toEqual([
      { name: "Axtkämpfer", level: 1, draft: 1, hasTeacher: false },
      { name: "Bogner", level: 2, draft: 2, hasTeacher: false }
    ]);
    expect(store.pride).toBe("Stolz");
    expect(store.darkSecret).toBe("Geheim");
    expect(store.reputation).toBe(1);
    expect(store.advancedMode).toBe(true);
    expect(store.xp).toBe(0); // reset vor dem Anwenden

    // Ausrüstung: Messer gratis, Seil (2 Silber) gekauft, 6 Silber gewürfelt.
    expect(
      store.characterGear.weapons.some(entry => entry.data.name === "Messer")
    ).toBe(true);
    expect(
      store.characterGear.items.some(
        entry => entry.data.name === "Seil, 10 Meter"
      )
    ).toBe(true);
    expect(
      store.characterGear.consumables.find(row => row.data.name === "Pfeile")
        ?.data.die
    ).toBe("W10");
    expect(store.mounts[0]?.animalName).toBe("Reitpferd");
    expect(store.money).toEqual({ gold: 0, silver: 4, copper: 0 });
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

  it("relearns a talent that was reset to level 0", () => {
    const store = useCharacterStore();
    store.learnTalent("Axtkämpfer");
    store.setTalentLevel("Axtkämpfer", 0);

    store.learnTalent("Axtkämpfer");

    expect(store.talents.find(row => row.name === "Axtkämpfer")).toEqual({
      name: "Axtkämpfer",
      level: 0,
      draft: 1,
      hasTeacher: false
    });
  });

  it("starts with the unarmed weapon", () => {
    const store = useCharacterStore();
    expect(
      store.characterGear.weapons.some(
        entry => entry.data.name === "Unbewaffnet"
      )
    ).toBe(true);
  });

  it("adds, updates and removes weapons", () => {
    const store = useCharacterStore();
    const initial = store.characterGear.weapons.length;

    store.addWeapon({ ...blankWeapon(), name: "Testwaffe" });
    expect(store.characterGear.weapons.length).toBe(initial + 1);

    const entry = store.characterGear.weapons.find(
      row => row.data.name === "Testwaffe"
    );
    if (!entry) throw new Error("Testwaffe fehlt");
    store.updateWeapon(entry.id, {
      ...blankWeapon(),
      name: "Testwaffe",
      damage: 5
    });
    expect(
      store.characterGear.weapons.find(row => row.id === entry.id)?.data.damage
    ).toBe(5);

    store.removeWeapon(entry.id);
    expect(
      store.characterGear.weapons.find(row => row.data.name === "Testwaffe")
    ).toBeUndefined();
  });

  it("equips and clears armor slots", () => {
    const store = useCharacterStore();
    const helmet = ARMOR_ITEMS.find(item => item.part === "Kopf");
    if (!helmet) throw new Error("Kopf-Rüstung fehlt");

    store.setArmor(helmet);
    const equipped = () =>
      store.characterGear.armor.find(
        row => row.equipped && row.data.part === "Kopf"
      );
    expect(equipped()?.data.name).toBe(helmet.name);

    store.clearArmor("Kopf");
    expect(equipped()).toBeUndefined();
  });

  it("degrades armor rating without going below zero", () => {
    const store = useCharacterStore();
    const body = ARMOR_ITEMS.find(
      item => item.name === "Kettenrüstung" && item.part === "Körper"
    );
    if (!body) throw new Error("Kettenrüstung fehlt");

    store.setArmor(body);
    const armor = store.characterGear.armor.find(
      row => row.data.part === "Körper"
    );
    if (!armor) throw new Error("Rüstung fehlt");
    expect(armor.data.rating).toBe(6);

    store.degradeArmor(armor.id, 2);
    expect(armor.data.rating).toBe(4);

    store.degradeArmor(armor.id, 9);
    expect(armor.data.rating).toBe(0);
  });

  it("moves gear to a mount and back without equipment", () => {
    const store = useCharacterStore();
    store.addMount();
    const mount = store.mounts[0];
    if (!mount) throw new Error("Reittier fehlt");
    store.addWeapon({ ...blankWeapon(), name: "Testwaffe" });
    const entry = store.characterGear.weapons.find(
      row => row.data.name === "Testwaffe"
    );
    if (!entry) throw new Error("Testwaffe fehlt");
    expect(entry.equipped).toBe(true);

    store.moveToMount(mount.id, entry.id);
    expect(store.characterGear.weapons.some(row => row.id === entry.id)).toBe(
      false
    );
    expect(mount.gear.weapons.some(row => row.id === entry.id)).toBe(true);
    expect(mount.gear.weapons.find(row => row.id === entry.id)?.equipped).toBe(
      false
    );

    store.moveToCharacter(mount.id, entry.id);
    const back = store.characterGear.weapons.find(row => row.id === entry.id);
    expect(back?.equipped).toBe(false);
  });

  it("computes the mount carrying capacity from the animal strength", () => {
    const store = useCharacterStore();
    store.addMount();
    const mount = store.mounts[0];
    if (!mount) throw new Error("Reittier fehlt");
    store.setMountAnimal(mount.id, "Reitpferd");

    expect(store.mountCapacity(mount)).toBe(10); // Stärke 5 × 2
    expect(store.mountLoad(mount)).toBe(0);
  });

  it("reassigns the carrier and adds items straight to a mount", () => {
    const store = useCharacterStore();
    store.addMount();
    const mount = store.mounts[0];
    if (!mount) throw new Error("Reittier fehlt");

    store.addItemToCarrier({ ...blankItem(), name: "Seil" }, mount.id);
    expect(store.characterGear.items).toHaveLength(0);
    const entry = mount.gear.items.find(row => row.data.name === "Seil");
    if (!entry) throw new Error("Seil fehlt");

    store.setCarrier(entry.id, "character");
    expect(mount.gear.items).toHaveLength(0);
    expect(
      store.characterGear.items.find(row => row.data.name === "Seil")
    ).toBeDefined();
  });

  it("sums the load of carried gear", () => {
    const store = useCharacterStore();
    store.attributes["Stärke"]!.value = 5;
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
    store.attributes["Stärke"]!.value = 5;
    store.xp = 100;

    store.learnTalent("Packesel");
    store.confirmTalent("Packesel");

    expect(store.capacity).toBe(12); // 10 + 2
  });

  it("counts a consumable as one carried item while it has a die", () => {
    const store = useCharacterStore();
    const food = store.characterGear.consumables.find(
      row => row.data.name === "Nahrung"
    );
    if (!food) throw new Error("Nahrung fehlt");

    store.addConsumableUnit(food.id);
    expect(store.currentLoad).toBe(1);

    store.useConsumable(food.id); // W6 → aufgebraucht
    expect(store.currentLoad).toBe(0);
  });

  it("lowers the consumable only when the use roll is a 1 or 2", () => {
    const store = useCharacterStore();
    const food = store.characterGear.consumables.find(
      row => row.data.name === "Nahrung"
    );
    if (!food) throw new Error("Nahrung fehlt");

    store.addConsumableUnit(food.id);
    store.addConsumableUnit(food.id); // W8

    store.useConsumableRoll(food.id, 5);
    expect(food.data.die).toBe("W8");

    store.useConsumableRoll(food.id, 2);
    expect(food.data.die).toBe("W6");

    store.useConsumableRoll(food.id, 1);
    expect(food.data.die).toBeNull();
  });

  it("routes consumable items to the resource die instead of the inventory", () => {
    const store = useCharacterStore();

    store.addItem({ ...blankItem(), name: "Fackeln" });
    expect(store.characterGear.items).toHaveLength(0);
    expect(
      store.characterGear.consumables.find(row => row.data.name === "Fackeln")
        ?.data.die
    ).toBe("W6");

    store.addItem({ ...blankItem(), name: "Seil, 10 Meter" });
    expect(store.characterGear.items.map(row => row.data.name)).toContain(
      "Seil, 10 Meter"
    );
  });

  it("creates a separate consumable die per arrow kind", () => {
    const store = useCharacterStore();

    store.addItem({ ...blankItem(), name: "Pfeile, Holzspitze" });
    store.addItem({ ...blankItem(), name: "Pfeile, Eisenspitze" });

    expect(
      store.characterGear.consumables.find(
        row => row.data.name === "Pfeile (Holzspitze)"
      )?.data.die
    ).toBe("W6");
    expect(
      store.characterGear.consumables.find(
        row => row.data.name === "Pfeile (Eisenspitze)"
      )?.data.die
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

  it("manages reputation points", () => {
    const store = useCharacterStore();

    store.gainReputation(4);
    expect(store.reputation).toBe(4);

    store.spendReputation(1);
    expect(store.reputation).toBe(3);

    store.spendReputation(9);
    expect(store.reputation).toBe(0);
  });

  it("normalizes money (10 copper = 1 silver, 10 silver = 1 gold)", () => {
    const store = useCharacterStore();

    store.setMoneyField("copper", 25);
    expect(store.money).toEqual({ gold: 0, silver: 2, copper: 5 });

    store.setMoneyField("silver", 12);
    expect(store.money).toEqual({ gold: 1, silver: 2, copper: 5 });

    store.setMoneyField("gold", -5);
    expect(store.money.gold).toBe(0);
  });

  it("converts freely entered money on demand", () => {
    const store = useCharacterStore();
    store.money.gold = 0;
    store.money.silver = 12;
    store.money.copper = 25;

    store.normalizeMoney();

    expect(store.money).toEqual({ gold: 1, silver: 4, copper: 5 });
  });

  it("adds and removes spells in the spellbook without duplicates", () => {
    const store = useCharacterStore();

    store.addToSpellbook("Magie entdecken");
    store.addToSpellbook("Magie entdecken");
    expect(store.spellbook).toEqual(["Magie entdecken"]);

    store.removeFromSpellbook("Magie entdecken");
    expect(store.spellbook).toEqual([]);
  });

  it("toggles collapsed panels", () => {
    const store = useCharacterStore();

    expect(store.collapsedPanels).toEqual([]);
    store.togglePanel("weapons");
    expect(store.collapsedPanels).toEqual(["weapons"]);
    store.togglePanel("weapons");
    expect(store.collapsedPanels).toEqual([]);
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
