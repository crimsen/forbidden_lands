//! Versionierte Schema-Migrationen. Neue Schemaänderungen werden als weitere
//! Migration angelegt und beim Start über `Migrator::up` nachgezogen.

pub use sea_orm_migration::prelude::*;

mod m20261120_000001_initial;
mod m20261120_000002_character_picture;
mod m20261120_000003_character;
mod m20261120_000004_settings;

pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20261120_000001_initial::Migration),
            Box::new(m20261120_000002_character_picture::Migration),
            Box::new(m20261120_000003_character::Migration),
            Box::new(m20261120_000004_settings::Migration),
        ]
    }
}
