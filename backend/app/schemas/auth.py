import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

UserType = Literal["Deaf", "Hard-of-Hearing", "Hearing"]
CommunicationMethod = Literal["Sign Language", "Text", "Captions", "Speech"]
RoleName = Literal["User", "Teacher", "Employer", "Moderator", "Administrator"]

PASSWORD_REGEX = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$"
)


def validate_strong_password(password: str) -> str:
    if not PASSWORD_REGEX.match(password):
        raise ValueError(
            "Password must be at least 8 characters and include uppercase, "
            "lowercase, a number, and a special character."
        )
    return password


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)
    user_type: UserType = "Deaf"
    preferred_communication_methods: list[CommunicationMethod] = Field(
        default_factory=lambda: ["Sign Language"]
    )
    captions_enabled: bool = True
    high_contrast: bool = False

    @field_validator("password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return validate_strong_password(value)

    @model_validator(mode="after")
    def check_passwords_match(self) -> "RegisterRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return validate_strong_password(value)

    @model_validator(mode="after")
    def check_passwords_match(self) -> "ResetPasswordRequest":
        if self.new_password != self.confirm_new_password:
            raise ValueError("Passwords do not match.")
        return self


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    user_type: UserType
    avatar_url: str | None = Field(default=None, max_length=500)
    preferred_language: str = Field(default="Indian Sign Language (ISL)", max_length=64)
    preferred_communication_methods: list[CommunicationMethod] = Field(
        min_length=1
    )
    high_contrast: bool = False
    captions_enabled: bool = True
    sign_avatar_speed: Literal["slow", "normal", "fast"] = "normal"


class ProfileResponse(BaseModel):
    full_name: str
    user_type: str
    avatar_url: str | None = None
    preferred_language: str
    preferred_communication_methods: list[str]


class AccessibilityResponse(BaseModel):
    high_contrast: bool
    captions_enabled: bool
    sign_avatar_speed: str


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    is_active: bool
    is_verified: bool
    roles: list[str]
    profile: ProfileResponse | None = None
    accessibility_settings: AccessibilityResponse | None = None
    created_at: datetime


class MessageResponse(BaseModel):
    message: str
