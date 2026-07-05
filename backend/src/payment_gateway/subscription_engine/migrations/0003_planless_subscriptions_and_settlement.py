# Generated migration: planless subscriptions and settlement fields

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("subscription_engine", "0002_settlementbank"),
    ]

    operations = [
        migrations.AddField(
            model_name="plan",
            name="settlement_bank",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name="plans",
                to="subscription_engine.settlementbank",
            ),
        ),
        migrations.AlterField(
            model_name="subscription",
            name="plan",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="subscriptions",
                to="subscription_engine.plan",
            ),
        ),
        migrations.AddField(
            model_name="subscription",
            name="amount",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="subscription",
            name="currency",
            field=models.CharField(default="NGN", max_length=3),
        ),
        migrations.AddField(
            model_name="subscription",
            name="interval",
            field=models.CharField(
                blank=True,
                choices=[
                    ("weekly", "Weekly"),
                    ("monthly", "Monthly"),
                    ("annual", "Annual"),
                    ("custom", "Custom"),
                ],
                max_length=16,
                null=True,
            ),
        ),
        migrations.AddField(
            model_name="subscription",
            name="interval_count",
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="subscription",
            name="checkout_url",
            field=models.URLField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="subscription",
            name="checkout_reference",
            field=models.CharField(blank=True, default="", max_length=255),
        ),
        migrations.AddField(
            model_name="subscription",
            name="settlement_bank",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.AddIndex(
            model_name="subscription",
            index=models.Index(
                fields=["organization", "checkout_reference"],
                name="sub_checkout_ref_idx",
            ),
        ),
    ]
