from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models.auth import User
from app.repositories.auth_repository import AuthRepository
from app.schemas.auth import (
    AccessibilityResponse,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileResponse,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
)


def serialize_user(user: User) -> UserResponse:
    roles = [ur.role.name for ur in user.user_roles if ur.role is not None]
    profile = (
        ProfileResponse(
            full_name=user.profile.full_name,
            user_type=user.profile.user_type,
            avatar_url=user.profile.avatar_url,
            preferred_language=user.profile.preferred_language,
            preferred_communication_methods=user.profile.preferred_communication_methods,
        )
        if user.profile
        else None
    )
    accessibility = (
        AccessibilityResponse(
            high_contrast=user.accessibility_settings.high_contrast,
            captions_enabled=user.accessibility_settings.captions_enabled,
            sign_avatar_speed=user.accessibility_settings.sign_avatar_speed,
        )
        if user.accessibility_settings
        else None
    )
    return UserResponse(
        id=user.id,
        email=user.email,
        is_active=user.is_active,
        is_verified=user.is_verified,
        roles=roles,
        profile=profile,
        accessibility_settings=accessibility,
        created_at=user.created_at,
    )


def set_auth_cookies(
    response: Response,
    *,
    access_token: str,
    refresh_token: str,
    remember_me: bool,
) -> None:
    settings = get_settings()
    access_max_age = settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    refresh_max_age = (
        settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
        if remember_me
        else 24 * 60 * 60
    )

    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,  # type: ignore[arg-type]
        max_age=access_max_age,
        path="/",
    )
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,  # type: ignore[arg-type]
        max_age=refresh_max_age,
        path="/",
    )


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(key="access_token", path="/")
    response.delete_cookie(key="refresh_token", path="/")


class AuthService:
    """Service layer for authentication, sessions, and user profiles."""

    def __init__(self, db: Session) -> None:
        self.repo = AuthRepository(db)

    def register(self, payload: RegisterRequest, response: Response) -> UserResponse:
        existing = self.repo.get_user_by_email(payload.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        user = self.repo.create_user(
            email=payload.email,
            password_hash=hash_password(payload.password),
            full_name=payload.full_name.strip(),
            user_type=payload.user_type,
            preferred_communication_methods=list(
                payload.preferred_communication_methods
            ),
            captions_enabled=payload.captions_enabled,
            high_contrast=payload.high_contrast,
        )
        self._issue_session_cookies(user, response, remember_me=True)
        return serialize_user(user)

    def login(self, payload: LoginRequest, response: Response) -> UserResponse:
        user = self.repo.get_user_by_email(payload.email)
        if not user or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account is inactive.",
            )

        self._issue_session_cookies(user, response, remember_me=payload.remember_me)
        return serialize_user(user)

    def logout(self, refresh_token: str | None, response: Response) -> None:
        if refresh_token:
            self.repo.revoke_session_by_hash(hash_token(refresh_token))
        clear_auth_cookies(response)

    def forgot_password(self, payload: ForgotPasswordRequest) -> str | None:
        """Create a reset token if user exists; returns raw token for email/dev use."""
        user = self.repo.get_user_by_email(payload.email)
        if not user:
            return None

        settings = get_settings()
        raw_token = generate_opaque_token()
        expires_at = datetime.now(timezone.utc) + timedelta(
            minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES
        )
        self.repo.create_password_reset_token(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
        return raw_token

    def reset_password(self, payload: ResetPasswordRequest) -> None:
        record = self.repo.get_valid_password_reset_token(hash_token(payload.token))
        if not record:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired password reset token.",
            )
        user = self.repo.get_user_by_id(record.user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User account not found.",
            )
        self.repo.update_user_password(user, hash_password(payload.new_password), record)

    def update_profile(
        self, user: User, payload: ProfileUpdateRequest
    ) -> UserResponse:
        updated = self.repo.update_profile_and_accessibility(
            user,
            full_name=payload.full_name.strip(),
            user_type=payload.user_type,
            avatar_url=payload.avatar_url,
            preferred_language=payload.preferred_language,
            preferred_communication_methods=list(
                payload.preferred_communication_methods
            ),
            high_contrast=payload.high_contrast,
            captions_enabled=payload.captions_enabled,
            sign_avatar_speed=payload.sign_avatar_speed,
        )
        return serialize_user(updated)

    def _issue_session_cookies(
        self, user: User, response: Response, *, remember_me: bool
    ) -> None:
        settings = get_settings()
        roles = [ur.role.name for ur in user.user_roles if ur.role is not None]
        access_token = create_access_token(subject=user.id, roles=roles)
        refresh_token = generate_opaque_token()
        expires_at = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS if remember_me else 1
        )
        self.repo.create_session(
            user_id=user.id,
            refresh_token_hash=hash_token(refresh_token),
            expires_at=expires_at,
        )
        set_auth_cookies(
            response,
            access_token=access_token,
            refresh_token=refresh_token,
            remember_me=remember_me,
        )
