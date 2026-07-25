# Architecture

## Overview

TaskFlow is a three-tier application:

1. **Presentation tier** — React single-page application, served as static files by nginx
2. **Application tier** — Node.js/Express REST API + a Socket.io server for real-time events
3. **Data tier** — MongoDB (documents) + AWS S3 (binary file attachments)

## Request Flow

### A standard REST request (e.g. loading a project's tasks)

```
Browser --GET /api/projects/:id/tasks--> nginx (prod only) --> Express
  --> auth middleware verifies JWT --> taskController.getTasks
  --> Mongoose queries MongoDB --> JSON response --> Browser renders Kanban board
```

### A real-time update (e.g. dragging a task to "Done")

```
User A drags task --> PATCH /api/tasks/:id (status: "done")
  --> taskController.updateTask saves to MongoDB
  --> io.to(`project:<id>`).emit('task:updated', task)
  --> Every browser tab currently joined to that project's Socket.io room
      receives the event and updates its local state — no polling, no refresh
```

Rooms matter here: without them, every task update would broadcast to *all* connected
clients regardless of which project they're viewing, which wastes bandwidth and could leak
data between projects that share a server. Joining `project:<id>` on mount and leaving on
unmount keeps updates scoped correctly.

## Authentication

- Passwords are hashed with bcrypt (10 salt rounds) before being stored — plaintext
  passwords are never persisted.
- On login/register, the server issues a JWT signed with `JWT_SECRET`, containing only the
  user's ID, expiring after `JWT_EXPIRES_IN` (default 7 days).
- The frontend stores this token in `localStorage` and attaches it as a `Bearer` header on
  every API request (see `frontend/src/services/api.js`), and passes it in the Socket.io
  handshake (`socket.handshake.auth.token`) for real-time auth (see
  `backend/src/config/socket.js`).
- A 401 response anywhere triggers an automatic logout on the frontend (interceptor in
  `api.js`), so expired sessions don't silently fail.

## File Attachments

Files never touch the Node process's disk or the frontend directly:

1. Frontend uploads via `multipart/form-data` to the backend
2. `multer` buffers the file in memory (10MB limit)
3. Backend streams the buffer to S3 under key `tasks/<taskId>/<uuid>-<filename>`
4. Only the S3 **key** is stored in MongoDB — not the file itself
5. To download, the frontend asks the backend for a **signed URL** (valid 1 hour), and
   the browser fetches the file directly from S3 using that URL

This keeps the bucket private (no public read access needed) while still allowing
authorized, time-limited downloads.

## Why These Infrastructure Choices

| Choice | Reasoning |
|---|---|
| Single EC2 instance (not ECS/EKS) | Appropriate for a fresher-level portfolio project; demonstrates core AWS/Linux/Docker skills without over-engineering. The README calls out how you'd scale this (ALB + ASG) in a real production setting. |
| Docker Compose over Kubernetes | Right-sized for a single-instance deployment; still demonstrates containerization and orchestration fundamentals. |
| Terraform over manual console clicks | Infrastructure as Code is a baseline expectation for cloud engineering roles — it makes the setup reproducible and reviewable. |
| IAM role instead of access keys on EC2 | Removes long-lived credentials from the server entirely; a core AWS security best practice. |
| GitHub Actions over Jenkins | Free, no separate server to maintain, and integrates directly with the GitHub repo most fresher candidates already use. |

## Data Model

```
User
 ├─ name, email, password (hashed), avatarColor, role
 └─ referenced by: Project.owner, Project.members, Task.assignee, Task.createdBy, Task.comments.author

Project
 ├─ name, description, color
 ├─ owner (User)
 └─ members [User]

Task
 ├─ project (Project)
 ├─ title, description, status, priority, dueDate
 ├─ assignee (User), createdBy (User)
 ├─ attachments [{ key, filename, mimetype, size }]
 └─ comments [{ author (User), text, createdAt }]
```
