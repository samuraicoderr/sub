# Generated migration: add settlement_settings to Organization

from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("organizations", "0003_remove_organization_nomba_account_id_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="organization",
            name="settlement_settings",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]
