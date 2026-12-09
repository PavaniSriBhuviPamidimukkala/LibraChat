from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.authentication.dependencies import get_current_user
from app.database.database import get_db
from app.models.chat_history import ChatHistory
from app.models.user import User
from app.rag.retrieval import retrieve_context
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.gemini_service import (
    GeminiConfigurationError,
    GeminiServiceError,
    generate_answer,
)

router = APIRouter(prefix="/chatbot", tags=["chatbot"])


@router.post("/query", response_model=ChatResponse)
async def query_chatbot(
    payload: ChatRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> ChatResponse:
    try:
        retrieved_chunks = await retrieve_context(payload.question)
        answer = await generate_answer(
            payload.question,
            context=[chunk.text for chunk in retrieved_chunks],
        )
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini is not configured.",
        ) from exc
    except GeminiServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Gemini could not process the question.",
        ) from exc

    history = ChatHistory(
        user_id=current_user.id,
        question=payload.question,
        answer=answer,
    )
    db.add(history)
    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The response could not be saved to chat history.",
        ) from exc

    return ChatResponse(answer=answer)
