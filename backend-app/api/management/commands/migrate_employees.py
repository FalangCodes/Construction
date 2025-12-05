# backend-app/api/management/commands/migrate_employees.py
from django.core.management.base import BaseCommand
from django.db import transaction
from api.models import SiteManager, Worker, Employee

class Command(BaseCommand):
    help = 'Migrates old SiteManager and Worker records to the new Employee table'

    @transaction.atomic
    def handle(self, *args, **kwargs):
        self.stdout.write("Starting Employee Migration...")

        # 1. Migrate SITE MANAGERS -> Employees (Salaried)
        managers = SiteManager.objects.all()
        for sm in managers:
            if Employee.objects.filter(user=sm.user).exists():
                continue

            Employee.objects.create(
                first_name=sm.manager_name.split(' ')[0], 
                last_name=' '.join(sm.manager_name.split(' ')[1:]) or sm.manager_surname,
                employee_number=sm.manager_id, # Map old ID to new number
                id_number=f"TMP-{sm.manager_id}", # Temporary ID if missing
                user=sm.user, # Preserve Login
                assigned_project=sm.project,
                pay_type='salary',
                base_rate=20000.00, # Placeholder salary
                job_title='site_manager',
                is_active=True
            )
            self.stdout.write(f"Migrated Manager: {sm.manager_name}")

        # 2. Migrate WORKERS -> Employees (Hourly)
        workers = Worker.objects.all()
        for w in workers:
            emp_num = f"WKR-{w.id:04d}"
            if Employee.objects.filter(employee_number=emp_num).exists():
                continue

            Employee.objects.create(
                first_name=w.first_name,
                last_name=w.last_name,
                employee_number=emp_num,
                id_number=w.id_number or f"WID-{w.id}",
                user=None, # No login
                assigned_project=w.project,
                pay_type='hourly', # Defaulting to hourly based on your system logic
                base_rate=w.daily_rate / 9 if w.daily_rate else 0, # Convert Daily to Hourly
                job_title='laborer',
                is_active=w.is_active
            )
            self.stdout.write(f"Migrated Worker: {w.first_name}")

        self.stdout.write(self.style.SUCCESS('Successfully migrated all staff to Employee table!'))