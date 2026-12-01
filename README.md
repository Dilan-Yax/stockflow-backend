# StockFlow Backend (NestJS + JWT + SQLite)

API REST construida con **NestJS**, autenticación basada en **JWT**, validación con `class-validator` y persistencia en **SQLite** (mediante `node:sqlite`).

## Requisitos

- Node.js `>= 22.5` (probado con Node `24.15.0`)
- npm

## Configuración

1. Instala dependencias:

```bash
npm install
```

2. Crea el archivo `.env` a partir de `.env.example`:

```bash
cp .env.example .env
```

Variables disponibles en `.env.example`:

- `PORT` (por defecto `3001`)
- `FRONTEND_URL` (por defecto `http://localhost:3000`)
- `JWT_SECRET` (clave secreta para firmar tokens JWT)
- `JWT_EXPIRES_IN` (por defecto `1d`)
- `DATABASE_PATH` (por defecto `./data/app.sqlite`)

## Ejecución

```bash
# Desarrollo
npm run start:dev

# Producción
npm run build
npm run start:prod
```

## Endpoints principales (prefijo `/api`)

### Salud
- `GET /api/health` — Estado del servicio

### Autenticación (`/api/auth`)
- `POST /api/auth/register` — Registro de usuario (`name`, `email`, `password`)
- `POST /api/auth/login` — Inicio de sesión y emisión de JWT (`email`, `password`)
- `GET /api/auth/profile` — Perfil del usuario autenticado (requiere `Authorization: Bearer <token>`)

### CRUD de Productos (`/api/products`, todas las rutas protegidas con JWT)
- `GET /api/products` — Listar productos del usuario autenticado (filtros opcionales: `search`, `category`, `status`) y métricas de inventario
- `GET /api/products/:id` — Obtener un producto por ID
- `POST /api/products` — Crear producto (`sku`, `name`, `category`, `price`, `stock`, `status?`, `description?`)
- `PATCH /api/products/:id` — Actualizar producto
- `DELETE /api/products/:id` — Eliminar producto

## Pruebas y calidad

```bash
npm run lint
npm test
npm run test:e2e
```
