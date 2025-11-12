# backend-app/api/routers/__init__.py
from . import projects
from . import site_managers
from . import finance
from . import diesel_requests
from . import faults
from . import maintenance
from . import users
from . import workflows
from . import vehicles
from . import invoices
# Removed: from . import creditors
from . import daily_reports
# Make sure you import the new routers if you haven't already
from . import suppliers
from . import auth
from . import contact
from . import dashboard
from . import monthly_reports
from . import profile
from . import quotes

# No other code needed here usually