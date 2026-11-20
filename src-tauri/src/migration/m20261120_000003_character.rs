use sea_orm_migration::prelude::*;

use crate::entity::character;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(character::Entity)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(character::Column::Id)
                            .text()
                            .not_null()
                            .primary_key(),
                    )
                    .col(
                        ColumnDef::new(character::Column::Name)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(character::Column::CreatedAt)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(character::Column::UpdatedAt)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(character::Column::DeletedAt)
                            .big_integer(),
                    )
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(character::Entity).to_owned())
            .await?;
        Ok(())
    }
}
