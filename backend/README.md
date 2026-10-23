# Nectara_app

Aplicación web para la gestión de apiarios: colmenas, reinas, revisiones, alimentaciones y tratamientos.

Proyecto desarrollado con Laravel 12.

## Requisitos

- PHP 8.2 o superior, con las extensiones `zip`, `intl`, `pdo_mysql`, `mbstring`, `openssl` y `fileinfo`
- Composer 2
- Node.js y npm
- MySQL o MariaDB (por ejemplo, el de XAMPP)

## Instalación

1. Clonar el repositorio e instalar las dependencias:

   ```bash
   git clone <url-del-repositorio> Nectara_app
   cd Nectara_app/backend
   composer install
   npm install
   ```

2. Crear el archivo de entorno y generar la clave de la aplicación:

   ```bash
   cp .env.example .env
   php artisan key:generate
   ```

3. Crear la base de datos `nectara_app` (por ejemplo, desde phpMyAdmin) y revisar los datos de conexión `DB_*` en `.env`.

4. Ejecutar las migraciones:

   ```bash
   php artisan migrate
   ```

   > Las tablas propias de la aplicación (`apiarios`, `colmenas`, `reinas`, `revisiones`, `alimentaciones`, `tratamientos`, `consultas_ia`) todavía no tienen migraciones. Mientras tanto, hay que importarlas desde un volcado SQL de la base de datos.

## Desarrollo

Arranca el servidor de Laravel, la cola de trabajos y Vite a la vez:

```bash
composer run dev
```

La aplicación queda disponible en http://127.0.0.1:8000.

Los logs se guardan en `storage/logs/laravel.log`. En Windows no está disponible `php artisan pail`, porque necesita la extensión `pcntl`. Para seguir los logs en directo desde PowerShell:

```powershell
Get-Content storage\logs\laravel.log -Wait -Tail 20
```

## Tests

```bash
composer run test
```
