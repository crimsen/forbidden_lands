use sea_orm::entity::prelude::*;

/// Kopfeintrag eines Charakters für die Liste. Der Inhalt selbst steckt in `revision`.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel)]
#[sea_orm(table_name = "character")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: String,
    pub name: String,
    pub created_at: i64,
    pub updated_at: i64,
    /// Soft-Delete (Tombstone); gelöschte Charaktere tauchen nicht mehr in der Liste auf.
    pub deleted_at: Option<i64>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
