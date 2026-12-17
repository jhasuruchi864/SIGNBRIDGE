from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.auth import (
    AccessibilitySetting,
    PasswordResetToken,
    Profile,
    Role,
    User,
    UserRole,
    UserSession,
)

DEFAULT_ROLES = [
    ("User", "Standard SignBridge user"),
    ("Teacher", "ISL Academy educator"),
    ("Employer", "Inclusive employer account"),
    ("Moderator", "Community moderator"),
    ("Administrator", "Platform administrator"),
]


class AuthRepository:
    """Data access layer for authentication, roles, sessions, and profiles."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def ensure_default_roles(self) -> dict[str, Role]:
        existing = {
            role.name: role for role in self.db.scalars(select(Role)).all()
        }
        created = False
        for name, description in DEFAULT_ROLES:
            if name not in existing:
                role = Role(name=name, description=description)
                self.db.add(role)
                existing[name] = role
                created = True
        if created:
            self.db.flush()
        return existing

    def get_user_by_email(self, email: str) -> User | None:
        stmt = (
            select(User)
            .options(
                joinedload(User.profile),
                joinedload(User.accessibility_settings),
                joinedload(User.user_roles).joinedload(UserRole.role),
            )
            .where(User.email == email.lower())
        )
        return self.db.scalars(stmt).unique().first()

    def get_user_by_id(self, user_id: str) -> User | None:
        stmt = (
            select(User)
            .options(
                joinedload(User.profile),
                joinedload(User.accessibility_settings),
                joinedload(User.user_roles).joinedload(UserRole.role),
            )
            .where(User.id == user_id)
        )
        return self.db.scalars(stmt).unique().first()

    def create_user(
        self,
        *,
        email: str,
        password_hash: str,
        full_name: str,
        user_type: str,
        preferred_communication_methods: list[str],
        captions_enabled: bool,
        high_contrast: bool,
    ) -> User:
        roles = self.ensure_default_roles()
        user = User(email=email.lower(), password_hash=password_hash)
        self.db.add(user)
        self.db.flush()

        profile = Profile(
            user_id=user.id,
            full_name=full_name,
            user_type=user_type,
            preferred_communication_methods=preferred_communication_methods,
        )
        accessibility = AccessibilitySetting(
            user_id=user.id,
            captions_enabled=captions_enabled,
            high_contrast=high_contrast,
        )
        user_role = UserRole(user_id=user.id, role_id=roles["User"].id)

        self.db.add_all([profile, accessibility, user_role])
        self.db.commit()
        return self.get_user_by_id(user.id)  # type: ignore[return-value]

    def create_session(
        self, *, user_id: str, refresh_token_hash: str, expires_at: datetime
    ) -> UserSession:
        session = UserSession(
            user_id=user_id,
            refresh_token_hash=refresh_token_hash,
            expires_at=expires_at,
        )
        self.db.add(session)
        self.db.commit()
        return session

    def revoke_session_by_hash(self, refresh_token_hash: str) -> None:
        stmt = select(UserSession).where(
            UserSession.refresh_token_hash == refresh_token_hash
        )
        session = self.db.scalars(stmt).first()
        if session and not session.revoked:
            session.revoked = True
            self.db.commit()

    def create_password_reset_token(
        self, *, user_id: str, token_hash: str, expires_at: datetime
    ) -> PasswordResetToken:
        reset_token = PasswordResetToken(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.db.add(reset_token)
        self.db.commit()
        return reset_token

    def get_valid_password_reset_token(
        self, token_hash: str
    ) -> PasswordResetToken | None:
        stmt = select(PasswordResetToken).where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used.is_(False),
        )
        record = self.db.scalars(stmt).first()
        if not record:
            return None
        expires_at = record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            return None
        return record

    def update_user_password(
        self, user: User, new_password_hash: str, reset_token: PasswordResetToken
    ) -> None:
        user.password_hash = new_password_hash
        reset_token.used = True
        self.db.commit()

    def update_profile_and_accessibility(
        self,
        user: User,
        *,
        full_name: str,
        user_type: str,
        avatar_url: str | None,
        preferred_language: str,
        preferred_communication_methods: list[str],
        high_contrast: bool,
        captions_enabled: bool,
        sign_avatar_speed: str,
    ) -> User:
        if user.profile is None:
            user.profile = Profile(
                user_id=user.id,
                full_name=full_name,
                user_type=user_type,
            )
        user.profile.full_name = full_name
        user.profile.user_type = user_type
        user.profile.avatar_url = avatar_url
        user.profile.preferred_language = preferred_language
        user.profile.preferred_communication_methods = preferred_communication_methods

        if user.accessibility_settings is None:
            user.accessibility_settings = AccessibilitySetting(user_id=user.id)
        user.accessibility_settings.high_contrast = high_contrast
        user.accessibility_settings.captions_enabled = captions_enabled
        user.accessibility_settings.sign_avatar_speed = sign_avatar_speed

        self.db.commit()
        return self.get_user_by_id(user.id)  # type: ignore[return-value]
