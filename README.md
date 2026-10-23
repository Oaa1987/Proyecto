# Nectara

Aplicación web para la gestión de apiarios: colmenas, reinas, revisiones, alimentaciones y tratamientos.

## Estructura del repositorio

```
Nectara_app/
├── backend/    API REST con Laravel 12 y Sanctum (autenticación por token)
├── frontend/   Aplicación React + Vite + Tailwind que consume la API
└── docs/
    ├── casos-uso/   Diagramas de los casos de uso (FU-01 … FU-14)
    ├── img/         Logos e imágenes del proyecto
    └── bd/          Script SQL de la base de datos
```

El backend y el frontend son proyectos independientes: cada uno tiene sus dependencias, su `.env` y se arranca por separado.

## Puesta en marcha

### 1. Backend (API)

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

La API queda en http://127.0.0.1:8000/api. Más detalles en [backend/README.md](backend/README.md).

### 2. Frontend

En otra terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

La aplicación queda en http://localhost:5173. La variable `VITE_API_URL` del `.env` indica la dirección de la API.
