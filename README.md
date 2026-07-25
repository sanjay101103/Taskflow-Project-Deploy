# TaskFlow — Real-Time Collaborative Task Management App

A full-stack, cloud-deployed task management application built with the MERN stack,
featuring real-time collaboration (Socket.io), file attachments (AWS S3), containerization
(Docker), infrastructure-as-code (Terraform), and CI/CD (GitHub Actions).

This project is designed as a portfolio piece for **fresher Cloud Engineer / Full-Stack
Developer** roles — it demonstrates coding ability *and* cloud/DevOps skills in one project.

---

## Table of Contents

1. [What This Project Demonstrates](#what-this-project-demonstrates)
2. [Tech Stack](#tech-stack)
3. [Architecture Overview](#architecture-overview)
4. [Features](#features)
5. [Project Structure](#project-structure)
6. [Part 1: Run Locally (Node.js, no Docker)](#part-1-run-locally-nodejs-no-docker)
7. [Part 2: Run Locally with Docker](#part-2-run-locally-with-docker)
8. [Part 3: Set Up AWS S3 for File Attachments](#part-3-set-up-aws-s3-for-file-attachments)
9. [Part 4: Deploy to AWS with Terraform](#part-4-deploy-to-aws-with-terraform)
10. [Part 5: Set Up CI/CD with GitHub Actions](#part-5-set-up-cicd-with-github-actions)
11. [Environment Variables Reference](#environment-variables-reference)
12. [How to Talk About This Project in Interviews](#how-to-talk-about-this-project-in-interviews)
13. [Troubleshooting](#troubleshooting)
14. [Next Steps / Ideas to Extend](#next-steps--ideas-to-extend)

---

## What This Project Demonstrates

| Skill area | What's covered |
|---|---|
| Frontend development | React, React Router, hooks, context API, real-time UI updates |
| Backend development | Node.js, Express REST API, JWT auth, MongoDB/Mongoose |
| Real-time systems | Socket.io (WebSockets), rooms, event-driven updates |
| Cloud storage | AWS S3 for file uploads, signed URLs, IAM least-privilege access |
| Containerization | Docker multi-stage builds, docker-compose, health checks |
| Infrastructure as Code | Terraform (EC2, security groups, IAM roles, S3) |
| CI/CD | GitHub Actions: build → test → containerize → deploy pipeline |
| Security basics | Password hashing, JWT auth, non-root Docker users, private S3 buckets |

---

## Tech Stack

- **Frontend:** React 18, React Router, Axios, Socket.io-client
- **Backend:** Node.js, Express, Mongoose (MongoDB), Socket.io, JWT, Multer
- **Database:** MongoDB (local via Docker, or MongoDB Atlas free tier)
- **Cloud storage:** AWS S3
- **Infra:** AWS EC2, Terraform
- **CI/CD:** GitHub Actions, Docker Hub

---

## Architecture Overview

```
┌─────────────┐        HTTPS/WSS        ┌──────────────────┐
│   Browser   │◄───────────────────────►│   EC2 Instance    │
│  (React SPA)│                         │  ┌─────────────┐  │
└─────────────┘                         │  │ nginx :80   │  │  <- serves React build
                                         │  └─────────────┘  │
                                         │  ┌─────────────┐  │
                                         │  │ Node API    │  │  <- Express + Socket.io :5000
                                         │  │ :5000       │  │
                                         │  └──────┬──────┘  │
                                         └─────────┼─────────┘
                                                    │
                              ┌─────────────────────┼─────────────────────┐
                              ▼                     ▼                     ▼
                        ┌──────────┐          ┌───────────┐        ┌────────────┐
                        │ MongoDB  │          │  AWS S3    │        │  IAM Role  │
                        │ (Atlas / │          │ (attach-   │        │ (least-    │
                        │  Docker) │          │  ments)    │        │  privilege)│
                        └──────────┘          └───────────┘        └────────────┘
```

Both the frontend and backend are containerized. Locally, `docker-compose` also spins up a
MongoDB container. In production, you can either keep MongoDB in a container on the same
EC2 instance (simplest, shown here) or point `MONGO_URI` at a managed **MongoDB Atlas**
cluster (recommended for anything beyond a demo).

---

## Features

- Email/password authentication with JWT
- Create projects, invite teammates by email
- Kanban board (To Do / In Progress / Done) with drag-and-drop
- **Real-time updates** — when one user moves/creates/edits a task, everyone viewing that
  project sees it instantly, no refresh needed (powered by Socket.io rooms)
- File attachments per task, stored in S3, downloaded via time-limited signed URLs
- Comments per task
- Task priority and due dates

---

## Project Structure

```
taskflow/
├── backend/                 # Express API + Socket.io
│   ├── src/
│   │   ├── config/          # DB, S3, Socket.io setup
│   │   ├── controllers/     # Business logic
│   │   ├── middleware/      # Auth guard, error handler
│   │   ├── models/          # Mongoose schemas
│   │   ├── routes/          # Express routers
│   │   ├── app.js
│   │   └── server.js        # Entry point
│   ├── Dockerfile
│   ├── package.json
│   └── .env.example
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── components/      # Navbar, TaskCard, TaskModal
│   │   ├── context/          # AuthContext
│   │   ├── pages/            # Login, Register, Dashboard, ProjectBoard
│   │   └── services/         # api.js (Axios), socket.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── aws/terraform/            # Infrastructure as Code
│   ├── main.tf               # EC2, security group, IAM, S3
│   ├── variables.tf
│   ├── outputs.tf
│   └── terraform.tfvars.example
├── .github/workflows/
│   └── ci-cd.yml              # Build, test, containerize, deploy
├── docker-compose.yml
├── docs/
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT_GUIDE.md
└── README.md                  # ← you are here
```

---

## Part 1: Run Locally (Node.js, no Docker)

**Prerequisites:** Node.js 18+, MongoDB running locally (or a free MongoDB Atlas cluster),
an AWS account (only needed for file attachments — you can skip that feature initially).

### 1.1 Backend

```bash
cd backend
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET (any long random s tring), and AWS values if using S3
npm install
npm run dev
```

The API starts on `http://localhost:5000`. Check it's alive:

```bash
curl http://localhost:5000/api/health
```

### 1.2 Frontend

Open a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm start
```

The app opens at `http://localhost:3000`. Register a new account, create a project, and
try opening the same project in two browser tabs — moving a task in one tab should update
the other instantly.

---

## Part 2: Run Locally with Docker

This is closer to how it runs in production and is the fastest way to demo the whole stack.

**Prerequisites:** Docker + Docker Compose installed.

```bash
# from the project root
cp backend/.env.example .env       # docker-compose reads JWT_SECRET, AWS_* from this .env
docker-compose up --build
```

This starts three containers:
- `taskflow-mongo` — MongoDB on port 27017
- `taskflow-backend` — API on port 5000
- `taskflow-frontend` — React build served by nginx on port 3000

Visit `http://localhost:3000`.

To stop everything: `docker-compose down` (add `-v` to also wipe the Mongo volume).

---

## Part 3: Set Up AWS S3 for File Attachments

1. **Create an S3 bucket** (or let Terraform do it in Part 4):
   - AWS Console → S3 → Create bucket → give it a globally unique name (e.g.
     `taskflow-attachments-yourname`)
   - Keep "Block all public access" ON (the app uses signed URLs, so the bucket stays private)
   - Enable default encryption (SSE-S3)

2. **Create an IAM user** (for local development) or use an **IAM role** (for EC2, see
   Part 4 — this is the better practice and what the Terraform config sets up):
   - IAM → Users → Create user → Attach an inline policy allowing
     `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` scoped to your bucket ARN
   - Generate an access key pair for local `.env` use

3. Fill in your backend `.env`:
   ```
   AWS_ACCESS_KEY_ID=...
   AWS_SECRET_ACCESS_KEY=...
   AWS_REGION=ap-south-1
   AWS_S3_BUCKET=taskflow-attachments-yourname
   ```

> **Interview talking point:** in production (EC2), the app doesn't use hardcoded access
> keys at all — it assumes an IAM role attached to the instance. Explain this distinction;
> it's a common interview question about AWS security best practices.

---

## Part 4: Deploy to AWS with Terraform

**Prerequisites:** Terraform CLI installed, AWS CLI configured (`aws configure`), an
existing EC2 key pair (create one in EC2 → Key Pairs if you don't have one).

```bash
cd aws/terraform
cp terraform.tfvars.example terraform.tfvars
# edit terraform.tfvars: set key_pair_name, s3_bucket_name (must be globally unique),
# and ideally restrict ssh_allowed_cidr to your own IP (check via "curl ifconfig.me")

terraform init
terraform plan     # review what will be created
terraform apply    # type "yes" to confirm
```

This provisions:
- An S3 bucket (private, encrypted) for attachments
- A security group allowing SSH (22), HTTP (80), HTTPS (443), and the API port (5000)
- An IAM role + instance profile giving the EC2 instance S3 access without hardcoded keys
- A `t2.micro` EC2 instance (free-tier eligible) with Docker pre-installed via user-data

When it finishes, note the outputs:

```bash
terraform output
```

### 4.1 Finish the deployment on the instance

SSH in and pull your code:

```bash
ssh -i /path/to/your-key.pem ec2-user@<instance_public_ip>

# on the instance:
git clone <your-repo-url> taskflow
cd taskflow
cp backend/.env.example .env
nano .env   # fill in MONGO_URI, JWT_SECRET, AWS_* (or leave S3 creds blank since IAM role covers it)
docker-compose up -d --build
```

Visit `http://<instance_public_ip>` for the frontend and
`http://<instance_public_ip>:5000/api/health` to confirm the API is up.

### 4.2 Tear down

```bash
terraform destroy
```

---

## Part 5: Set Up CI/CD with GitHub Actions

The included workflow (`.github/workflows/ci-cd.yml`) does this on every push to `main`:

1. Installs and builds the backend
2. Installs and builds the frontend
3. Builds and pushes Docker images to Docker Hub
4. SSHes into your EC2 instance and runs `docker-compose pull && docker-compose up -d`

### 5.1 Required GitHub Secrets

Go to your repo → Settings → Secrets and variables → Actions, and add:

| Secret | Description |
|---|---|
| `DOCKERHUB_USERNAME` | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | A Docker Hub access token (Account Settings → Security) |
| `REACT_APP_API_URL` | e.g. `http://<instance_public_ip>:5000/api` |
| `REACT_APP_SOCKET_URL` | e.g. `http://<instance_public_ip>:5000` |
| `EC2_HOST` | Your EC2 instance's public IP |
| `EC2_USERNAME` | `ec2-user` |
| `EC2_SSH_KEY` | The private key (.pem file contents) for SSH access |

### 5.2 On the EC2 instance, point docker-compose at the pushed images

Update `docker-compose.yml` on the server to use `image: yourdockerhubuser/taskflow-backend:latest`
instead of `build: ./backend` (same for frontend), so `docker-compose pull` picks up new builds.

Push to `main` and watch the Actions tab run the full pipeline.

---

## Environment Variables Reference

**Backend (`backend/.env`):**

| Variable | Example | Notes |
|---|---|---|
| `PORT` | `5000` | |
| `NODE_ENV` | `production` | |
| `CLIENT_URL` | `http://localhost:3000` | used for CORS |
| `MONGO_URI` | `mongodb://localhost:27017/taskflow` | or Atlas connection string |
| `JWT_SECRET` | long random string | never commit this |
| `JWT_EXPIRES_IN` | `7d` | |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | — | not needed on EC2 if using IAM role |
| `AWS_REGION` | `ap-south-1` | |
| `AWS_S3_BUCKET` | `taskflow-attachments-yourname` | |

**Frontend (`frontend/.env`):**

| Variable | Example |
|---|---|
| `REACT_APP_API_URL` | `http://localhost:5000/api` |
| `REACT_APP_SOCKET_URL` | `http://localhost:5000` |

> Note: Create React App bakes `REACT_APP_*` variables in **at build time**, not runtime.
> If you change them, you must rebuild the frontend (this is why the Dockerfile accepts
> them as build args).

---

## How to Talk About This Project in Interviews

Be ready to explain, in your own words:

- **Why Socket.io rooms** instead of broadcasting every event to every connected client
  (scoping updates to `project:<id>` avoids leaking data across projects and reduces
  unnecessary network traffic).
- **Why signed S3 URLs** instead of making the bucket public (keeps files private while
  still letting authorized users download them, and URLs expire after 1 hour).
- **Why an IAM role on EC2** instead of access keys in `.env` (no long-lived credentials
  sitting on disk; access is scoped and can be rotated/revoked centrally).
- **What the CI/CD pipeline actually automates** (you should be able to walk through it
  step by step, not just say "it deploys automatically").
- **What you'd change for a production system**: managed MongoDB Atlas instead of a
  container, an Application Load Balancer + Auto Scaling Group instead of a single EC2
  instance, HTTPS via ACM + a domain, secrets in AWS Secrets Manager instead of `.env` files.

---

## Troubleshooting

- **Frontend can't reach backend / CORS errors**: check `CLIENT_URL` in backend `.env`
  matches the origin your frontend is actually served from.
- **Socket.io not connecting**: confirm `REACT_APP_SOCKET_URL` has no trailing `/api` and
  that port 5000 is open in your security group.
- **S3 upload fails with `AccessDenied`**: check the IAM policy/role is scoped to the
  correct bucket ARN and the bucket name in `.env` matches exactly.
- **`docker-compose up` fails on Mongo healthcheck**: give it a few extra seconds on first
  run — the Mongo image needs to initialize its data directory.

---

## Next Steps / Ideas to Extend

- Add email notifications (AWS SES) when a task is assigned
- Move MongoDB to Atlas and remove it from docker-compose entirely
- Add an Application Load Balancer + Auto Scaling Group in Terraform for real scalability
- Add automated tests (Jest + Supertest for backend, React Testing Library for frontend)
  and wire them into the CI pipeline
- Add HTTPS via AWS Certificate Manager + a custom domain in Route 53

---

Built as a learning/portfolio project. See `docs/ARCHITECTURE.md` and
`docs/DEPLOYMENT_GUIDE.md` for more detail on the design and deployment.
