from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.db import models
from django.utils import timezone


class CitizenManager(BaseUserManager):
    """Creates citizens who sign in with an email address."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")

        supplied_full_name = extra_fields.get("full_name", "").strip()
        name_fields = ("first_name", "middle_name", "last_name")
        if supplied_full_name and not any(extra_fields.get(field) for field in name_fields):
            name_parts = supplied_full_name.split()
            extra_fields["first_name"] = name_parts[0]
            extra_fields["middle_name"] = " ".join(name_parts[1:-1])
            extra_fields["last_name"] = name_parts[-1] if len(
                name_parts) > 1 else ""

        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("A superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("A superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)


class Citizen(AbstractBaseUser, PermissionsMixin):
    """Citizen profile and consent status collected during registration."""

    # Retained for database compatibility; it is kept in sync from the three
    # structured name fields below and returned as a display value.
    full_name = models.CharField(max_length=150)
    first_name = models.CharField(max_length=75, default="")
    middle_name = models.CharField(max_length=75, default="", blank=True)
    last_name = models.CharField(max_length=75, default="")
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20)
    postal_pin = models.CharField(max_length=6)
    profile_photo = models.ImageField(
        upload_to="profile_photos/%Y/%m/%d", blank=True, null=True)

    # These are the results returned by the Expo permission prompts.
    camera_permission = models.BooleanField(default=False)
    location_permission = models.BooleanField(default=False)
    notifications_permission = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = CitizenManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name", "phone", "postal_pin"]

    class Meta:
        ordering = ["-date_joined"]

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        name = " ".join(part for part in (self.first_name,
                        self.middle_name, self.last_name) if part).strip()
        if name:
            self.full_name = name
        super().save(*args, **kwargs)


class AccessToken(models.Model):
    """A hashed mobile access token. The original token is never saved."""

    citizen = models.ForeignKey(
        "accounts.Citizen",
        on_delete=models.CASCADE,
        related_name="access_tokens",
    )
    key_hash = models.CharField(max_length=64, unique=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Token for {self.citizen.email}"
