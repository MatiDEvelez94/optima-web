"""Configuración de ÓPTIMA. Copiá este archivo como config.py y cambiá estos valores según tu instalación de MySQL.
También se pueden definir como variables de entorno (OPTIMA_DB_PASSWORD, etc.)."""
import os
from pathlib import Path

BASE = Path(__file__).resolve().parent

DB_HOST     = os.environ.get('OPTIMA_DB_HOST', 'localhost')
DB_PORT     = int(os.environ.get('OPTIMA_DB_PORT', '3306'))
DB_USER     = os.environ.get('OPTIMA_DB_USER', 'optima')
DB_PASSWORD = os.environ.get('OPTIMA_DB_PASSWORD', 'PONER_TU_CLAVE_DE_MYSQL')
DB_NAME     = os.environ.get('OPTIMA_DB_NAME', 'optima')

# Carpeta de la web (el "pc" del frontend) y carpeta donde se guardan fotos y CVs subidos
WEB_DIR     = Path(os.environ.get('OPTIMA_WEB_DIR', BASE.parent / 'pc'))
UPLOADS_DIR = BASE / 'uploads'

# Clave para firmar las cookies de sesión. Cambiala por un texto largo y propio.
SECRET_KEY  = os.environ.get('OPTIMA_SECRET_KEY', 'CAMBIAR_POR_UN_TEXTO_LARGO_Y_PROPIO')

# Datos de ejemplo: si es True, cada evento nuevo recibe postulantes de ejemplo (para la demo).
# Ponelo en False cuando quieras usar el sistema "en serio".
DEMO_POSTULANTES = True
ADMIN_CORREO   = 'admin@ejemplo.com'
ADMIN_PASSWORD = 'CAMBIAR_CLAVE_ADMIN'
TEL_PRUEBA     = '1100000000'  # teléfono de los trabajadores de ejemplo (10 dígitos)