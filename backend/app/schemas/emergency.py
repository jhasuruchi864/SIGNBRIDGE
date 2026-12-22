from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field

EmergencyType = Literal[
    "Medical emergency",
    "Accident",
    "Personal safety",
    "Travel assistance",
    "Communication assistance",
    "Other emergency",
]


class ContactCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=5, max_length=32)
    email: EmailStr | None = None
    relationship_label: str = Field(..., min_length=2, max_length=64)
    preferred_channel: Literal["in-app", "email", "sms"] = "in-app"
    is_primary: bool = False
    notify_on_sos: bool = True


class ContactResponse(ContactCreateRequest):
    id: str
    created_at: datetime


class EmergencyRequestCreate(BaseModel):
    emergency_type: EmergencyType
    description: str = Field(default="", max_length=1000)
    location_shared: bool = False
    latitude: float | None = None
    longitude: float | None = None
    location_accuracy_note: str | None = None
    contact_ids: list[str] = Field(default_factory=list)


class EmergencyRequestResponse(BaseModel):
    id: str
    emergency_type: str
    description: str
    status: str
    location_shared: bool
    latitude: float | None = None
    longitude: float | None = None
    location_accuracy_note: str | None = None
    notified_contact_ids: list[str]
    acknowledgement_token: str | None = None
    delivery_notice: str | None = None
    created_at: datetime


class AcknowledgeRequest(BaseModel):
    token: str = Field(..., min_length=10)


class EmergencyProfileUpdate(BaseModel):
    preferred_communication_method: str = Field(default="Text & Indian Sign Language", max_length=64)
    preferred_language: str = Field(default="English", max_length=32)
    communication_instructions: str = Field(default="", max_length=1000)
    optional_medical_notes: str = Field(default="", max_length=1000)
