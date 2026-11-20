use sea_orm::entity::prelude::*;

/// Eine Charakter-Revision: append-only, jede Zeile trägt den vollen Zustand.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "revision")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub character_id: String,
    pub seq: i64,
    pub device_id: String,
    pub ruleset_revision_id: Option<String>,
    pub created_at: i64,
    pub payload: String,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
