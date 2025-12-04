# backend-app/api/schemas/tenders.py
from ninja import Schema
from datetime import date
from typing import Optional

class TenderCreateSchema(Schema):
    title: str
    description: str
    closing_date: date

class TenderOutSchema(Schema):
    id: int
    title: str
    description: str
    closing_date: date
    document_url: Optional[str] = None
    
    @staticmethod
    def resolve_document_url(obj):
        # Returns the path to the file (e.g., /media/tenders/contract.pdf)
        if obj.document:
            return obj.document.url
        return None