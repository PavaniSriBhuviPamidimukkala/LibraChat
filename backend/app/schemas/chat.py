from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChatHistoryCreate(BaseModel):
    user_id: UUID
    question: str = Field(min_length=1)
    answer: str = Field(min_length=1)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=4000)

    @field_validator("question")
    @classmethod
    def question_must_not_be_blank(cls, question: str) -> str:
        question = question.strip()
        if not question:
            raise ValueError("Question must not be blank.")
        return question


class ChatResponse(BaseModel):
    answer: str = Field(min_length=1)


class ChatHistoryRead(ChatHistoryCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
