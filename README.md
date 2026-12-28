# TaskFlow

A full-stack task management application built with a RESTful API, PostgreSQL, and a Next.js frontend. The project demonstrates backend engineering, authentication, database management, automated testing, containerization, and CI.

## Tech Stack

### Backend
- Node.js 24
- TypeScript
- Express 5
- Prisma ORM 7
- PostgreSQL 18
- JWT authentication
- bcrypt password hashing
- Zod validation
- Helmet, CORS, and express-rate-limit

### Frontend
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Vitest and Testing Library

### DevOps
- Docker and Docker Compose
- Multi-stage Dockerfile
- GitHub Actions
- Automated database migrations
- Separate test database

## Features

- User registration and login.
- Password hashing with bcrypt.
- JWT-based authentication.
- Protected user and task endpoints.
- User-scoped task operations.
- Task creation, retrieval, updating, and deletion.
- Request validation and centralized error handling.
- API health check with database connectivity verification.
- Authentication rate limiting.
- Containerized PostgreSQL and API services.
- Automated backend and frontend checks in GitHub Actions.

## Project Structure

```text
TaskFlow/
├── .github/
│   └── workflows/
│       └── ci.yml
├── frontend/
│   └── src/
├── prisma/
│   └── migrations/
├── src/
│   ├── auth/
│   ├── common/
│   ├── config/
│   ├── modules/
│   │   └── tasks/
│   └── server.ts
├── Dockerfile
├── compose.yaml
├── prisma7.config.ts
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 24
- npm
- PostgreSQL 18
- Docker Desktop (for containerized setup)

### 1. Clone the repository

```bash
git clone https://github.com/roaaalswidany/taskflow-api.git
cd taskflow-api
```

### 2. Configure the backend

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/taskflow_db?schema=public
PORT=3000
JWT_SECRET=replace_with_a_secure_secret_at_least_64_characters_long
JWT_EXPIRES_IN=1d
```

Use your own PostgreSQL credentials and a strong JWT secret. Never commit `.env` files or production secrets.

### 3. Install and initialize the backend

```bash
npm ci
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

### 4. Start the API

```bash
npm run dev
```

The API runs at:

`http://localhost:3000`

Health check:

`http://localhost:3000/health`

### 5. Start the frontend

Open another terminal:

```bash
cd frontend
npm ci
npm run dev
```

The frontend runs at:

`http://localhost:3001`

## Docker Compose

Create `.env.docker` using `.env.docker.example` as a template and configure the required database password, database URL, and JWT secret.

Start the services:

```bash
docker compose --env-file .env.docker up --build -d
```

Check service status:

```bash
docker compose --env-file .env.docker ps
```

View API logs:

```bash
docker compose --env-file .env.docker logs -f api
```

Stop services without deleting database data:

```bash
docker compose --env-file .env.docker down
```

The PostgreSQL data is stored in a named Docker volume.

## API Endpoints

All endpoints are relative to `http://localhost:3000`.

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API and database health check |

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate and receive a JWT |
| GET | `/api/auth/me` | Get the authenticated user |

### Tasks

All task endpoints require a valid Bearer token.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | List the authenticated user's tasks |
| GET | `/api/tasks/:id` | Get a task |
| PATCH | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

Include the token in protected requests:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

Task access is scoped to the authenticated user.

## Testing

### Backend

The test environment must use a dedicated database named `taskflow_test`.

```bash
npm run typecheck
npm run build
npm test
```

The test setup includes a database-name guard to prevent accidental execution against the development database.

### Frontend

```bash
cd frontend
npm test
npx tsc --noEmit
npm run build
```

## Continuous Integration

GitHub Actions runs separate backend and frontend jobs.

The backend pipeline:
- Installs dependencies using `npm ci`.
- Starts PostgreSQL 18 as a service.
- Generates the Prisma Client.
- Applies database migrations.
- Runs TypeScript checks and the production build.
- Executes the automated test suite.

The frontend pipeline:
- Installs dependencies using `npm ci`.
- Runs unit tests.
- Builds the Next.js application.
- Runs TypeScript checks.

## Security

- Passwords are hashed using bcrypt.
- JWTs are signed and verified using a server-side secret.
- Protected routes validate Bearer tokens.
- Authentication requests are rate-limited.
- Helmet applies HTTP security headers.
- Request bodies are size-limited.
- Environment secrets are kept outside source control.
- Production dependency audits are part of the verification workflow.

## Author

**Roaa Alswidany**

- GitHub: [roaaalswidany](https://github.com/roaaalswidany)
- Repository: [TaskFlow API](https://github.com/roaaalswidany/taskflow-api)

## Deployment

The backend is deployed on Vercel and uses Aiven PostgreSQL.

- **Backend API:** https://taskflow-api-kohl-three.vercel.app
- **Health Check:** https://taskflow-api-kohl-three.vercel.app/health

Production environment variables:

- `DATABASE_URL`: Aiven PostgreSQL connection string.
- `JWT_SECRET`: Strong server-side secret.
- `DATABASE_SSL=true`: Enables verified TLS using the Aiven CA certificate.

The CA certificate is stored at `certs/ca.pem` and included in the Docker production image. Never expose database credentials or JWT secrets.

## Docker Environment

Docker Compose runs an isolated local PostgreSQL database and the API.

- `DATABASE_SSL=false` for the local Docker database.
- Prisma migrations run automatically before the API starts.
- PostgreSQL data persists in a named Docker volume.
- The API health check verifies database connectivity.


## Live Demo

- **Frontend Application:** https://taskflow-frontend-sable-kappa.vercel.app/
- **Backend API:** https://taskflow-api-kohl-three.vercel.app
- **API Health Check:** https://taskflow-api-kohl-three.vercel.app/health

The frontend is deployed on Vercel using Next.js. The backend is deployed separately on Vercel and connected to Aiven PostgreSQL.

