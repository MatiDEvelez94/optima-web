# ÓPTIMA — servidor y base de datos

Carpetas:
- `sql/`       scripts de MySQL (01 esquema, 02 datos, 03 consultas)
- `servidor/`  servidor Python (Flask) + API
- `pc/`        la web (HTML/CSS/JS). Se conecta al servidor mediante la API (`pc/js/db.js`).

## Puesta en marcha (Windows)
1. Tener MySQL andando y haber corrido `sql/01_esquema.sql` y `sql/02_datos.sql` en Workbench.
2. Abrir CMD en la carpeta `servidor` y escribir:
       pip install -r requirements.txt
3. Copiar `servidor/config.example.py` como `servidor/config.py` y poner tu contraseña de MySQL en `DB_PASSWORD` (en XAMPP suele ir vacía). Ahí también se definen `ADMIN_CORREO` y `ADMIN_PASSWORD`.
4. Crear el admin y los datos de ejemplo (una sola vez):
       python crear_datos.py
5. Levantar el servidor:
       python app.py
   y abrir http://localhost:5000

Cuentas: el administrador usa el correo y la contraseña que pusiste en `ADMIN_CORREO` y `ADMIN_PASSWORD` de `config.py`. Los de ejemplo: salon1@ejemplo.com ... / clave ejemplo123.
Para desactivar los postulantes de ejemplo: `DEMO_POSTULANTES = False` en config.py.

## Qué hace el servidor
- Guarda las contraseñas con hash (nunca en texto plano) y usa cookie de sesión.
- Fotos y CV se guardan como archivos en `servidor/uploads/` y en la base queda solo la ruta.
- Las reglas (un evento activo por salón, cupos, superposición, calificaciones) las valida el servidor y también la base (triggers).