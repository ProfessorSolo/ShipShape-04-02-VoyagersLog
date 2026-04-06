````md
# Voyager’s Log — Local Multi-Container Demo

Welcome to the bridge.

This demo is a local multi-container application built for **ShipShape Lesson 04**. It brings together:

- a **Vite + Tailwind client**
- an **Express API**
- a **MongoDB database**
- a **Docker Compose** stack to run the whole fleet together

The app allows public users to submit voyage entries and browse approved transmissions, while authenticated admins can review the pending queue and approve or hide entries.

---

## What This Demo Covers

This repo demonstrates how to run a small full-stack application locally using Docker Compose, with each major concern isolated into its own service.

By the end, you will have:

- a frontend running in its own environment
- an API container talking to MongoDB over Docker’s internal network
- environment variables supplied through Compose
- persistent database storage using a named volume
- a simple admin moderation workflow

---

## Stack Overview

### Services

This project runs as a multi-container stack:

1. **`db`**  
   MongoDB 8.0, with data stored in a named volume.

2. **`api`**  
   Express-based backend for:
   - public voyage submission
   - approved voyage retrieval
   - admin login/logout
   - pending queue moderation

3. **client**  
   Vite + Tailwind frontend for:
   - creating entries
   - browsing approved entries
   - admin login
   - reviewing pending entries when authenticated

---

## Environment Setup

Create a `.env` file in the **project root** before launching the stack.

```env
MONGO_URI=mongodb://db:27017/voyagers_log
PORT=3000
SESSION_SECRET=super-secret-dev-key-change-this
ADMIN_USERNAME=professorsolo
ADMIN_PASSWORD=P4ssw0rdIsNotAValidPassword
```
````

### Notes

- `db` is the Mongo service name from `compose.yaml`
- Docker Compose provides internal DNS, so the API can reach MongoDB using `db`
- these values are passed into the API container through the Compose manifest
- the seeded admin account is created from these environment variables

---

## Running the Stack

### 1. Build and start everything

```bash
docker compose up --build -d
```

This starts the full stack in detached mode.

### 2. Check container status

```bash
docker compose ps
```

You want to see the services up and healthy enough to respond.

### 3. Watch the logs

```bash
docker compose logs -f
```

Or inspect just the API logs:

```bash
docker compose logs -f api
```

Or MongoDB only:

```bash
docker compose logs -f db
```

---

## Useful Commands

### Stop the stack

```bash
docker compose down
```

This removes the containers and network, but preserves the database volume.

### Full reset, including database data

```bash
docker compose down -v
```

Use this when you want to wipe the database completely and start fresh.

### Rebuild after code changes

```bash
docker compose up --build -d
```

When you change backend code or container config, rebuild so the running image matches your source.

### Check which version of a package exists inside the API container

```bash
docker compose run --rm api npm ls connect-mongo
```

Very handy when runtime behavior gets spicy.

---

## Application Flow

### Public users can

- open the client dashboard
- create a new voyage entry
- browse approved voyage entries

### Admin users can

- log in through the dashboard
- view the pending review queue
- approve pending entries
- hide pending entries

### Authentication behavior

The API uses session-based authentication. Once logged in:

- the client shows admin-only controls
- the pending moderation queue becomes visible
- approved entries show admin-facing status labels

---

## Default Admin Account

The default admin account is seeded from the `.env` values:

```env
ADMIN_USERNAME=professorsolo
ADMIN_PASSWORD=P4ssw0rdIsNotAValidPassword
```

If you change these values and want a clean reseed, reset the database volume:

```bash
docker compose down -v
docker compose up --build -d
```

---

## Frontend Notes

The frontend is a **single dashboard UI** built with **Vite and Tailwind**.

Current UI structure includes:

- top navigation
- Create modal
- Login modal
- public approved feed
- conditional admin queue
- sticky footer
- icon-based refresh controls

Assets placed in `public/` are served from the site root.

Example:

```txt
public/favicon.ico
public/apple-touch-icon.png
public/site.webmanifest
```

Use them in `index.html` like this:

```html
<link rel="icon" type="image/x-icon" href="/favicon.ico" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
```

---

## Project Structure

```txt
.
├── .env                  # Local environment variables (you create this)
├── compose.yaml          # Multi-container manifest
├── client/               # Vite + Tailwind frontend
│   ├── public/           # Static assets like favicon.ico
│   ├── src/              # Frontend source files
│   ├── index.html
│   └── package.json
├── server/               # Express API
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── index.js
│   └── package.json
└── README.md
```

Depending on your exact repo snapshot, there may be minor differences in filenames or folders, but this is the intended architecture.

---

## Troubleshooting

### Port already allocated

If Docker reports that port `3000` is already allocated, something else on your machine is already using it.

Check running containers:

```bash
docker ps
```

Or check local processes on port 3000:

```bash
lsof -i :3000
```

You can stop the conflicting process or change the host-side port mapping.

---

### API container exits immediately

If the API crashes on startup, inspect the logs:

```bash
docker compose logs api
```

Typical causes include:

- bad environment variable wiring
- dependency/version mismatches
- invalid imports
- session store configuration issues

---

### Client shows `ECONNREFUSED`

This usually means the frontend is trying to reach an API target that is not currently listening.

Check:

- that the API container is running
- that the API is actually bound to the expected port
- that the client proxy or fetch target is pointing to the right host and port

Test the health route directly:

```bash
curl http://localhost:3000/api/health
```

---

### Shell issues with special characters in passwords

If your password contains special shell characters like `!`, quote carefully when using curl. Single quotes are usually the safest option.

---

## Learning Goals

This demo reinforces several key DevOps and containerization concepts:

- service separation
- Docker networking by service name
- environment variable injection
- persistent storage with named volumes
- rebuilding images after source changes
- reading logs to diagnose container startup failures
- coordinating multiple services with Compose instead of manual `docker run` commands

---

## License

**ShipShape Learner License 1.0 (ShipShape-LEARN-1.0)**

```

```
