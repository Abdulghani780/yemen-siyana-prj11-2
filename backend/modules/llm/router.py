from __future__ import annotations

from fastapi import APIRouter
from modules.llm.schemas import AssistantChatRequest, AssistantChatResponse
from modules.llm.service import AssistantService

router = APIRouter(prefix="/api/assistant", tags=["Assistant"])
_service = AssistantService()


@router.post("/chat", response_model=AssistantChatResponse)
async def chat_with_assistant(payload: AssistantChatRequest) -> AssistantChatResponse:
    return await _service.answer(payload.message)
