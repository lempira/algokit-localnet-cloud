/**
 * Generates a cloud-init startup script for the VM.
 *
 * Cloud-init is a standard that all major cloud providers support.
 * When a VM boots for the first time, it runs this script automatically.
 * GCP calls it "startup-script", AWS calls it "user_data" — same concept.
 *
 * The config files are base64-encoded and embedded directly in the script.
 * This means the VM is fully self-contained — no external dependencies
 * needed during boot (no GCS buckets, no Docker registries for configs).
 *
 * Trade-off: changing any config file changes the startup script, which
 * forces Pulumi to replace the VM. This is fine since these Algorand
 * configs rarely change.
 */

interface ConfigFiles {
    [filename: string]: string;
}

export function generateCloudInit(configFiles: ConfigFiles, domain?: string): string {
    // Base64-encode each config file so it survives shell embedding
    // without escaping issues (YAML, JSON with quotes, etc.)
    const encodedFiles: Record<string, string> = {};
    for (const [name, content] of Object.entries(configFiles)) {
        encodedFiles[name] = Buffer.from(content).toString("base64");
    }

    // Build the file-writing commands
    const writeCommands = Object.entries(encodedFiles)
        .map(([name, b64]) => `echo '${b64}' | base64 -d > /opt/algokit-localnet/${name}`)
        .join("\n");

    return `#!/bin/bash
set -euo pipefail

echo "cloud-init started at $(date)" > /var/log/algokit-startup.log

# Install Docker
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker

# Install Docker Compose plugin
apt-get update -y
apt-get install -y docker-compose-plugin

# Create app directory and write config files
mkdir -p /opt/algokit-localnet
${writeCommands}

# Make scripts executable
chmod +x /opt/algokit-localnet/reset-localnet.sh

# Start services
cd /opt/algokit-localnet
${domain
        ? `echo 'DOMAIN=${domain}' > /opt/algokit-localnet/.env
DOMAIN=${domain} docker compose --profile https up -d`
        : `docker compose up -d`}

echo "cloud-init finished at $(date)" >> /var/log/algokit-startup.log
`;
}