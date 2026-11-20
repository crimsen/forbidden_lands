use sea_orm_migration::prelude::*;

use crate::entity::character_picture;

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(character_picture::Entity)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(character_picture::Column::CharacterId)
                            .text()
                            .not_null()
                            .primary_key(),
                    )
                    .col(
                        ColumnDef::new(character_picture::Column::Data)
                            .text()
                            .not_null(),
                    )
                    .to_owned(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(
                Table::drop().table(character_picture::Entity).to_owned(),
            )
            .await?;
        Ok(())
    }
}
