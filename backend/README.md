# WMS Nampapa Backend

Backend API for Warehouse Management System (WMS) built with Express + TypeScript + Drizzle ORM + MySQL.

## 1) Overview

This backend provides:

- Authentication (JWT access token + refresh token)
- Master data management (materials, units, categories, warehouses, locations, suppliers, customers)
- Procurement workflow (Purchase Order, Goods Receipt / GRN)
- Issuance workflow (Material Requisition, Goods Issue)
- Inventory stock query
- Settings and user/role management

Base API prefix:

- `/api`

Example health check endpoint:

- `GET /api/auth/me` (requires Bearer token)

## 2) Tech Stack

- Node.js + Express
- TypeScript
- Drizzle ORM + mysql2
- Zod (request validation)
- JWT + bcryptjs
- Vitest (tests)

## 3) Project Structure

```text
src/
  index.ts                # App entry point, middleware, route mounting
  config/env.ts           # Environment variables
  controllers/            # Business controllers by module
  db/
    index.ts              # Drizzle database connection
    schema.ts             # DB table schemas
    seed.ts               # Wrapper for foundation seed
    seed-master.ts        # Wrapper for master-data seed
    seed-master-entities.ts # Wrapper for entities seed
    seed-all.ts           # Unified runner for all seeders
    seed-users-branches-services.ts # Seed only users, branches, and service units
    seeders/
      seed-foundation.ts  # Foundation tables seed (db + admin + main warehouse)
      seed-master-data.ts # Master data seed (units/categories/materials)
      seed-entities.ts    # Entities seed (warehouses/locations/suppliers/customers)
  middleware/
    auth.ts               # JWT middleware
    validate.ts           # Zod validation middleware
    rbac.ts               # Role-based authorization middleware
  routes/                 # Route modules
  schemas/                # Zod schemas by module
  services/               # Domain services
  utils/
    response.ts           # Standard API response helpers
    pagination.ts         # Pagination helper
```

## 4) Environment Variables

Create a `.env` file in backend root.

```env
PORT=4000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=wms_db

JWT_SECRET=change-this-secret
JWT_EXPIRES_IN=24h
JWT_REFRESH_EXPIRES_IN=7d
```

Notes:

- `PORT` defaults to `4000`
- In development mode, backend proxies non-API traffic to Nuxt frontend at `http://localhost:3000`

## 5) Authentication

Auth header format for protected routes:

```http
Authorization: Bearer <access_token>
```

Auth endpoints:

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/refresh`
- `GET /api/auth/me`

Login supports identity by:

- email
- username
- phone number

## 6) API Modules

### 6.1 Master Data

- Materials: `/api/materials`
- Categories: `/api/categories`
- Units: `/api/units`
- Warehouses: `/api/warehouses`
- Locations: `/api/locations`
- Suppliers: `/api/suppliers`
- Customers: `/api/customers`
- Jobs: `/api/jobs`
- Accounts (read): `/api/accounts`

### 6.2 Procurement

Base prefix: `/api/procurement`

- Purchase Orders: `/purchase-orders`
- Goods Receipts (GRN): `/receipts`

### 6.3 Issuance

Base prefix: `/api/issuance`

- Material Requisitions: `/requisitions`
- Goods Issues: `/issues`

### 6.4 Inventory

Base prefix: `/api/inventory`

- Stock list: `GET /stock`

### 6.5 Settings

- Company: `/api/company`
- Generic key-value settings: `/api/settings`
- Users CRUD: `/api/users`
- Roles CRUD: `/api/roles`

## 7) Standard Response Format

General success:

```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

General error:

```json
{
  "success": false,
  "message": "Something went wrong",
  "errors": {}
}
```

Paginated response:

```json
{
  "success": true,
  "data": [],
  "meta": {
    "total": 100,
    "page": 1,
    "perPage": 15,
    "lastPage": 7
  }
}
```

Pagination query params:

- `page` (default: 1)
- `per_page` (default: 15, max: 100)
- `sort_by` (default: id)
- `sort_direction` (`asc` or `desc`, default: asc)

## 8) Installation

```bash
cd backend
npm install
```

## 9) Run Commands (All Scripts)

All available npm scripts from `package.json`:

### Development

```bash
npm run dev
```

- Runs backend with nodemon + ts-node
- Runs frontend dev server in parallel (`../frontend`)
- Single gateway behavior via backend on port 4000

### Build

```bash
npm run build:backend
npm run build:frontend
npm run build
```

### Production Start

```bash
npm run start
```

- Requires backend to be compiled first (`npm run build:backend`)

### Database / Drizzle

```bash
npm run db:generate
npm run db:push
```

### Seed Commands

Before running seed commands, make sure database tables already exist:

```bash
npm run db:push
```

```bash
npm run db:seed
npm run seed:all
npm run seed:users-branches-services
```

- `npm run db:seed`: ສ້າງຂໍ້ມູນພື້ນຖານ (Seed data) ທັງໝົດ (ເໝາະສຳລັບ Production).
- `npm run seed:all`: ສ້າງຂໍ້ມູນ seed ທັງໝົດ. ຖ້າມີ `dist/seed.cjs` ຈະໃຊ້ build ລ່າສຸດກ່ອນ, ຫາກບໍ່ພົບຈຶ່ງຕົກກັບ source TypeScript.
- `npm run seed:users-branches-services`: ສ້າງ/ອັບເດດສະເພາະ user, ສາຂາ, ແລະ ໜ່ວຍບໍລິການ. ຄຳສັ່ງນີ້ບໍ່ສ້າງຂໍ້ມູນວັດສະດຸ ແລະບໍ່ truncate table.
- Use individual commands only when you want to seed specific data groups.

ສຳລັບ server/production ແນະນຳໃຫ້ build backend ກ່ອນແລ້ວຈຶ່ງ seed:

```bash
npm run build:backend
npm run db:seed
```

ຫຼືຖ້າຕ້ອງການ run source seeder ໂດຍກົງ:

```bash
npm run build:backend
npm run seed:all
```

For a new empty database, run:

```bash
npm run db:push
npm run seed:users-branches-services
```

Default password ຂອງ user ທີ່ສ້າງດ້ວຍ seeder ສະເພາະແມ່ນ `password`. ຖ້າຕ້ອງການກຳນົດ password ເອງ:

```bash
SEED_DEFAULT_PASSWORD='your-password' npm run seed:users-branches-services
```

### Test

```bash
npm run test
```

## 10) Typical Local Setup Flow

```bash
cd backend
npm install
npm run db:push
npm run seed:all
npm run dev
```

## 11) Important Notes

- Most routes are protected by JWT middleware except login/logout/refresh.
- Request validation uses Zod via `validate` middleware.
- Current seed architecture is split into script groups, not yet fully per-table modular runner.
- Production mode serves static frontend from `public/`.

## 12) Troubleshooting

1. Cannot connect DB

- Check `.env` values (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`)
- Ensure MySQL/MariaDB service is running

2. 401 Unauthorized

- Verify Authorization header format: `Bearer <token>`
- Refresh token via `/api/auth/refresh`

3. Build error

- Run `npm install`
- Re-run `npm run build:backend`

4. Frontend not loading in dev via backend gateway

- Ensure `../frontend` exists and can run with `npm run dev`

---

## 13) Integrated Single-Bundle Build (Production)

ລະບົບນີ້ຮອງຮັບການ Build ແບບ **Single-Bundle** ເຊິ່ງຮວມທັງ Backend ແລະ Frontend ເຂົ້າເປັນຊຸດດຽວ ເພື່ອຄວາມສະດວກໃນການ Deploy.

### Build Architecture:

- **Backend:** ໃຊ້ `esbuild` ຮວມ Code ແລະ Library ທັງໝົດເຂົ້າເປັນໄຟລ໌ `.cjs` ໂຕດຽວ (`dist/index.cjs`).
- **Frontend:** ໃຊ້ `nuxt generate` ສ້າງໄຟລ໌ Static ແລ້ວຖືກກັອບປີ້ເຂົ້າໄປໄວ້ໃນ `dist/public`.
- **Integrated Serving:** Backend ຈະເປັນຕົວ Serve ໄຟລ໌ Frontend ຜ່ານ Port ດຽວກັນໃນ Mode Production.

### Build Commands:

```bash
npm run build
```

_ຄຳສັ່ງນີ້ຈະເຮັດວຽກຕາມລຳດັບ: Clean -> Build Backend -> Build Frontend -> Copy Assets._

### Deployment:

1. ກັອບປີ້ Folder `dist` ທັງໝົດຂຶ້ນ Server.
2. ພາຍໃນ Folder `dist` ຈະມີໄຟລ໌ທີ່ຈຳເປັນຄົບຖ້ວນ: `index.cjs`, `migrate.cjs`, `seed.cjs`, `public/`, `drizzle/`, `src/db/`, `package.json`, `.env`.
3. Run ລະບົບດ້ວຍຄຳສັ່ງ:
   ```bash
   npm start
   ```

## 14) AI Prompt for Reproduction (ຄຳສັ່ງສຳລັບ AI)

ຫາກເຈົ້າຕ້ອງການໃຫ້ AI ຊ່ວຍຕັ້ງຄ່າການ Build ແບບນີ້ໃນໂປຼເຈັກອື່ນ ຫຼື ຕັ້ງຄ່າໃໝ່, ເຈົ້າສາມາດໃຊ້ Prompt ນີ້ໄດ້:

> **Prompt:**
> "ຊ່ວຍຕັ້ງຄ່າການ Build ແບບ **Integrated Single-bundle** ໂດຍໃຊ້ **esbuild** ສ້າງ Backend ເປັນໄຟລ໌ `.cjs` ໂຕດຽວ (ຮວມ node_modules) ແລະ ໃຫ້ Backend ເປັນຕົວ **Serve Frontend static files** (SPA) ທີ່ຢູ່ພາຍໃນ Folder ດຽວກັນ. ພ້ອມທັງສ້າງ Script ໃນ package.json ທີ່ຊ່ວຍ Clean, Build ແລະ Copy ໄຟລ໌ທີ່ຈຳເປັນທັງໝົດ (Frontend dist, Drizzle migrations, src/db ສຳລັບ schema, .env) ເຂົ້າໄປໄວ້ໃນ Folder `dist` ເພື່ອໃຫ້ພ້ອມສຳລັບການ Deploy ແບບ Self-contained ແລະ ສາມາດໃຊ້ db:push ເທິງ server ໄດ້."

---

Maintained for WMS Nampapa modernization backend.
