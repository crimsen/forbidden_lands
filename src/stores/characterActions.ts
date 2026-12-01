import type { ArmorItem, ArmorPart } from "@/model/armor";
import type { GearItem } from "@/model/items";
import type { ResourceDie } from "@/model/consumables";
import type { Weapon } from "@/model/weapons";
import type { useCharacterStore } from "@/stores/character";

type CharacterStore = ReturnType<typeof useCharacterStore>;

/** Freitextfelder, die die Extension setzen darf (Allowlist, kein Dispatch). */
const TEXT_FIELDS = [
  "name",
  "notes",
  "pride",
  "darkSecret",
  "criticalInjury"
] as const;

const APPEARANCE_FIELDS = ["face", "body", "clothing"] as const;
const MONEY_FIELDS = ["gold", "silver", "copper"] as const;
const RESOURCE_FIELDS = ["willpower", "xp", "reputation"] as const;
const RESOURCE_DICE = ["W6", "W8", "W10", "W12"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const num = (value: unknown, fallback = 0): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

const str = (value: unknown): string =>
  typeof value === "string" ? value : "";

const oneOf = <T extends readonly string[]>(
  options: T,
  value: unknown
): T[number] | undefined =>
  typeof value === "string" && options.includes(value)
    ? (value as T[number])
    : undefined;

/**
 * Wendet eine von der Extension gesendete Aktion an. Die Allowlist ist
 * geschlossen: unbekannte Aktionen werden abgewiesen (kein dynamischer Dispatch).
 * Liefert `false`, wenn die Aktion nicht erlaubt oder ungültig war.
 */
export const applyCharacterAction = (
  store: CharacterStore,
  action: string,
  args: unknown
): boolean => {
  if (!isRecord(args)) return false;

  switch (action) {
    case "attribute.setHealth": {
      const attribute = store.attributes[str(args.attribute)];
      if (!attribute) return false;
      attribute.health = Math.min(
        attribute.value,
        Math.max(0, Math.trunc(num(args.health)))
      );
      return true;
    }

    case "attribute.setValue": {
      const attribute = store.attributes[str(args.attribute)];
      if (!attribute) return false;
      const value = Math.max(0, Math.trunc(num(args.value)));
      attribute.value = value;
      attribute.health = Math.min(attribute.health, value);
      return true;
    }

    case "resource": {
      const field = oneOf(RESOURCE_FIELDS, args.field);
      if (!field) return false;
      const delta = Math.trunc(num(args.delta));
      const gain =
        field === "willpower"
          ? store.gainWillpower
          : field === "xp"
            ? store.gainExperience
            : store.gainReputation;
      const spend =
        field === "willpower"
          ? store.spendWillpower
          : field === "xp"
            ? store.spendExperience
            : store.spendReputation;
      if (delta >= 0) gain(delta);
      else spend(-delta);
      return true;
    }

    case "money.set": {
      const field = oneOf(MONEY_FIELDS, args.field);
      if (!field) return false;
      store.setMoneyField(field, num(args.value));
      return true;
    }

    case "state.toggle": {
      const id = str(args.id);
      if (!id) return false;
      store.toggleState(id);
      return true;
    }

    case "text.set": {
      const field = oneOf(TEXT_FIELDS, args.field);
      if (!field) return false;
      store[field] = str(args.value);
      return true;
    }

    case "appearance.set": {
      const field = oneOf(APPEARANCE_FIELDS, args.field);
      if (!field) return false;
      store.appearance[field] = str(args.value);
      return true;
    }

    case "skill.draft": {
      const row = store.skills.find(entry => entry.name === str(args.name));
      if (!row) return false;
      row.draft = Math.max(row.value, Math.trunc(num(args.value)));
      return true;
    }

    case "skill.confirm":
      return confirmByName(store.skills, str(args.name), store.confirmSkill);

    case "talent.learn": {
      const name = str(args.name);
      if (!name) return false;
      store.learnTalent(name, args.hasTeacher === true);
      return true;
    }

    case "talent.confirm": {
      const name = str(args.name);
      if (!name) return false;
      store.confirmTalent(name);
      return true;
    }

    case "talent.setLevel": {
      const name = str(args.name);
      if (!name) return false;
      store.setTalentLevel(name, Math.trunc(num(args.level)));
      return true;
    }

    case "talent.draft": {
      const row = store.talents.find(entry => entry.name === str(args.name));
      if (!row) return false;
      row.draft = Math.max(0, Math.trunc(num(args.level)));
      return true;
    }

    case "talent.remove": {
      const name = str(args.name);
      if (!name) return false;
      store.removeTalent(name);
      return true;
    }

    case "gear.setEquipped": {
      const id = str(args.id);
      if (!id) return false;
      store.setEquipped(id, args.equipped === true);
      return true;
    }

    case "gear.remove": {
      const id = str(args.id);
      if (!id) return false;
      store.removeEntry(id, str(args.carrier) || "character");
      return true;
    }

    case "gear.setCarrier": {
      const id = str(args.id);
      const carrier = str(args.carrier);
      if (!id || !carrier) return false;
      store.setCarrier(id, carrier);
      return true;
    }

    case "gear.degradeArmor": {
      const id = str(args.id);
      if (!id) return false;
      store.degradeArmor(id, Math.max(0, Math.trunc(num(args.amount))));
      return true;
    }

    case "gear.clearArmor": {
      const part = oneOf(["Kopf", "Körper", "Schild"] as const, args.part);
      if (!part) return false;
      store.clearArmor(part as ArmorPart);
      return true;
    }

    case "consumable.addUnit": {
      const id = str(args.id);
      if (!id) return false;
      store.addConsumableUnit(id);
      return true;
    }

    case "consumable.use": {
      const id = str(args.id);
      if (!id) return false;
      store.useConsumable(id);
      return true;
    }

    case "consumable.setDie": {
      const name = str(args.name);
      const die = oneOf(RESOURCE_DICE, args.die);
      if (!name || !die) return false;
      store.setConsumableDie(name, die as ResourceDie);
      return true;
    }

    case "weapon.add": {
      if (!isRecord(args.weapon)) return false;
      store.addWeapon(args.weapon as unknown as Weapon);
      return true;
    }

    case "weapon.update": {
      const id = str(args.id);
      if (!id || !isRecord(args.weapon)) return false;
      store.updateWeapon(id, args.weapon as unknown as Weapon);
      return true;
    }

    case "weapon.remove": {
      const id = str(args.id);
      if (!id) return false;
      store.removeWeapon(id);
      return true;
    }

    case "armor.set": {
      if (!isRecord(args.armor)) return false;
      store.setArmor(args.armor as unknown as ArmorItem);
      return true;
    }

    case "armor.setNatural": {
      store.naturalArmor = Math.max(0, Math.trunc(num(args.value)));
      return true;
    }

    case "item.add": {
      if (!isRecord(args.item)) return false;
      const item = args.item as unknown as GearItem;
      const carrier = str(args.carrier) || "character";
      if (carrier === "character") store.addItem(item);
      else store.addItemToCarrier(item, carrier);
      return true;
    }

    case "item.update": {
      const id = str(args.id);
      if (!id || !isRecord(args.item)) return false;
      store.updateItem(id, args.item as unknown as GearItem);
      return true;
    }

    case "item.remove": {
      const id = str(args.id);
      if (!id) return false;
      store.removeItem(id);
      return true;
    }

    case "mount.add": {
      store.addMount(str(args.animalName) || undefined);
      return true;
    }

    case "mount.remove": {
      const id = str(args.id);
      if (!id) return false;
      store.removeMount(id);
      return true;
    }

    case "mount.rename": {
      const id = str(args.id);
      if (!id) return false;
      store.renameMount(id, str(args.name));
      return true;
    }

    case "mount.setAnimal": {
      const id = str(args.id);
      const animalName = str(args.animalName);
      if (!id || !animalName) return false;
      store.setMountAnimal(id, animalName);
      return true;
    }

    case "spellbook.add": {
      const name = str(args.name);
      if (!name) return false;
      store.addToSpellbook(name);
      return true;
    }

    case "spellbook.remove": {
      const name = str(args.name);
      if (!name) return false;
      store.removeFromSpellbook(name);
      return true;
    }

    default:
      return false;
  }
};

/** Bestätigt eine Zeile nur, wenn sie existiert (gemeinsamer Skill-Pfad). */
const confirmByName = (
  rows: { name: string }[],
  name: string,
  confirm: (name: string) => void
): boolean => {
  if (!name || !rows.some(row => row.name === name)) return false;
  confirm(name);
  return true;
};
