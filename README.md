# AlgoKit LocalNet Cloud

Deploy AlgoKit LocalNet to cloud VMs using Pulumi.

## Prerequisites

- [Node.js](https://nodejs.org/) v20.19.0+
- [pnpm](https://pnpm.io/)
- [Pulumi CLI](https://www.pulumi.com/docs/install/)
- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) (`gcloud`)

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Authenticate with GCP

```bash
gcloud auth login
gcloud auth application-default login
```

### 3. Initialize Pulumi

```bash
# Use local state backend (no Pulumi Cloud account needed)
pulumi login --local

# Create a stack
pulumi stack init dev

# Copy the example config and fill in your values
cp Pulumi.dev.yaml.example Pulumi.dev.yaml
# Edit Pulumi.dev.yaml — replace <your-gcp-project-id> with your actual GCP project ID
```

### 4. Create a GCP service account

```bash
# Create the service account
gcloud iam service-accounts create pulumi-ak-localnet-deployer \
  --display-name="Pulumi AlgoKit LocalNet Deployer" \
  --project=<your-gcp-project-id>

# Grant it Compute Admin
gcloud projects add-iam-policy-binding <your-gcp-project-id> \
  --member="serviceAccount:pulumi-ak-localnet-deployer@<your-gcp-project-id>.iam.gserviceaccount.com" \
  --role="roles/compute.admin"

# Grant your account permission to impersonate it
gcloud iam service-accounts add-iam-policy-binding \
  pulumi-ak-localnet-deployer@<your-gcp-project-id>.iam.gserviceaccount.com \
  --member="user:<your-email>" \
  --role="roles/iam.serviceAccountTokenCreator" \
  --project=<your-gcp-project-id>

# Tell Pulumi to use the service account
pulumi config set gcp:impersonateServiceAccount \
  pulumi-ak-localnet-deployer@<your-gcp-project-id>.iam.gserviceaccount.com
```

### 5. Deploy

```bash
pulumi up
```

### 6. Reset LocalNet

SSH into the VM and run the reset script:

```bash
ssh ubuntu@<VM-IP>

# Restart containers (keeps data)
sudo /opt/algokit-localnet/reset-localnet.sh

# Restart with a fresh chain (wipes all data volumes)
sudo /opt/algokit-localnet/reset-localnet.sh --wipe

# Restart and pull latest container images
sudo /opt/algokit-localnet/reset-localnet.sh --update

# Combine flags
sudo /opt/algokit-localnet/reset-localnet.sh --wipe --update
```

### 7. Tear down

```bash
pulumi destroy
```