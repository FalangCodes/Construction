# backend-app/api/routers/finance.py
from ninja import Router
from typing import List
from ..models import FinanceRecord, Project
from ..schemas.finance import FinanceRecordSchema, IncomePaymentSchema
from django.shortcuts import get_object_or_404
from ..security import GlobalAuth

finance_router = Router(tags=["Finance"], auth=GlobalAuth()) # Add tags and auth

@finance_router.get("/records", response=List[FinanceRecordSchema])
def list_finance_records(request):
    """
    Retrieves all finance records, with related project, workflow, and vehicle info.
    """
    # Just query the data. Ninja will handle serialization.
    records = FinanceRecord.objects.select_related(
        "project", "workflow", "vehicle"
    ).all()
    
    # Just return the queryset directly
    return records

@finance_router.post("/receive-payment", response=FinanceRecordSchema)
def receive_client_payment(request, payload: IncomePaymentSchema):
    """
    Records a payment received from a client (Income).
    """
    project = get_object_or_404(Project, project_name=payload.project_name)
    
    record = FinanceRecord.objects.create(
        project=project,
        category='income',
        amount=payload.amount,
        date=payload.date,
        notes=payload.notes or "Client Payment Received"
    )
    return record