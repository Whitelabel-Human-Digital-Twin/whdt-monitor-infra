# whdt-monitor-infra

Docker Compose deployment for the full whdt-monitor stack: MongoDB, persistence-service, hdt-creation-service, and whdt-monitor-frontend.

---

### Prerequisites

- **Docker Engine ≥ 24** (or Docker Desktop) installed and running
- **4 GB free disk** for images and the MongoDB data volume
- Ports **3000**, **8080**, and **8081** free on the host

---

### Client Setup

For end users who want to run the stack using pre-built images from GHCR.

1. Clone or download this repository:
   ```bash
   git clone https://github.com/Whitelabel-Human-Digital-Twin/whdt-monitor-infra.git
   cd whdt-monitor-infra
   ```

2. Copy the example env file and set your MongoDB credentials:
   ```bash
   cp .env.example .env
   # Edit .env — change MONGO_ROOT_USER and MONGO_ROOT_PASSWORD
   ```

3. Start the stack:
   ```bash
   docker compose up -d
   ```
   Wait ~30 seconds for healthchecks to pass, then open [http://localhost:3000](http://localhost:3000).

---

### Maintainer Dev Setup

For developers who want to build images from source using sibling repositories.

**Directory layout required:**
```
parent-directory/
├── whdt-monitor-infra/      # this repo
├── persistence-service/
├── hdt-creation-service/
└── whdt-monitor-frontend/
```

1. In `.env`, fill in the GitHub Packages credentials needed to pull private dependencies at build time:
   ```bash
   GPR_USER=your-github-username
   GPR_TOKEN=ghp_your_token_with_read_packages_scope
   ```
   Generate a token at [https://github.com/settings/tokens](https://github.com/settings/tokens) with the `read:packages` scope.

2. Build and start the stack from source:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
   ```

3. After a code change, rebuild the affected service:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
   ```

---

### Troubleshooting

**Port already in use**
One of 3000, 8080, or 8081 is occupied. Find and stop the conflicting process, or temporarily remap ports in a local override file.

**GHCR image pull fails**
The application images (`ghcr.io/whitelabel-human-digital-twin/*`) are public. If a pull still fails, ensure Docker is logged in or check that the image tag exists in GHCR.

**MongoDB init script didn't run**
The init script in `mongo-init/` only runs when the data volume is empty (first start). If you need to re-run it, remove the volume first:
```bash
docker compose down -v
docker compose up -d
```

**Inspecting logs**
```bash
docker compose logs -f <service>
# e.g.: docker compose logs -f persistence-service
```

**Docker Desktop not running**
Make sure Docker Desktop is started before running any `docker compose` commands.
