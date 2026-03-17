import * as gcp from "@pulumi/gcp";
import { DeploymentConfig, DeploymentResult } from "../types";

/**
 * Deploy AlgoKit LocalNet to a GCP Compute Engine VM.
 *
 * This creates four resources:
 * 1. A static external IP (so the IP survives VM restarts)
 * 2. A firewall rule for SSH
 * 3. A firewall rule for LocalNet service ports
 * 4. A VM instance running cloud-init that installs Docker + LocalNet
 *
 * The `cloudInitScript` parameter is the full startup script with
 * all config files embedded. Changing it will replace the VM.
 */
export function deployGcp(config: DeploymentConfig, cloudInitScript: string): DeploymentResult {
    // Static external IP — persists across VM restarts/recreations
    const staticIp = new gcp.compute.Address("localnet-ip", {
        name: `${config.instanceName}-ip`,
        region: config.region,
    });

    // Firewall: allow SSH (port 22)
    new gcp.compute.Firewall("localnet-ssh", {
        network: "default",
        allows: [{
            protocol: "tcp",
            ports: ["22"],
        }],
        sourceRanges: ["0.0.0.0/0"],
        targetTags: ["algokit-localnet"],
    });

    // Firewall: allow LocalNet service ports
    // These match the docker-compose port mappings so external
    // clients can reach each service directly by port number.
    new gcp.compute.Firewall("localnet-services", {
        network: "default",
        allows: [{
            protocol: "tcp",
            ports: [
                "4001",  // algod REST API
                "4002",  // KMD (Key Management Daemon)
                "8980",  // Indexer REST API
                "9392",  // TEAL Debugger
            ],
        }],
        sourceRanges: ["0.0.0.0/0"],
        targetTags: ["algokit-localnet"],
    });

    // Firewall: allow HTTP/HTTPS for Caddy (only when domain is set)
    if (config.domain) {
        new gcp.compute.Firewall("localnet-https", {
            network: "default",
            allows: [{
                protocol: "tcp",
                ports: ["80", "443"],
            }],
            sourceRanges: ["0.0.0.0/0"],
            targetTags: ["algokit-localnet"],
        });
    }

    // The VM itself
    const instance = new gcp.compute.Instance("localnet-vm", {
        name: config.instanceName,
        machineType: config.machineType,
        zone: config.zone,
        tags: ["algokit-localnet"],

        bootDisk: {
            initializeParams: {
                image: "projects/ubuntu-os-cloud/global/images/family/ubuntu-2404-lts-amd64",
                size: 20,
                type: "pd-ssd",
            },
        },

        networkInterfaces: [{
            network: "default",
            accessConfigs: [{
                natIp: staticIp.address,
            }],
        }],

        metadata: {
            "startup-script": cloudInitScript,
        },
    });

    return {
        publicIp: staticIp.address,
        instanceId: instance.instanceId,
    };
}