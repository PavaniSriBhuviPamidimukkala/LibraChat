from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.database.database import initialize_local_database
from app.routes.auth import router as auth_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_local_database()
    yield


app = FastAPI(title="LibraChat Backend", lifespan=lifespan)
app.include_router(auth_router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "LibraChat Backend Running"}
