from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field


class PredictRequest(BaseModel):
    mode: Literal["alphabet", "vocabulary"] = "alphabet"
    landmarks: list[list[float]] = Field(default_factory=list)
    threshold: float = Field(default=0.7, ge=0.1, le=0.99)


class PredictResponse(BaseModel):
    status: Literal["ok", "uncertain", "model_unavailable"]
    predicted_sign: str | None = None
    confidence: float = 0.0
    model_version: str | None = None
    message: str


class CreateRecognitionSessionRequest(BaseModel):
    mode: Literal["alphabet", "vocabulary"] = "alphabet"
    recognized_text: str = Field(..., min_length=1, max_length=20000)
    duration: int = Field(default=0, ge=0, le=86400)
    model_version: str | None = None


class RecognitionSessionResponse(BaseModel):
    id: str
    mode: str
    recognized_text: str
    duration: int
    model_version: str | None = None
    created_at: datetime


class RecognitionModelsResponse(BaseModel):
    available: bool
    models: list[dict]
