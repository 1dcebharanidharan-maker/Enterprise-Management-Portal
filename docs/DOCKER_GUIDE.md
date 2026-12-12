# Enterprise Management Portal – Docker Guide

Run the entire stack (MySQL + Backend + Frontend) with a single command.

---

## Prerequisites

| Tool           | Version  | Install                          |
|----------------|----------|----------------------------------|
| Docker Desktop | 24+      | https://www.docker.com/products/docker-desktop |
| Docker Compose | v2 (included in Desktop) | — |

---

## Quick Start

### Step 1 — Create your `.env` file

```bash
cd "d:\technical training\enterprise-management"
copy .env.docker .env
```

Open `.env` and fill in these values:

```env
DB_PASSWORD=choose_a_strong_password

# Generate each secret: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_ACCESS_SECRET=<64-char-hex>
JWT_REFRESH_SECRET=<64-char-hex>
COOKIE_SECRET=<64-char-hex>
```

### Step 2 — Start the stack

```bash
docker-compose up --build -d
```

This starts three containers:
- `em_mysql`    — MySQL 8.0 on port 3306
- `em_backend`  — Express API on port 5000
- `em_frontend` — nginx serving React on port 80

### Step 3 — Seed the database (first time only)

```bash
docker-compose run --rm seeder
```

You will see `🎉 Docker seed complete!` when done.

### Step 4 — Open the application

```
http://localhost
```

| Role     | Email                      | Password       |
|----------|----------------------------|----------------|
| Admin    | admin@enterprise.com       | Admin@1234     |
| Manager  | hr.manager@enterprise.com  | Manager@1234   |
| Employee | alice@enterprise.com       | Employee@1234  |

---

## Daily Commands

```bash
# Start all containers (after first build)
docker-compose up -d

# Stop all containers
docker-compose down

# View logs (all services)
docker-compose logs -f

# View logs for one service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f db

# Rebuild after code changes
docker-compose up --build -d

# Stop and remove volumes (WARNING: deletes all database data)
docker-compose down -v
```

---

## Container Details

| Container    | Image             | Port | Description                         |
|--------------|-------------------|------|-------------------------------------|
| em_mysql     | mysql:8.0         | 3306 | MySQL database with persistent volume |
| em_backend   | node:18-alpine    | 5000 | Express REST API                    |
| em_frontend  | nginx:1.25-alpine | 80   | React app + reverse proxy for /api  |
| em_seeder    | node:18-alpine    | —    | One-shot seed runner (profile: seed)|

---

## Architecture Inside Docker

```
Browser → http://localhost (port 80)
           │
           ▼
       em_frontend (nginx)
           │
           ├── /           → serves React SPA (dist/)
           ├── /api/*      → proxy → em_backend:5000/api/
           └── /uploads/*  → proxy → em_backend:5000/uploads/
                                │
                                ▼
                          em_backend (Express)
                                │
                                ▼
                          em_mysql (MySQL 8.0)
```

The frontend and backend share the `em_network` bridge network. The React app talks to the backend through nginx — no CORS issues in production.

---

## Data Persistence

- **Database data** is stored in the `mysql_data` Docker volume — survives container restarts.
- **Uploaded profile images** are stored in the `uploads_data` volume — survives restarts.
- To back up the database: `docker exec em_mysql mysqldump -u root -p enterprise_management > backup.sql`

---

## Development vs Production

| Setting            | Local Dev (`npm run dev`)      | Docker (`docker-compose up`)    |
|--------------------|--------------------------------|---------------------------------|
| Frontend port      | 5173 (Vite HMR)                | 80 (nginx, no HMR)              |
| API URL            | http://localhost:5000/api      | Proxied via nginx /api/         |
| Hot reload         | ✅ Yes                          | ❌ No (rebuild required)         |
| NODE_ENV           | development                    | production                      |
| Cookies            | SameSite=Lax                   | SameSite=Strict                 |

For active development, use `npm run dev` in both `backend/` and `frontend/` as described in `SETUP_GUIDE.md`. Use Docker for staging or production deployment.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| `port 80 already in use` | Stop any local web server, or change `"80:80"` to `"8080:80"` in `docker-compose.yml` |
| `port 3306 already in use` | Stop your local MySQL, or change `"3306:3306"` to `"3307:3306"` |
| Backend can't connect to DB | Wait 30s for MySQL health check to pass, then run `docker-compose restart backend` |
| Seed says "already seeded" | The database already has users — no action needed |
| Blank page at localhost | Run `docker-compose logs frontend` to check nginx errors |
| API returns 500 | Run `docker-compose logs backend` to see the error |
