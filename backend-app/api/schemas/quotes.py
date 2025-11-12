from ninja import Schema
from datetime import datetime
from typing import Optional

class QuoteCreateSchema(Schema):
    """
    Used for the public quotation form to create a new quote.
    """
    full_name: str
    email: str
    phone_number: str
    project_type: str
    project_description: str
    site_location: Optional[str] = None

class QuoteSchema(Schema):
    """
    Used to send detailed quote information to the admin dashboard.
    """
    id: int
    full_name: str
    email: str
    phone_number: str
    project_type: str
    project_description: str
    site_location: Optional[str] = None
    status: str
    submission_date: datetime

class QuoteUpdateSchema(Schema):
    """
    Used by the admin to update the status of a quote (e.g., to 'approved' or 'declined').
    """
    status: str
