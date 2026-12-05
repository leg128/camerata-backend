# 🎻 Camerata Stradivari — Sistema de Ticketera

Sistema integral de gestión de entradas para la fundación **Camerata Stradivari** (entidad sin fines de lucro / fundación cultural).

## Stack

- **Backend**: Node.js + Express + TypeScript + Prisma + MySQL (XAMPP local)
- **Dashboard Web**: React + Vite + Tailwind + JWT (RBAC)
- **Mobile Vendedor** (Expo / Expo Go): React Native + Expo Router + TypeScript
- **Mobile Puerta** (Expo / Expo Go): React Native + Expo Router + TypeScript + `expo-camera`

## Módulos

```
backend/         API REST (Express + TS)
dashboard/       Admin web (React + Vite + Tailwind)
mobile-vendor/   App Vendedor (Expo)
mobile-door/     App Puerta (Expo)
ARCHITECTURE.md  Arquitectura, modelo de datos y contratos de API
```

## Modelo de datos

- `User` (ADMIN / VENDEDOR / PUERTA)
- `Event` (nombre, fecha, precio, imagen, capacidad, status)
- `Sale` (venta: evento, vendedor, comprador, metadata, comprobante)
- `Ticket` (QR firmado HMAC-SHA256, estado VALIDO / USADO / ANULADO)
- `RefreshToken`
- `AuditLog`

## API principal

Base: `/api/v1`

| Método | Ruta | Uso |
|---|---|---|
| POST | `/auth/login` | Login con `appType` (dashboard / vendor / door) |
| POST | `/auth/refresh` | Renovar access token |
| POST | `/auth/logout` | Cerrar sesión |
| GET | `/users` | Admin: listar usuarios |
| POST | `/users` | Admin: crear usuario |
| PATCH | `/users/:id` | Admin: actualizar usuario |
| POST | `/users/:id/reset-password` | Admin: rotar password |
| GET | `/events` | Listar eventos (vendedores solo ven ACTIVOS) |
| POST | `/events` | Admin: crear evento |
| PATCH | `/events/:id` | Admin: editar evento |
| DELETE | `/events/:id` | Admin: cancelar evento |
| POST | `/sales` | Vendedor/Admin: registrar venta (multipart con comprobante opcional) |
| GET | `/sales` | Vendedor (solo propias) / Admin (todas) |
| GET | `/sales/:id` | Detalle venta |
| GET | `/sales/:id/pdf` | Generar/descargar PDF con QR |
| POST | `/sales/tickets/:id/revoke` | Admin: anular ticket |
| POST | `/gate/scan` | Puerta/Admin: validar y consumir ticket (atomic) |
| GET | `/dashboard/metrics` | Admin: métricas |
| GET | `/files/*` | Archivos (uploads, comprobantes) |

## Flujo de negocio

1. Admin crea/edita/cancela eventos.
2. Vendedor registra venta (comprador, cantidad, comprobante opcional).
3. Backend genera tickets con QR firmado (`code.signature` = HMAC-SHA256) y genera PDF.
4. Vendedor descarga/comparte PDF.
5. Puerta escanea QR → backend verifica firma + estado → transacción atómica `VALIDO -> USADO`.
6. Respuestas: `ACCESO_PERMITIDO`, `YA_UTILIZADO`, `QR_INVALIDO`, `EVENTO_NO_ACTIVO`.

## Levantar en local

### 1. Backend

```bash
cd backend
cp .env.example .env
npx prisma migrate dev --name init
npx prisma generate
npx ts-node-dev --respawn --transpile-only src/index.ts
npx ts-node prisma/seed.ts
```

- Health: `http://localhost:4000/health`
- Login admin: `admin@cameratastradivari.org` / `Admin1234!`

### 2. Dashboard

```bash
cd dashboard
npm install
npm run dev   # http://localhost:5173
```

### 3. Mobile Vendedor

```bash
cd mobile-vendor
npx expo start
# Escanea el QR del proyecto con Expo Go
```

Variables de entorno:

```
EXPO_PUBLIC_API_URL=http://192.168.0.10:4000/api/v1
```

### 4. Mobile Puerta

```bash
cd mobile-door
npx expo start
# Escanea el QR del proyecto con Expo Go
```

Variables de entorno:

```
EXPO_PUBLIC_API_URL=http://192.168.0.10:4000/api/v1
```

> En dispositivos físicos, la API debe estar en la LAN (`http://<IP_DE_TU_PC>:4000`).

## Seguridad

- JWT Access + Refresh con rotación.
- RBAC por `appType` en login (dashboard / vendor / door).
- Rate limiting en login y scan.
- Validación con `zod`.
- Firma HMAC-SHA256 en QR + integridad.
- Auditoría de acciones críticas.
- Passwords con hashing.

## Producción

- PostgreSQL + Prisma Migrate.
- Storage S3/MinIO (`STORAGE_DRIVER=s3`).
- HTTPS + secrets fuertes en `.env`.
