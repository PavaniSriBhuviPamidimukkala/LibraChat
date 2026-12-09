from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.authentication.dependencies import (
    require_resource_access,
    require_resource_management,
)
from app.database.database import get_db
from app.models.user import User
from app.schemas.resource import ResourceCreate, ResourceRead
from app.services.resource_service import (
    ResourceNotFoundError,
    create_resource,
    list_resources,
    update_resource,
)

router = APIRouter(prefix="/resources", tags=["resources"])
DatabaseSession = Annotated[Session, Depends(get_db)]
ResourceViewer = Annotated[User, Depends(require_resource_access)]
ResourceAdmin = Annotated[User, Depends(require_resource_management)]


@router.get("", response_model=list[ResourceRead])
def get_resources(
    _: ResourceViewer,
    db: DatabaseSession,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> list[ResourceRead]:
    resources = list_resources(db, limit=limit, offset=offset)
    return [ResourceRead.model_validate(resource) for resource in resources]


@router.post(
    "",
    response_model=ResourceRead,
    status_code=status.HTTP_201_CREATED,
)
def add_resource(
    payload: ResourceCreate,
    _: ResourceAdmin,
    db: DatabaseSession,
) -> ResourceRead:
    resource = create_resource(db, payload)
    return ResourceRead.model_validate(resource)


@router.put("/{resource_id}", response_model=ResourceRead)
def edit_resource(
    resource_id: UUID,
    payload: ResourceCreate,
    _: ResourceAdmin,
    db: DatabaseSession,
) -> ResourceRead:
    try:
        resource = update_resource(db, resource_id, payload)
    except ResourceNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource not found.",
        ) from None
    return ResourceRead.model_validate(resource)
