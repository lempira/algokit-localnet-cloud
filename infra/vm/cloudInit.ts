/**
 * Generates a cloud-init startup script for the VM.
 *
 * Cloud-init is a standard that all major cloud providers support.
 * When a VM boots for the first time, it runs this script automatically.
 * GCP calls it "startup-script", AWS calls it "user_data" — same concept.
 *
 * For now, this just writes a marker file to prove cloud-init ran.
 * In Commit 4, this will install Docker and deploy LocalNet.
 */
export function generateCloudInit(): string {
    return `#!/bin/bash
set -euo pipefail

echo "cloud-init ran at $(date)" > /tmp/cloud-init-ran
`;
}