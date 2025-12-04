# backend-app/backend/settings.py

import os
from pathlib import Path
from datetime import timedelta
import dj_database_url

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Quick-start development settings - unsuitable for production
SECRET_KEY = os.environ.get('SECRET_KEY')
DEBUG = os.environ.get('DEBUG', 'False').lower() == 'true'
ALLOWED_HOSTS = ['.ngrok-free.app', '.vercel.app', 'bbtconstruction.vercel.app']
X_FRAME_OPTIONS = 'SAMEORIGIN'

RENDER_EXTERNAL_HOSTNAME = os.environ.get('RENDER_EXTERNAL_HOSTNAME')
if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

# You can also add your local development host if needed
if not RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append('127.0.0.1')
    ALLOWED_HOSTS.append('localhost')

# Application definition
INSTALLED_APPS = [
    'jazzmin',
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Your apps
    'api',
    # Third-party apps
    'corsheaders',
    'ninja_extra',
    'ninja_jwt',
    'django_extensions',
    'axes',
    'storages',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware', 
    'django.contrib.sessions.middleware.SessionMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'axes.middleware.AxesMiddleware',
]

ROOT_URLCONF = 'backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]



WSGI_APPLICATION = 'backend.wsgi.application'

DATABASES = {
    'default': dj_database_url.config(
        default='sqlite:///db.sqlite3', #
        conn_max_age=600
    )
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = 'static/'
STATICFILES_DIRS = [BASE_DIR / "static"] # <-- ADD THIS LINE
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_STORAGE = "whitenoise.storage.CompressedManifestStaticFilesStorage"

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# --- SECURITY & API SETTINGS ---

# CORS Settings: Allows your frontend to communicate with the backend
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://bbtconstruction.vercel.app"
]
CORS_ALLOW_CREDENTIALS = True

# Ninja JWT Settings: The final, correct configuration for cookie authentication
NINJA_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=1),

    # This tells the library to set the cookie. 
    # Please ensure ENABLED is spelled correctly.
    'AUTH_COOKIE_ACCESS_TOKEN_ENABLED': True,
    'AUTH_COOKIE_REFRESH_TOKEN_ENABLED': True,

    'AUTH_COOKIE': 'access_token',
    'AUTH_COOKIE_SECURE': True,      # Set to True in production (HTTPS)
    'AUTH_COOKIE_SAMESITE': 'Lax',
}

AUTHENTICATION_BACKENDS = [
    'axes.backends.AxesStandaloneBackend', 
    'django.contrib.auth.backends.ModelBackend',
]

AXES_FAILURE_LIMIT = 5  # The number of failed attempts before locking out
AXES_COOLOFF_TIME = 0.0833 # 5 minutes in hours
AXES_USERNAME_FORM_FIELD = "username" # The name of your username field in the login form
AXES_LOCK_OUT_BY_COMBINATION_OF_USER_AND_IP = True


#Email Server Configuration
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = 'smtp.gmail.com'
EMAIL_PORT = 587
EMAIL_USE_TLS = True
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD')

TIME_ZONE = 'Africa/Johannesburg'
USE_TZ = True

# Add this block at the end of the file
JAZZMIN_SETTINGS = {
    # --- The settings you already have ---
    "site_title": "BBT Admin",
    "site_header": "BBT Admin",
    "site_brand": "BBT Admin",
    "site_logo": "assets/bbt_logo.jpg", # Assumes you added a logo
    "login_logo": "assets/bbt_logo.jpg", # Assumes you added a logo
    "site_favicon": "assets/bbt_logo.jpg",
    "welcome_sign": "Welcome to the BBT Admin Control Panel",
    "copyright": "BBT Admin Inc.",
    "search_model": "auth.User",
    "topmenu_links": [
        {"name": "Home", "url": "admin:index", "permissions": ["auth.view_user"]},
        {"name": "Frontend App", "url": "https://bbtconstruction.vercel.app/", "new_window": True},
    ],

    # --- New UI Customization Settings ---
    "show_sidebar": True,
    "navigation_expanded": True,
    "hide_apps": [],
    "hide_models": [],

    "order_with_respect_to": ["auth", "api"], # Groups your apps

    # Custom icons for side menu apps/models See https://fontawesome.com/icons?d=gallery&m=free
    "icons": {
        "auth": "fas fa-users-cog",
        "auth.user": "fas fa-user",
        "auth.Group": "fas fa-users",
        "api.Project": "fas fa-project-diagram",
        "api.SiteManager": "fas fa-user-shield",
        "api.Quote": "fas fa-file-invoice-dollar",
        "api.DailyReport": "fas fa-calendar-day",
    },

    "related_modal_active": True,
}

JAZZMIN_UI_TWEAKS = {
    "theme": "flatly",
    "app_navigation_labels": {
        'auth': 'User Accounts',
        'api': 'Project Management',
    },
}

# --- AWS S3 SETTINGS ---
AWS_ACCESS_KEY_ID = os.environ.get('AWS_ACCESS_KEY_ID')
AWS_SECRET_ACCESS_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY')
AWS_STORAGE_BUCKET_NAME = os.environ.get('AWS_STORAGE_BUCKET_NAME')
AWS_S3_REGION_NAME = 'eu-north-1'  # Hardcoded for safety to ensure it picks it up

# CRITICAL: Force the correct regional endpoint
AWS_S3_ENDPOINT_URL = f'https://s3.{AWS_S3_REGION_NAME}.amazonaws.com'

AWS_QUERYSTRING_AUTH = True
AWS_S3_FILE_OVERWRITE = False
AWS_DEFAULT_ACL = None
AWS_S3_SIGNATURE_VERSION = 's3v4'

# Use the regional endpoint for the link generation too
MEDIA_URL = f'{AWS_S3_ENDPOINT_URL}/{AWS_STORAGE_BUCKET_NAME}/'

# Configure Storages (Django 4.2+)
STORAGES = {
    "default": {
        "BACKEND": "storages.backends.s3boto3.S3Boto3Storage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}