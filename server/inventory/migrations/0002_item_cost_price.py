from django.db import migrations


class Migration(migrations.Migration):
    """Nothing to do: cost_price is already in 0001_initial.

    Adding them a second time stopped a new database from being created. The file stays
    so databases that recorded this migration keep working.
    """

    dependencies = [
        ('inventory', '0001_initial'),
    ]

    operations = []
