# Enterprise Management Portal – CI/CD Guide

## Workflows Overview

| File | Trigger | Purpose |
|------|---------|---------|
| `ci.yml` | Push / PR to `main` or `develop` | Run tests + build check |
| `cd.yml` | Push to `main` or version tag | Build Docker images + deploy |
| `codeql.yml` | Push to `main`, PRs, weekly | Security vulnerability scan |
| `dependency-review.yml` | Pull requests to `main` | Block PRs with high-severity deps |

---

## CI Pipeline (`ci.yml`)

Runs on every push and pull request.

**Jobs:**

1. **backend-test** — Spins up a MySQL 8.0 service container, runs `schema.sql`, seeds, then runs `npm test` (Jest + Supertest).
2. **frontend-build** — Runs `npm run build` with Vite. Uploads the `dist/` folder as an artifact.
3. **docker-build** — Builds both Docker images (no push) to verify Dockerfiles are valid. Only runs on `push` events (not PRs).

All three jobs run in parallel where possible. `docker-build` waits for the first two.

---

## CD Pipeline (`cd.yml`)

Runs only on pushes to `main` or version tags (`v1.0.0`).

**Jobs:**

1. **build-and-push** — Logs into Docker Hub, builds both images, pushes with `latest` and `sha-<short>` tags.
2. **deploy** — SSHs into your production server, writes the `.env`, pulls new images, restarts containers, and health-checks the API.
3. **notify-failure** — If any job fails, automatically creates a GitHub Issue labelled `bug` and `deployment`.

---

## Required GitHub Secrets

Go to: **GitHub repo → Settings → Secrets and variables → Actions → New repository secret**

| Secret | Description |
|--------|-------------|
| `DOCKERHUB_USERNAME` | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | Docker Hub access token (not your password) — create at hub.docker.com → Account Settings → Security |
| `DEPLOY_HOST` | IP address or domain of your production server |
| `DEPLOY_USER` | SSH username (usually `ubuntu` or `root`) |
| `DEPLOY_SSH_KEY` | Your private SSH key — paste the entire PEM content including headers |
| `DEPLOY_PATH` | Directory on server, e.g. `/opt/enterprise-management` |
| `DB_PASSWORD` | Production MySQL password |
| `JWT_ACCESS_SECRET` | 64-char hex secret |
| `JWT_REFRESH_SECRET` | 64-char hex secret |
| `COOKIE_SECRET` | 64-char hex secret |
| `FRONTEND_URL` | Public URL, e.g. `https://yourdomain.com` |

---

## Branch Strategy

```
main        ← production releases only (protected)
  ↑
develop     ← integration branch (CI runs here)
  ↑
feature/*   ← individual feature branches
fix/*       ← bug fix branches
```

**Protection rules for `main` (set in GitHub → Settings → Branches):**
- Require pull request before merging
- Require status checks: `Backend Tests`, `Frontend Build`
- Require branches to be up to date before merging
- Restrict who can push to matching branches

---

## Creating a Release

```bash
# Merge develop into main via PR
# Then tag the release:
git tag v1.0.0
git push origin v1.0.0
```

The `cd.yml` workflow fires automatically, builds versioned Docker images (`enterprise-backend:1.0.0`), and deploys to production.

---

## Local Pre-commit Checks

Before pushing, run these manually:

```bash
# Backend syntax + tests
cd backend
npm test

# Frontend build
cd ../frontend
npm run build
```

Both must pass before creating a pull request.

---

## Server Setup (one-time)

On your production server:

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Create deploy directory
mkdir -p /opt/enterprise-management
cd /opt/enterprise-management

# Copy docker-compose.yml (GitHub Actions does this automatically on each deploy)
# The .env file is written by the CD pipeline — you do not need to create it manually

# First deployment: also run the seeder
docker compose run --rm seeder
```
