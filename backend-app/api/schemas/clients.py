from ninja import Schema
from typing import Optional

class ClientSchema(Schema):
    id: int
    company_name: str
    contact_person_name: str
    contact_email: str
    contact_phone: str

class ClientCreateSchema(Schema):
    company_name: str
    contact_person_name: str
    contact_email: str
    contact_phone: str
    address: Optional[str] = None