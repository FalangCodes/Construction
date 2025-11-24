from ninja import Schema
from typing import Optional

class SiteManagerCreateSchema(Schema):
    username: str
    password: str
    manager_email: str
    manager_name: str
    manager_surname: str
    manager_id: str
    project_name: Optional[str] = None

class SiteManagerSchema(Schema):
    id: int
    manager_name: str
    manager_surname: str
    manager_email: str
    manager_id: str
    project: Optional[str] # Project can be optional

    @staticmethod
    def resolve_id(obj):
        # The SiteManager's 'id' is the primary key of its related User object
        return obj.user.pk

    @staticmethod
    def resolve_manager_name(obj):
        # Your model uses manager_name directly, not from the user object
        return obj.manager_name

    @staticmethod
    def resolve_manager_surname(obj):
        # Your model uses manager_surname directly
        return obj.manager_surname
    
    @staticmethod
    def resolve_manager_email(obj):
        # Your model uses manager_email directly
        return obj.manager_email

    @staticmethod
    def resolve_manager_id(obj):
        return obj.manager_id

    @staticmethod
    def resolve_project(obj):
        return obj.project.project_name if obj.project else None

class MessageSchema(Schema):
    message: str