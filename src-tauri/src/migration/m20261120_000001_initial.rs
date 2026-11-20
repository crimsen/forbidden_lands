use sea_orm_migration::prelude::*;

use crate::entity::{meta, revision, ruleset_revision};

#[derive(DeriveMigrationName)]
pub struct Migration;

#[async_trait::async_trait]
impl MigrationTrait for Migration {
    async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .create_table(
                Table::create()
                    .table(meta::Entity)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(meta::Column::Key)
                            .text()
                            .not_null()
                            .primary_key(),
                    )
                    .col(ColumnDef::new(meta::Column::Value).text().not_null())
                    .to_owned(),
            )
            .await?;

        manager
            .create_table(
                Table::create()
                    .table(revision::Entity)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(revision::Column::Id)
                            .text()
                            .not_null()
                            .primary_key(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::CharacterId)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::Seq)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::DeviceId)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::RulesetRevisionId)
                            .text(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::CreatedAt)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(revision::Column::Payload)
                            .text()
                            .not_null(),
                    )
                    .to_owned(),
            )
            .await?;

        manager
            .create_index(
                Index::create()
                    .name("idx_revision_character_seq")
                    .table(revision::Entity)
                    .col(revision::Column::CharacterId)
                    .col(revision::Column::Seq)
                    .unique()
                    .if_not_exists()
                    .take(),
            )
            .await?;

        manager
            .create_table(
                Table::create()
                    .table(ruleset_revision::Entity)
                    .if_not_exists()
                    .col(
                        ColumnDef::new(ruleset_revision::Column::Id)
                            .text()
                            .not_null()
                            .primary_key(),
                    )
                    .col(
                        ColumnDef::new(ruleset_revision::Column::Seq)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ruleset_revision::Column::DeviceId)
                            .text()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ruleset_revision::Column::CreatedAt)
                            .big_integer()
                            .not_null(),
                    )
                    .col(
                        ColumnDef::new(ruleset_revision::Column::Payload)
                            .text()
                            .not_null(),
                    )
                    .to_owned(),
            )
            .await?;

        manager
            .create_index(
                Index::create()
                    .name("idx_ruleset_revision_seq")
                    .table(ruleset_revision::Entity)
                    .col(ruleset_revision::Column::Seq)
                    .unique()
                    .if_not_exists()
                    .take(),
            )
            .await?;

        Ok(())
    }

    async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
        manager
            .drop_table(Table::drop().table(revision::Entity).to_owned())
            .await?;
        manager
            .drop_table(
                Table::drop().table(ruleset_revision::Entity).to_owned(),
            )
            .await?;
        manager
            .drop_table(Table::drop().table(meta::Entity).to_owned())
            .await?;
        Ok(())
    }
}
