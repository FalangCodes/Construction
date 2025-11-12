# backend-app/api/schemas/invoices.py
from ninja import Schema
from typing import Optional, List
from datetime import date
from decimal import Decimal

# Basic schema for listing/displaying invoices
class InvoiceSchema(Schema):
    id: int
    supplier_id: int
    supplier_name: str
    project_name: Optional[str] = None
    invoice_number: str
    invoice_date: date
    due_date: date
    total_amount: Decimal
    amount_paid: Decimal
    status: str
    purchase_order_id: Optional[int] = None
    invoice_file_url: Optional[str] = None
    payment_date: Optional[date] = None

    @staticmethod
    def resolve_supplier_name(obj):
        return obj.supplier.name if obj.supplier else "N/A"
    
    @staticmethod
    def resolve_project_name(obj):
        return obj.project.project_name if obj.project else None

    @staticmethod
    def resolve_invoice_file_url(obj):
        return obj.invoice_file.url if obj.invoice_file else None

# Schema for creating a new invoice
class InvoiceCreateSchema(Schema):
    supplier_id: int
    project_name: Optional[str] = None
    invoice_number: str
    invoice_date: date
    due_date: date
    total_amount: Decimal
    purchase_order_id: Optional[int] = None

# Schema for updating an invoice's DETAILS (not payment)
class InvoiceUpdateSchema(Schema):
    supplier_id: Optional[int] = None
    project_name: Optional[str] = None
    invoice_number: Optional[str] = None
    invoice_date: Optional[date] = None
    due_date: Optional[date] = None
    total_amount: Optional[Decimal] = None
    # 'status' is only for 'disputed'
    status: Optional[str] = None 
    purchase_order_id: Optional[int] = None

# --- NEW SCHEMA FOR MAKING PAYMENTS ---
class InvoicePaymentSchema(Schema):
    new_payment_amount: Decimal
    payment_date: Optional[date] = None