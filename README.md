# Nectara

Aplicación web para la gestión de apiarios: colmenas, reinas, revisiones, alimentaciones y tratamientos, con MaIA, un asistente de IA que responde con los datos del propio apicultor.

**Aplicación publicada:** https://nectara.es (también responde en https://nectara.laravel.cloud)

## Estructura del repositorio

```
Nectara_app/
├── backend/    API REST con Laravel 12 y Sanctum (autenticación por token)
├── frontend/   Aplicación React + Vite + Tailwind que consume la API
└── docs/       Manuales, imágenes, prototipo y script SQL de la base de datos
```

## Documentación

- [Manual de usuario](docs/manual-usuario.md): cómo se usa Nectara, pantalla a pantalla.
- [Manual de instalación](docs/manual-instalacion.md): requisitos, instalación en local, variables de entorno, tests y despliegue en Laravel Cloud.
- [Referencia de la API](docs/api.md): rutas, permisos, límites de peticiones y códigos de respuesta.

## Arranque rápido

Con la instalación ya hecha (ver el manual), en dos terminales:

```powershell
cd backend; php artisan serve
```

```powershell
cd frontend; npm run dev
```

Y abrir http://localhost:5173 con la cuenta de demostración `demo@nectara.test` / `demo1234`.
