from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class ResourceCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    type: str = Field(min_length=1, max_length=64)
    department: str | None = Field(default=None, max_length=255)
    content: str | None = None
    file_url: HttpUrl | None = None


class ResourceRead(ResourceCreate):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
