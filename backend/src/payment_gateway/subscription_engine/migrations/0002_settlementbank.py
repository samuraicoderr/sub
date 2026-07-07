# Generated migration: add SettlementBank model

import django.db.models.deletion
from django.db import migrations, models

import src.lib.utils.uuid7


class Migration(migrations.Migration):
    dependencies = [
        ("organizations", "0003_remove_organization_nomba_account_id_and_more"),
        ("subscription_engine", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="SettlementBank",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=src.lib.utils.uuid7.uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("deleted_at", models.DateTimeField(blank=True, null=True)),
                ("name", models.CharField(max_length=255)),
                ("bank_code", models.CharField(max_length=16)),
                ("account_number", models.CharField(max_length=20)),
                ("account_name", models.CharField(max_length=255)),
                ("is_default", models.BooleanField(default=False)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                (
                    "organization",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="settlement_banks",
                        to="organizations.organization",
                    ),
                ),
            ],
            options={
                "ordering": ["-is_default", "-created_at"],
            },
        ),
        migrations.AddConstraint(
            model_name="settlementbank",
            constraint=models.UniqueConstraint(
                condition=models.Q(("deleted_at__isnull", True)),
                fields=("organization", "bank_code", "account_number"),
                name="uniq_settlement_bank_per_org",
            ),
        ),
        migrations.AddIndex(
            model_name="settlementbank",
            index=models.Index(
                fields=["organization", "deleted_at"],
                name="settle_bank_org_deleted_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="settlementbank",
            index=models.Index(
                fields=["organization", "is_default"],
                name="settle_bank_org_default_idx",
            ),
        ),
    ]
