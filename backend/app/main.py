from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database.database import initialize_local_database
from app.routes.auth import router as auth_router
from app.routes.books import router as books_router
from app.routes.chatbot import router as chatbot_router
from app.routes.resources import router as resources_router
from app.services.gemini_service import close_gemini_client


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_local_database()
    try:
        yield
    finally:
        await close_gemini_client()


app = FastAPI(title="LibraChat Backend", lifespan=lifespan)
app.include_router(auth_router)
app.include_router(chatbot_router)
app.include_router(books_router)
app.include_router(resources_router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "LibraChat Backend Running"}
