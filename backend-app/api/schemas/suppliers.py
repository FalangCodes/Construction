# backend-app/api/schemas/suppliers.py
from ninja import Schema
from typing import Optional, List
from datetime import date

# Basic schema for listing/displaying suppliers
class SupplierSchema(Schema):
    id: int
    name: str
    category: str
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_name: Optional[str] = None

# Schema for creating a new supplier
class SupplierCreateSchema(Schema):
    name: str
    category: str # Ensure this matches choices in models.py (e.g., 'materials', 'subcontractor')
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_name: Optional[str] = None

# Schema for updating a supplier (optional fields)
class SupplierUpdateSchema(Schema):
    name: Optional[str] = None
    category: Optional[str] = None
    contact_person: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    bank_account_number: Optional[str] = None
    bank_name: Optional[str] = None