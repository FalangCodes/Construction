from datetime import datetime
from typing import Optional
from ninja import Schema
from pydantic import Field

class UserSchema(Schema):
    id: int
    username: str
    email: str

class UserProfileSchema(Schema):
    id: int
    username: str
    first_name: str
    last_name: str
    email: str

class LoginSchema(Schema):
    username: str
    password: str

class ProfileSchema(Schema):
    manager_id: str
    manager_name: str
    manager_surname: str
    contact_number: Optional[str] = None
    email: str 
    date_joined: datetime # Changed from datetime.datetime in a previous step
    role: str

class ChangePasswordSchema(Schema):
    current_password: str
    new_password: str = Field(..., min_length=8)