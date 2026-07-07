# Generated migration: remove organization-level Nomba credentials

from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        (
            "organizations",
            "0002_rename_org_api_key_org_env_idx_organizatio_organiz_651e41_idx_and_more",
        ),
    ]

    operations = [
        migrations.RemoveField(
            model_name="organization",
            name="nomba_account_id",
        ),
        migrations.RemoveField(
            model_name="organization",
            name="nomba_client_id",
        ),
        migrations.RemoveField(
            model_name="organization",
            name="nomba_client_secret",
        ),
    ]
