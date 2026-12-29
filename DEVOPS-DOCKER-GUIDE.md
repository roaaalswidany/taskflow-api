# TaskFlow API â€” Docker & Docker Compose

This package adds container support without replacing the existing application,
Prisma schema, migrations, tests, or GitHub Actions workflow.

## Prerequisites

- Docker Desktop installed and running on Windows.
- Docker Compose v2 (`docker compose` command).
- The existing TaskFlow API project files, including `package-lock.json`,
  `prisma7.config.ts`, `prisma/schema.prisma`, and `prisma/migrations`.

## 1. Prepare the Docker environment

Run these commands in PowerShell from the TaskFlow API project root:

```powershell
Copy-Item .env.docker.example .env.docker
```

Open `.env.docker` and replace `JWT_SECRET` with a unique random value
containing at least 64 characters. Do not commit `.env.docker`.

The Compose PostgreSQL service uses a dedicated local Docker volume and does
not expose its database port on the host. This avoids colliding with a local
PostgreSQL installation.

## 2. Validate the Compose configuration

```powershell
docker compose --env-file .env.docker config
```

If this command reports an error, do not start the containers yet.

## 3. Build and start the full stack

```powershell
docker compose --env-file .env.docker up --build -d
```

Compose starts PostgreSQL, waits for its health check, runs Prisma migrations,
and then starts the API.

## 4. Verify the services

```powershell
docker compose --env-file .env.docker ps
docker compose --env-file .env.docker logs --tail 100 migrate
docker compose --env-file .env.docker logs --tail 100 api
Invoke-RestMethod http://localhost:3000/health
```

Expected API health response includes:

- `status`: `OK`
- `database`: `connected`

The API container also has a Docker health check against `/health`.

## 5. Useful commands

Follow API logs:

```powershell
docker compose --env-file .env.docker logs -f api
```

Stop the stack but preserve PostgreSQL data:

```powershell
docker compose --env-file .env.docker down
```

Start it again:

```powershell
docker compose --env-file .env.docker up -d
```

Rebuild after code or dependency changes:

```powershell
docker compose --env-file .env.docker up --build -d
```

## 6. Database reset â€” destructive

Only if you intentionally want to delete the Docker PostgreSQL data:

```powershell
docker compose --env-file .env.docker down -v
```

This permanently removes the named `taskflow_postgres_data_v18` volume and all
database data stored in it. Do not run it if you need to preserve data.

## 7. Troubleshooting

### Port 3000 is already in use

Stop the local Node server using that port, or change the host side of the
mapping in `compose.yaml` from `3000:3000` to `3001:3000`, then use
`http://localhost:3001/health`.

### Migration service fails

Inspect its output:

```powershell
docker compose --env-file .env.docker logs migrate
```

Check that `.env.docker` contains the Docker database URL with hostname `db`,
not `localhost`, and that the PostgreSQL service is healthy.

### API container exits

Inspect:

```powershell
docker compose --env-file .env.docker logs api
docker compose --env-file .env.docker ps
```

The API starts only after the migration service completes successfully.

## 8. Commit after local verification

Once the Docker stack starts and `/health` returns `OK`:

```powershell
git status --short
git add Dockerfile compose.yaml .dockerignore .env.docker.example DEVOPS-DOCKER-GUIDE.md
git diff --cached --check
git commit -m "build: add production Docker and Compose setup"
git push
```

Do not add `.env.docker` to Git.

## Architecture notes

- The `build` image installs development dependencies, generates the Prisma
  client, runs the TypeScript check, and compiles the API.
- The `runtime` image contains production dependencies and compiled output only.
- A one-shot `migrate` service uses the build stage so the Prisma CLI is
  available for `prisma migrate deploy`.
- The API starts only after migrations complete successfully.
- PostgreSQL data persists in a named Docker volume.
- The `/health` endpoint is used as the container health check.

## Deployment boundary

This package makes the application reproducibly runnable with Docker Compose.
A public cloud deployment and automatic CD require a hosting provider, database
provisioning, and provider-specific secrets. Those should be configured after
the local Docker stack passes verification; never commit production secrets.
