from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url
from sqlalchemy.orm import DeclarativeBase

from app.core.config import DATABASE_URL


class Base(DeclarativeBase):
    pass


def create_database_engine() -> Engine:
    if not DATABASE_URL:
        raise RuntimeError("DATABASE_URL must be configured before creating an engine.")

    url = make_url(DATABASE_URL)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+psycopg")

    return create_engine(url, pool_pre_ping=True)
