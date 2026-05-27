# BugTrack Microservices

Small production-style bug tracking system scaffolded with:

- PostgreSQL, one shared engine with one database per service
- Node.js/NestJS REST services
- API Gateway with JWT validation and role-based authorization
- React frontend
- Docker containers
- Kubernetes manifests

## Services

| Component | Port | Responsibility |
| --- | ---: | --- |
| `api-gateway` | `3000` | Public REST entrypoint, JWT validation, RBAC, request proxying |
| `auth-service` | `3001` | User registration, login, token issuing |
| `project-service` | `3002` | Project CRUD |
| `ticket-service` | `3003` | Ticket CRUD |
| `comment-service` | `3004` | Ticket comments |
| `frontend` | `8080` | React UI served by Nginx |

## Architecture

```text
React Frontend
      |
      v
API Gateway -----> Auth Service -----> auth_db
      |
      +-----------> Project Service --> project_db
      |
      +-----------> Ticket Service ---> ticket_db
      |
      +-----------> Comment Service --> comment_db

PostgreSQL Engine
      |
      +-- auth_db
      +-- project_db
      +-- ticket_db
      +-- comment_db
```

The gateway validates JWTs for protected routes, enforces route-level roles, and forwards authenticated user context to internal services using `x-user-id`, `x-user-email`, and `x-user-role` headers.
All services connect to the same PostgreSQL container/pod named `postgres`, but each service uses its own logical database.

## Roles

- `admin`: full access, including project writes
- `manager`: project and ticket management
- `developer`: ticket and comment work
- `viewer`: read-only access

## Local Run

```bash
cp .env.example .env
docker compose up --build
```

Open:

- Frontend: `http://localhost:8080`
- API Gateway: `http://localhost:3000`

The frontend container proxies browser calls from `/api/*` to the API Gateway service, so it works the same way in Docker Compose and Kubernetes.
PostgreSQL is exposed locally on `localhost:5432`. The init script at `db/init-multiple-databases.sh` creates `auth_db`, `project_db`, `ticket_db`, and `comment_db` the first time the Postgres volume is initialized.

If you are migrating from the earlier four-container database layout, reset the old volumes once:

```bash
docker compose down -v
docker compose up --build
```

Seed a user:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"password123\",\"role\":\"admin\"}"
```

Login:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}"
```

Use the returned `accessToken` as `Authorization: Bearer <token>`.

## Kubernetes

The manifests are under `k8s/` and are intentionally plain YAML so they can be adapted for EKS, AKS, GKE, or local clusters.

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/postgres.yaml
kubectl apply -f k8s/services.yaml
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/frontend.yaml
```

### Minikube

On a server with Minikube installed, run:

```bash
chmod +x scripts/minikube-deploy.sh scripts/minikube-delete.sh
./scripts/minikube-deploy.sh
```

The script starts Minikube if needed, builds the local Docker images inside Minikube, applies the manifests, and waits for rollouts.

When using the Minikube Docker driver on Linux, `minikube service ... --url` keeps a tunnel open in the current terminal. Keep that terminal running while you use the URL.

Open the frontend in a separate terminal:

```bash
minikube service frontend -n bugtrack --url
```

For API testing with curl or Postman, open the API Gateway in another terminal:

```bash
minikube service api-gateway -n bugtrack --url
```

If you only need the web app, the frontend command is enough. The frontend proxies `/api/*` requests to the API Gateway inside the cluster.

To remove the local stack:

```bash
./scripts/minikube-delete.sh
```

## Postman

Import `postman/BugTrack-RBAC.postman_collection.json` into Postman. The collection registers/logs in users for each role, saves JWTs into collection variables, and tests allowed, forbidden, and invalid-token requests.

For production, replace the demo secret values, move PostgreSQL to a managed database service, add TLS ingress, pin image tags, and enable observability.
This scaffold uses TypeORM schema synchronization to stay runnable without a migration tool; replace it with migrations before using it beyond a demo environment.
