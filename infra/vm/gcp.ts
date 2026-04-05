import * as pulumi from "@pulumi/pulumi";
import * as gcp from "@pulumi/gcp";
import { DeploymentConfig, DeploymentResult } from "../types";

/**
 * Deploy AlgoKit LocalNet to a GCP Compute Engine VM.
 *
 * Reads GCP-specific settings (region, zone, machineType) from Pulumi config.
 * Creates a static IP, firewall rules, and a VM with cloud-init.
 */
export function deployGcp(config: DeploymentConfig, cloudInitScript: string): DeploymentResult {
    const gcpConfig = new pulumi.Config("gcp");
    const appConfig = new pulumi.Config();

    const region = gcpConfig.require("region");
    const zone = appConfig.get("zone") || `${region}-a`;
    const machineType = appConfig.get("machineType") || "e2-standard-2";

    // Static external IP — persists across VM restarts/recreations
    const staticIp = new gcp.compute.Address("localnet-ip", {
        name: `${config.instanceName}-ip`,
        region: region,
    });

    // Firewall: allow SSH (port 22)
    new gcp.compute.Firewall("localnet-ssh", {
        network: "default",
        allows: [{
            protocol: "tcp",
            ports: ["22"],
        }],
        sourceRanges: ["0.0.0.0/0"],
        targetTags: [config.instanceName],
    });

    // Firewall: allow LocalNet service ports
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
        targetTags: [config.instanceName],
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
            targetTags: [config.instanceName],
        });
    }

    // The VM itself
    const instance = new gcp.compute.Instance("localnet-vm", {
        name: config.instanceName,
        machineType: machineType,
        zone: zone,
        tags: [config.instanceName],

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