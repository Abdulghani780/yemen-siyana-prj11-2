from __future__ import annotations

from pydantic import BaseModel, Field


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1500)


class AssistantChatResponse(BaseModel):
    reply: str
    mode: str  # "llm" | "local_registry"
    references: list[str] = []
