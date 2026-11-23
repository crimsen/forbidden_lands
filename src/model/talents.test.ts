import { describe, expect, it } from "vitest";
import { TALENTS, findTalent, talentArtifactDice } from "./talents";

const talent = (name: string) => {
  const found = findTalent(TALENTS, name);
  if (!found) throw new Error(`Talent fehlt: ${name}`);
  return found;
};

describe("talentArtifactDice", () => {
  it("liest den Artefaktwürfel der erreichten Stufe", () => {
    expect(talentArtifactDice(talent("Axtkämpfer"), 3)).toEqual([8]);
    expect(talentArtifactDice(talent("Unbestechlich"), 2)).toEqual([8]);
  });

  it("gibt unterhalb der Würfelstufe nichts zurück", () => {
    expect(talentArtifactDice(talent("Axtkämpfer"), 2)).toEqual([]);
    expect(talentArtifactDice(talent("Unbestechlich"), 3)).toEqual([]);
  });

  it("gibt für Talente ohne Artefaktwürfel nichts zurück", () => {
    expect(talentArtifactDice(talent("Packesel"), 3)).toEqual([]);
  });
});
