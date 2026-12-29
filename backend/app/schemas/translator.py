from datetime import datetime
from pydantic import BaseModel, Field


class TranslateTextRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    source_language: str = Field(default="en", min_length=2, max_length=16)
    target_language: str = Field(default="hi", min_length=2, max_length=16)
    save_to_history: bool = False


class TranslateTextResponse(BaseModel):
    source_language: str
    target_language: str
    source_text: str
    translated_text: str
    provider: str


class FavoriteCreateRequest(BaseModel):
    source_language: str
    target_language: str
    source_text: str = Field(..., min_length=1, max_length=5000)
    translated_text: str = Field(..., min_length=1, max_length=5000)


class PhraseCreateRequest(BaseModel):
    category: str = Field(default="Daily communication", max_length=48)
    phrase_text: str = Field(..., min_length=1, max_length=1000)
    language_code: str = Field(default="en", max_length=16)


class TranslationPreferencesSchema(BaseModel):
    default_source_language: str = "en"
    default_target_language: str = "hi"
    save_history_by_default: bool = False


class HistoryItemResponse(BaseModel):
    id: str
    source_language: str
    target_language: str
    source_text: str
    translated_text: str
    provider: str
    created_at: datetime
