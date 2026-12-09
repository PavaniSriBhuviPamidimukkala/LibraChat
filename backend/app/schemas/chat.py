from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class ChatHistoryCreate(BaseModel):
    user_id: UUID
    question: str = Field(min_length=1)
    answer: str = Field(min_length=1)


class ChatHistoryRead(ChatHistoryCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
