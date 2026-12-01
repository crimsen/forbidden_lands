//! Typisierte Abbilder der TS-Modelle aus `src/model/*`.
//!
//! Feldnamen sind camelCase, damit sie 1:1 zum JSON des Frontends passen.
//! Union-artige Felder (`weight`, `part`, `category`, `discipline`, `die`)
//! bleiben Strings — sie werden bewusst nicht als Enums validiert.

use std::collections::HashMap;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Attribute {
    pub value: i64,
    pub health: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Appearance {
    pub face: String,
    pub body: String,
    pub clothing: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Money {
    pub gold: i64,
    pub silver: i64,
    pub copper: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillRow {
    pub name: String,
    pub attribute: String,
    pub value: i64,
    pub draft: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TalentRow {
    pub name: String,
    pub level: i64,
    pub draft: i64,
    pub has_teacher: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Weapon {
    pub name: String,
    pub grip: String,
    pub bonus: String,
    pub damage: i64,
    pub range: String,
    pub properties: String,
    pub weight: String,
    pub price: Option<i64>,
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArmorItem {
    pub name: String,
    pub part: String,
    pub rating: i64,
    pub weight: String,
    pub properties: String,
    pub price: Option<i64>,
    /// Verbreitung; fehlt in alten Katalogen und bei Waffen grundsätzlich.
    #[serde(default)]
    pub rarity: Option<String>,
    pub notes: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Consumable {
    pub name: String,
    pub die: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearItem {
    pub name: String,
    pub weight: String,
    pub quantity: i64,
    pub price: String,
    #[serde(default)]
    pub rarity: Option<String>,
    pub description: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearEntry<T> {
    pub id: String,
    pub equipped: bool,
    pub data: T,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GearSet {
    pub weapons: Vec<GearEntry<Weapon>>,
    pub armor: Vec<GearEntry<ArmorItem>>,
    pub consumables: Vec<GearEntry<Consumable>>,
    pub items: Vec<GearEntry<GearItem>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MountState {
    pub id: String,
    pub name: String,
    pub animal_name: String,
    #[serde(default)]
    pub strength: Attribute,
    #[serde(default)]
    pub agility: Attribute,
    #[serde(default)]
    pub movement: i64,
    #[serde(default)]
    pub skills: String,
    #[serde(default)]
    pub attack: String,
    #[serde(default)]
    pub damage: String,
    #[serde(default)]
    pub dead: bool,
    pub gear: GearSet,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CharacterState {
    pub name: String,
    pub profession: String,
    pub kin: String,
    pub attributes: HashMap<String, Attribute>,
    pub appearance: Appearance,
    /// Freitext; fehlt in alten Revisionen.
    #[serde(default)]
    pub pride: String,
    #[serde(default)]
    pub dark_secret: String,
    pub skills: Vec<SkillRow>,
    pub xp: i64,
    pub advanced_mode: bool,
    pub talents: Vec<TalentRow>,
    pub character_gear: GearSet,
    pub mounts: Vec<MountState>,
    pub willpower: i64,
    #[serde(default)]
    pub reputation: i64,
    /// Zusätzlicher Rüstungswert (keine Abnutzung); fehlt in alten Revisionen.
    #[serde(default)]
    pub natural_armor: i64,
    pub spellbook: Vec<String>,
    pub notes: String,
    pub money: Money,
    /// Freitext: aktuelle kritische Verletzung; fehlt in alten Revisionen.
    #[serde(default)]
    pub critical_injury: String,
    /// IDs der aktiven Zustände; fehlt in alten Revisionen.
    #[serde(default)]
    pub active_states: Vec<String>,
    /// Panel-IDs, die auf dem Bogen eingeklappt sind; fehlt in alten Revisionen.
    #[serde(default)]
    pub collapsed_panels: Vec<String>,
}

/// Kurzeintrag für die Charakterliste.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CharacterSummary {
    pub id: String,
    pub name: String,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillTemplate {
    pub name: String,
    pub attribute: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Animal {
    pub name: String,
    pub strength: i64,
    pub agility: i64,
    pub skills: String,
    pub movement: i64,
    pub attack: String,
    pub damage: String,
    #[serde(default)]
    pub rideable: bool,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub price: Option<String>,
    #[serde(default)]
    pub rarity: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TalentLevel {
    pub level: i64,
    pub effect: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub artifact: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Talent {
    pub name: String,
    pub category: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub requirement: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub magical: Option<bool>,
    pub levels: Vec<TalentLevel>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Spell {
    pub name: String,
    pub discipline: String,
    pub rank: i64,
    /// Fehlt in alten Revisionen → dann greift der Seed erneut.
    #[serde(default)]
    pub reach: String,
    #[serde(default)]
    pub duration: String,
    #[serde(default)]
    pub component: String,
    pub effect: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StateDefinition {
    pub id: String,
    pub name: String,
    pub icon: String,
    pub rule: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Ruleset {
    /// Version des Katalogs; steuert, wann beim Start eine neue Revision entsteht.
    #[serde(default)]
    pub seed_version: i64,
    /// Fehlt in alten Revisionen → dann greift der Seed erneut.
    #[serde(default)]
    pub attributes: Vec<String>,
    pub weapons: Vec<Weapon>,
    pub armor: Vec<ArmorItem>,
    pub items: Vec<GearItem>,
    pub consumables: Vec<String>,
    pub animals: Vec<Animal>,
    pub talents: Vec<Talent>,
    pub spells: Vec<Spell>,
    pub spell_disciplines: Vec<String>,
    /// Fehlt in alten Revisionen.
    #[serde(default)]
    pub states: Vec<StateDefinition>,
    pub skills: Vec<SkillTemplate>,
    pub kin_options: Vec<String>,
    pub profession_options: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RulesetRevision {
    pub id: String,
    pub ruleset: Ruleset,
}
