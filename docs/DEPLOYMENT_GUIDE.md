# Deployment Guide (Step by Step)

This walks through a complete deployment from zero to a live URL, assuming you have never
used AWS or Terraform before. Follow it top to bottom.

## Prerequisites Checklist

- [ ] AWS account created (free tier is enough) — https://aws.amazon.com
- [ ] AWS CLI installed and configured: `aws configure` (needs an Access Key ID + Secret
      from IAM → Users → your user → Security credentials → Create access key)
- [ ] Terraform installed — https://developer.hashicorp.com/terraform/install
- [ ] Docker Desktop installed (for local testing) — https://www.docker.com/products/docker-desktop
- [ ] A GitHub account and this repo pushed to it
- [ ] Docker Hub account (free) — https://hub.docker.com

## Step 1 — Create an EC2 Key Pair

1. AWS Console → EC2 → Key Pairs → Create key pair
2. Name it (e.g. `taskflow-key`), type `RSA`, format `.pem`
3. Download and store it safely, e.g. `~/.ssh/taskflow-key.pem`
4. `chmod 400 ~/.ssh/taskflow-key.pem` (required for SSH to accept it)

## Step 2 — Find Your Public IP (to restrict SSH access)

```bash
curl ifconfig.me
```

Note this down — you'll use it as `ssh_allowed_cidr` (append `/32`, e.g. `203.0.113.10/32`).

## Step 3 — Configure Terraform Variables

```bash
cd aws/terraform
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform.tfvars`:
```hcl
aws_region       = "ap-south-1"                          # or your preferred region
project_name     = "taskflow"
instance_type    = "t2.micro"
key_pair_name    = "taskflow-key"                         # from Step 1
ssh_allowed_cidr = "203.0.113.10/32"                      # from Step 2
s3_bucket_name   = "taskflow-attachments-<yourname>-2026" # must be globally unique
```

## Step 4 — Provision AWS Infrastructure

```bash
terraform init
terraform plan
terraform apply
```

Type `yes` when prompted. This takes 1-2 minutes. When done:

```bash
terraform output
```

Save the `instance_public_ip` value — you'll need it repeatedly below.

## Step 5 — Configure DNS/Firewall Notes (Optional but Recommended)

The security group already opens ports 22, 80, 443, and 5000 to the internet (see
`aws/terraform/main.tf`). For a real production app, you'd normally:
- Put a load balancer in front (ALB) rather than exposing the EC2 instance directly
- Terminate HTTPS at the ALB with an ACM certificate
- Only allow the ALB's security group to reach the instance

This project's Terraform is intentionally simple for a fresher portfolio piece — mention
in interviews that you know this is the simplified version and describe the production
alternative (see `docs/ARCHITECTURE.md`).

## Step 6 — SSH In and Deploy the App

```bash
ssh -i ~/.ssh/taskflow-key.pem ec2-user@<instance_public_ip>
```

On the instance:

```bash
git clone <your-github-repo-url> taskflow
cd taskflow
cp backend/.env.example .env
nano .env
```

Fill in at minimum:
```
MONGO_URI=mongodb://mongo:27017/taskflow
JWT_SECRET=<generate a long random string, e.g. `openssl rand -base64 32`>
CLIENT_URL=http://<instance_public_ip>
AWS_REGION=ap-south-1
AWS_S3_BUCKET=taskflow-attachments-<yourname>-2026
```
(You can leave `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` blank — the IAM role Terraform
attached to this instance already grants S3 access.)

Save and exit (`Ctrl+O`, `Enter`, `Ctrl+X` in nano), then:

```bash
REACT_APP_API_URL=http://<instance_public_ip>:5000/api \
REACT_APP_SOCKET_URL=http://<instance_public_ip>:5000 \
docker-compose up -d --build
```

## Step 7 — Verify

- Frontend: open `http://<instance_public_ip>` in a browser
- Backend health: `curl http://<instance_public_ip>:5000/api/health`

Register a user, create a project, and open it in two browser tabs to see real-time sync.

## Step 8 — Wire Up CI/CD (Optional, Recommended)

Follow "Part 5" in the main `README.md` to add GitHub Secrets and let every push to `main`
automatically rebuild and redeploy. Once set up, your workflow becomes:

```bash
git add .
git commit -m "some change"
git push origin main
# GitHub Actions builds, pushes images, and SSHes into EC2 to redeploy automatically
```

## Step 9 — Tear Down (Avoid Ongoing AWS Charges)

When you're done demoing/testing:

```bash
cd aws/terraform
terraform destroy
```

Type `yes` to confirm. This removes the EC2 instance, security group, and IAM role. Note:
by default this does **not** delete the S3 bucket if it still contains objects — empty it
first via the S3 console or `aws s3 rm s3://<bucket-name> --recursive` if you want it fully
removed.
