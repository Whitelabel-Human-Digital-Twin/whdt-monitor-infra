# whdt-monitor-infra

Docker Compose deployment for the full **whdt-monitor** stack: MongoDB, `persistence-service`, `hdt-creation-service`, and `whdt-monitor-frontend`.

This guide is the operating manual: how to start, stop, update, reset, and troubleshoot the stack. If you just want to run it, start with [Prerequisites](#prerequisites) and [First-time setup](#first-time-setup), then keep the [Quick command reference](#quick-command-reference) handy.

---

## Prerequisites

- **Docker Engine ≥ 24** (or Docker Desktop) installed and **running**.
- **~4 GB free disk** for images and the MongoDB data volume.
- Ports **3000**, **8080**, and **8081** free on the host.

All commands below are run from inside the repository folder (where the `docker-compose.yml` file lives).

---

## First-time setup

### Operator — run pre-built images (recommended)

Uses the published images from GHCR. No build tools required.

1. Get the repository and enter it:
   ```bash
   git clone https://github.com/Whitelabel-Human-Digital-Twin/whdt-monitor-infra.git
   cd whdt-monitor-infra
   ```
2. Create your environment file and set the database credentials:
   ```bash
   cp .env.example .env
   # Edit .env — set MONGO_ROOT_USER and MONGO_ROOT_PASSWORD
   ```
3. Start the stack:
   ```bash
   docker compose up -d
   ```
   Wait ~30 seconds for the health checks to pass, then open **http://localhost:3000**.

### Maintainer — build from source

For developers building images from sibling repositories. Required directory layout:

```
parent-directory/
├── whdt-monitor-infra/      # this repo
├── persistence-service/
├── hdt-creation-service/
└── whdt-monitor-frontend/
```

1. In `.env`, add the GitHub Packages credentials used to pull private dependencies **at build time**:
   ```bash
   GPR_USER=your-github-username
   GPR_TOKEN=ghp_your_token_with_read_packages_scope
   ```
   Create a token at https://github.com/settings/tokens with the `read:packages` scope.
2. Build and start everything from source:
   ```bash
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d
   ```

> All maintainer commands use the `-f docker-compose.yml -f docker-compose.dev.yml` pair and run under a separate project name (`whdt-monitor-dev`). The operator commands use plain `docker compose` (project `whdt-monitor`). Don't mix the two against the same data.

---

## Quick command reference

| I want to…                          | Command |
| ----------------------------------- | ------- |
| Start everything                    | `docker compose up -d` |
| Stop everything (data kept)         | `docker compose down` |
| Pause / resume without removing     | `docker compose stop` · `docker compose start` |
| Restart everything                  | `docker compose restart` |
| See what's running                  | `docker compose ps` |
| Watch the logs                      | `docker compose logs -f` |
| Update to the latest images         | `docker compose pull && docker compose up -d` |
| **Wipe all data** and start fresh ⚠️ | `docker compose down -v && docker compose up -d` |
| Build from source (maintainer)      | `docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d` |

---

## Operating the stack

### Start and stop

```bash
docker compose up -d        # start in the background (detached)
docker compose up           # start in the foreground, streaming logs (Ctrl+C to stop)

docker compose stop         # stop containers but keep them (fast pause)
docker compose start        # resume previously stopped containers

docker compose down         # stop AND remove containers + network — data is kept
docker compose restart                      # restart all services
docker compose restart persistence-service  # restart one service
```

`docker compose down` is safe: it removes the containers but **not** the data volume. Use it for a clean stop. Use `stop`/`start` when you just want to pause and resume quickly.

### Status and logs

```bash
docker compose ps                              # list services, state, and health
docker compose logs -f                         # follow logs from all services
docker compose logs -f persistence-service     # follow logs from one service
```

Service names you can pass to `logs`/`restart`: `mongodb`, `persistence-service`, `hdt-creation-service`, `whdt-monitor-frontend`.

### Update to the latest images (operator)

```bash
docker compose pull                  # download the newest images from GHCR
docker compose pull && docker compose up -d   # download, then recreate changed containers
```

`docker compose up -d` only recreates containers whose image actually changed, so the update is quick and leaves your data untouched.

### Resetting and managing data

```bash
docker compose down            # stop, keep data (the usual stop)

docker compose down -v         # ⚠️ stop AND DELETE the MongoDB volume — ALL DATA IS LOST
docker compose down -v && docker compose up -d   # full factory reset, then fresh start
```

> ⚠️ The `-v` flag deletes the `mongodb-data` volume permanently. Every HDT, model, and observation is erased. There is no undo. Only use it when you intend to start completely fresh.

**Remove only the data volume (stack must be stopped first):**
```bash
docker compose down
docker volume rm whdt-monitor_mongodb-data
```
Note the project prefix in the volume name: it's `whdt-monitor_mongodb-data` for the operator setup, and `whdt-monitor-dev_mongodb-data` for the maintainer (dev) setup. When in doubt, prefer `docker compose down -v`, which always targets the right volume automatically.

**Re-run the database initialization script.** The script in `mongo-init/` runs only when the data volume is empty (first start). To force it to run again, you must reset the volume:
```bash
docker compose down -v && docker compose up -d
```

### Build and rebuild from source (maintainer)

```bash
# Build and start everything
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d

# After a code change, rebuild just the affected service
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d hdt-creation-service
```

### Access a container or the database

```bash
# Open a shell inside a running service
docker compose exec persistence-service sh

# Open a Mongo shell against the internal database (uses the container's own credentials)
docker compose exec mongodb sh -c 'mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin'
```

The MongoDB port (27017) is intentionally **not** exposed to the host, so database access goes through `docker compose exec` rather than connecting from your machine directly.

---

## Changing where data is stored

By default, MongoDB data lives in a Docker-managed volume (`whdt-monitor_mongodb-data`). You don't need to know where that is — Docker handles it. If you'd rather keep the data in a **specific folder** on your machine (an external drive, a backed-up location, etc.), the path is configurable.

**One-time setup (technical, do this once).** In **both** `docker-compose.yml` and `docker-compose.dev.yml`, change the MongoDB volume line:

```yaml
# from
- mongodb-data:/data/db
# to
- ${MONGO_DATA_DIR:-mongodb-data}:/data/db
```

**Choosing or changing the folder afterwards (the two-liner).** Once wired as above, anyone can change the location with no YAML editing:

1. In `.env`, set:  `MONGO_DATA_DIR=/absolute/path/to/your/folder`
2. Restart the stack:  `docker compose down && docker compose up -d`

Leave `MONGO_DATA_DIR` empty or unset to keep the default Docker-managed volume.

> ⚠️ Changing the folder points MongoDB at a **new, empty** location — existing data is **not** moved automatically. Set this before the first start, or copy your old data into the new folder first. Use an absolute path (e.g. `/home/you/whdt-data`); on Docker Desktop, a folder inside your home directory works best.

---

## Housekeeping (optional)

Free up disk space taken by old Docker artifacts. These affect **all** of Docker on your machine, not just this stack — use with care.

```bash
docker image prune          # remove dangling (untagged) images
docker container prune      # remove stopped containers
docker system prune         # remove all unused images, containers, and networks
```

---

## Troubleshooting

**Port already in use.** One of 3000, 8080, or 8081 is occupied. Stop the conflicting process, or remap the port in a local override file.

**GHCR image pull fails.** The application images (`ghcr.io/whitelabel-human-digital-twin/*`) are public. If a pull still fails, make sure Docker is running and the image tag exists in GHCR.

**MongoDB init script didn't run.** It only runs on an empty data volume (first start). To re-run it, reset the volume:
```bash
docker compose down -v && docker compose up -d
```

**Inspecting logs.**
```bash
docker compose logs -f <service>     # e.g. docker compose logs -f persistence-service
```

**Docker Desktop not running.** Start Docker Desktop before running any `docker compose` command.

**A service won't become healthy.** Check `docker compose ps` for its state and `docker compose logs -f <service>` for the cause. A failed `mongodb` health check will hold back the services that depend on it.

---

## Environment variables reference

Set in `.env` (copy from `.env.example`).

| Variable | Used by | Notes |
| -------- | ------- | ----- |
| `MONGO_ROOT_USER`     | all setups   | MongoDB root username. |
| `MONGO_ROOT_PASSWORD` | all setups   | MongoDB root password. |
| `MONGO_DB_NAME`       | all setups   | Database name. |
| `MONGO_DATA_DIR`      | optional     | Host folder for Mongo data (see [Changing where data is stored](#changing-where-data-is-stored)). Unset = Docker-managed volume. |
