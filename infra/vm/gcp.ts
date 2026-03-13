import * as gcp from "@pulumi/gcp";
import { DeploymentConfig, DeploymentResult } from "../types";
import { generateCloudInit } from "./cloudInit";

/**
 * Deploy AlgoKit LocalNet to a GCP Compute Engine VM.
 *
 * This creates three resources:
 * 1. A static external IP (so the IP survives VM restarts)
 * 2. A firewall rule (SSH access only for now)
 * 3. A VM instance running the cloud-init script
 *
 * Pulumi automatically figures out the dependency order:
 * - The VM depends on the static IP (it references it)
 * - The firewall depends on nothing (it targets by tag)
 * - So Pulumi creates the IP + firewall in parallel, then the VM.
 */
export function deployGcp(config: DeploymentConfig): DeploymentResult {
    // Static external IP — persists across VM restarts/recreations
    const staticIp = new gcp.compute.Address("localnet-ip", {
        name: `${config.instanceName}-ip`,
        region: config.region,
    });

    // Firewall: allow SSH (port 22) only
    // The `targetTags` field means this rule only applies to VMs
    // that have the "algokit-localnet" network tag.
    new gcp.compute.Firewall("localnet-ssh", {
        network: "default",
        allows: [{
            protocol: "tcp",
            ports: ["22"],
        }],
        sourceRanges: ["0.0.0.0/0"],
        targetTags: ["algokit-localnet"],
    });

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
                // Attach our static IP to this VM
                natIp: staticIp.address,
            }],
        }],

        // This is where cloud-init lives on GCP — it's a metadata field
        // called "startup-script". GCP runs it on first boot.
        metadata: {
            "startup-script": generateCloudInit(),
        },
    });

    return {
        publicIp: staticIp.address,
        instanceId: instance.instanceId,
    };
}