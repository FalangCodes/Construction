# backend-app/api/routers/finance.py
from ninja import Router
from typing import List
from ..models import FinanceRecord
from ..schemas.finance import FinanceRecordSchema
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