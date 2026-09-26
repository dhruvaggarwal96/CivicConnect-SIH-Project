from django.db import migrations


SQLITE_FORWARD = """
CREATE TABLE django_admin_log_new (
    id integer NOT NULL PRIMARY KEY AUTOINCREMENT,
    object_id text NULL,
    object_repr varchar(200) NOT NULL,
    action_flag smallint unsigned NOT NULL CHECK (action_flag >= 0),
    change_message text NOT NULL,
    content_type_id integer NULL REFERENCES django_content_type (id) DEFERRABLE INITIALLY DEFERRED,
    user_id bigint NOT NULL REFERENCES adminauth_adminuser (id) DEFERRABLE INITIALLY DEFERRED,
    action_time datetime NOT NULL
);
INSERT INTO django_admin_log_new
    (id, object_id, object_repr, action_flag, change_message, content_type_id, user_id, action_time)
SELECT id, object_id, object_repr, action_flag, change_message, content_type_id, user_id, action_time
FROM django_admin_log;
DROP TABLE django_admin_log;
ALTER TABLE django_admin_log_new RENAME TO django_admin_log;
"""

SQLITE_BACKWARD = """
CREATE TABLE django_admin_log_old (
    id integer NOT NULL PRIMARY KEY AUTOINCREMENT,
    object_id text NULL,
    object_repr varchar(200) NOT NULL,
    action_flag smallint unsigned NOT NULL CHECK (action_flag >= 0),
    change_message text NOT NULL,
    content_type_id integer NULL REFERENCES django_content_type (id) DEFERRABLE INITIALLY DEFERRED,
    user_id bigint NOT NULL REFERENCES accounts_citizen (id) DEFERRABLE INITIALLY DEFERRED,
    action_time datetime NOT NULL
);
INSERT INTO django_admin_log_old
    (id, object_id, object_repr, action_flag, change_message, content_type_id, user_id, action_time)
SELECT id, object_id, object_repr, action_flag, change_message, content_type_id, user_id, action_time
FROM django_admin_log;
DROP TABLE django_admin_log;
ALTER TABLE django_admin_log_old RENAME TO django_admin_log;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("adminauth", "0001_initial"),
        ("admin", "0003_logentry_add_action_flag_choices"),
    ]

    operations = [
        migrations.RunSQL(SQLITE_FORWARD, SQLITE_BACKWARD),
    ]
