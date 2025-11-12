# backend-app/api/routers/site_managers.py

from ninja import Router, Schema
from typing import List, Optional
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from ..models import SiteManager, Project
# 👇 Import both schemas
from ..schemas.site_managers import SiteManagerSchema, SiteManagerCreateSchema, MessageSchema

SiteManager_router = Router(tags=["Site Managers"])

# Endpoint for LISTING all site managers
@SiteManager_router.get("/", response=List[SiteManagerSchema])
def list_site_managers(request):
    return SiteManager.objects.select_related('user', 'project').all()

@SiteManager_router.post("/", response={201: MessageSchema, 400: MessageSchema})
def create_site_manager(request, payload: SiteManagerCreateSchema):
    if User.objects.filter(username=payload.username).exists():
        return 400, {"message": "A user with this username already exists."}

    user = User.objects.create_user(
        username=payload.username,
        password=payload.password,
        email=payload.manager_email,
        first_name=payload.manager_name,
        last_name=payload.manager_surname
    )

    # Logic to handle an optional project
    project = None # Default project to None
    if payload.project_id: # Only if a project_id was actually sent...
        # ...try to find that project.
        project = get_object_or_404(Project, project_id=payload.project_id)

    SiteManager.objects.create(
        user=user,
        project=project, # This will be None if no project was selected
        manager_id=payload.manager_id,
        manager_name=payload.manager_name,
        manager_surname=payload.manager_surname,
        manager_email=payload.manager_email
    )

    return 201, {"message": "Account created successfully"}

# 👇 Endpoint for DELETING a site manager account
@SiteManager_router.delete("/{user_id}", response={204: None})
def delete_site_manager(request, user_id: int):
    user = get_object_or_404(User, id=user_id)
    user.delete() # This will also delete the linked SiteManager via cascade
    return 204