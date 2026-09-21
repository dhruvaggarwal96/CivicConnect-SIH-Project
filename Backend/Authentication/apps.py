from django.apps import AppConfig


class AuthenticationConfig(AppConfig):
    name = "Authentication"
    # Keep the original Django app label so the existing SQLite tables and
    # migration history remain valid after moving the source folder.
    label = "accounts"
    verbose_name = "Civic AI authentication"
