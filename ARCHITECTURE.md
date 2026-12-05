# Camerata Stradivari — Sistema de Ticketera

## 1. Arquitectura

Monorepo con 4 aplicaciones:

- `/backend` — API REST Node.js + Express + TypeScript + Prisma (PostgreSQL/SQLite).
- `/dashboard` — Admin web React + Vite + Tailwind + JWT.
- `/mobile-vendor` — Expo app para vendedores.
- `/mobile-door` — Expo app para control de puerta.

Comunicación: HTTPS REST + JSON. Auth: JWT access (15m) + refresh (7d) con rotación. Archivos: local `uploads/` (dev) o S3/MinIO (prod) vía `STORAGE_DRIVER`.

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ Dashboard    │     │ mobile-vendor│     │ mobile-door  │
│ (React)      │     │ (Expo)       │     │ (Expo)       │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │
       └──────────┬─────────┴──────────┬─────────┘
                  │   HTTPS / JSON     │
                  ▼                    ▼
            ┌─────────────────────────────┐
            │  Backend Express (TS)       │
            │  JWT + RBAC + zod           │
            │  Prisma ORM                 │
            └──────────┬──────────────────┘
                       │
                       ▼
            ┌─────────────────────────────┐
            │  PostgreSQL (prod) / SQLite │
            └─────────────────────────────┘
            ┌─────────────────────────────┐
            │  Storage: local/S3 (uploads)│
            └─────────────────────────────┘
```

## 2. Modelo de datos (Prisma)

### User
- id (uuid), email (unique), passwordHash, name, role (ADMIN|VENDEDOR|PUERTA), active, deviceId?, createdAt, updatedAt.

### Event
- id (uuid), name, description?, eventDate (DateTime), price (Decimal), imageUrl?, capacity?, status (ACTIVE|CANCELLED|FINISHED), createdAt, updatedAt.

### Sale
- id (uuid), eventId (FK), sellerId (FK User), buyerName, buyerDni?, buyerEmail?, buyerPhone?, sector?, row?, seat?, quantity (int), transferProofUrl?, status (CONFIRMED|CANCELLED), createdAt.

### Ticket (QR)
- id (uuid), saleId (FK), eventId (FK), code (unique, HMAC-signed opaque token), status (VALIDO|USADO|ANULADO), usedAt?, scannedByUserId?, scannedDeviceId?, createdAt.

### AuditLog
- id, userId?, action, entity, entityId, metadata (json), ip, userAgent, deviceId, createdAt.

### RefreshToken
- id, userId, tokenHash, expiresAt, revokedAt?, createdAt.

## 3. Contratos de API

Base: `/api/v1`

### Auth
- POST `/auth/login` { email, password, appType: "dashboard"|"vendor"|"door" } -> { accessToken, refreshToken, user }
- POST `/auth/refresh` { refreshToken } -> { accessToken, refreshToken }
- POST `/auth/logout` (auth) -> 204

### Users (ADMIN)
- GET `/users?role=` , POST `/users`, PATCH `/users/:id`, POST `/users/:id/reset-password`

### Events
- GET `/events` (auth, filtered by role/active), GET `/events/:id`, POST `/events` (ADMIN), PATCH `/events/:id` (ADMIN), DELETE/cancel `/events/:id` (ADMIN)

### Sales (VENDEDOR)
- POST `/sales` multipart/form-data { eventId, buyerName, buyerDni?, ..., quantity, transferProof? } -> { sale, tickets[], pdfUrl }
- GET `/sales?mine=true&eventId=` (VENDEDOR own; ADMIN all)
- GET `/sales/:id` -> sale + tickets + proof url
- GET `/sales/:id/pdf` -> PDF stream
- POST `/tickets/:id/revoke` (ADMIN) -> ticket ANULADO

### Gate
- POST `/gate/scan` { qrPayload } (PUERTA) -> { result: "ACCESO_PERMITIDO"|"YA_UTILIZADO"|"QR_INVALIDO"|"EVENTO_NO_ACTIVO"|"ANULADO", ticket?, usedAt?, scannedBy? }

### Dashboard metrics
- GET `/dashboard/metrics` (ADMIN) -> { totalRevenue, ticketsSold, ticketsUsed, ticketsPending, proofCount, byEvent[] }

### Files
- GET `/files/:path` (auth) -> stream

## 4. Seguridad QR
El QR contiene un string opaco `code` (uuid v4) firmado con HMAC-SHA256: payload = `${code}.${eventId}.${ticketId}`, signature = hmac(secret, payload). El QR encodea `${code}.${sig}` (base64url). Backend verifica firma y busca ticket por code. En scan, transacción atómica: `UPDATE ticket SET status='USADO', usedAt=now, scannedBy=... WHERE id=? AND status='VALIDO'` -> rowsAffected==1 => permitido.

## 5. Auditoría
Cada acción crítica escribe AuditLog con userId, action, entity, entityId, metadata, ip, userAgent, deviceId.

## 6. Storage
Driver local o S3. Config por env. Archivos organizados: `events/`, `proofs/`, `logos/`.

## 7. Levantar local
Ver README.md.