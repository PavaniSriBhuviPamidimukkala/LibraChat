from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.resource import Resource, ResourceChunk
from app.schemas.resource import ResourceCreate


class ResourceNotFoundError(Exception):
    pass


class ResourceContentUpdateRequiresReindexError(Exception):
    pass


def _resource_values(payload: ResourceCreate) -> dict[str, object]:
    values = payload.model_dump()
    if payload.file_url is not None:
        values["file_url"] = str(payload.file_url)
    return values


def list_resources(db: Session, *, limit: int, offset: int) -> list[Resource]:
    statement = (
        select(Resource)
        .order_by(Resource.title, Resource.id)
        .limit(limit)
        .offset(offset)
    )
    return list(db.scalars(statement))


def create_resource(
    db: Session,
    payload: ResourceCreate,
    *,
    uploaded_by: UUID | None = None,
) -> Resource:
    resource = Resource(**_resource_values(payload), uploaded_by=uploaded_by)
    db.add(resource)
    db.commit()
    db.refresh(resource)
    return resource


def update_resource(
    db: Session, resource_id: UUID, payload: ResourceCreate
) -> Resource:
    resource = db.get(Resource, resource_id)
    if resource is None:
        raise ResourceNotFoundError

    values = _resource_values(payload)
    chunks = list(
        db.scalars(
            select(ResourceChunk).where(ResourceChunk.resource_id == resource_id)
        )
    )
    if chunks and values["content"] != resource.content:
        raise ResourceContentUpdateRequiresReindexError

    for field, value in values.items():
        setattr(resource, field, value)

    metadata_updates = {
        "title": payload.title,
        "type": payload.type,
        "department": payload.department,
        "semester": payload.semester,
    }
    for chunk in chunks:
        metadata = dict(chunk.chunk_metadata or {})
        metadata.update(metadata_updates)
        chunk.chunk_metadata = metadata

    db.commit()
    db.refresh(resource)
    return resource


def delete_resource(db: Session, resource_id: UUID) -> None:
    resource = db.get(Resource, resource_id)
    if resource is None:
        raise ResourceNotFoundError
    db.delete(resource)
    db.commit()
