import * as pulumi from "@pulumi/pulumi";

/**
 * Common configuration for any cloud deployment.
 * Each provider (GCP, AWS) reads these and maps them
 * to provider-specific resource properties.
 */
export interface DeploymentConfig {
    instanceName: string;
    machineType: string;
    region: string;
    zone: string;
    domain?: string;
    sshPublicKey?: string;
}

/**
 * Common outputs from any cloud deployment.
 * This is what `index.ts` exports after a deployment,
 * regardless of which provider was used.
 */
export interface DeploymentResult {
    publicIp: pulumi.Output<string>;
    instanceId: pulumi.Output<string>;
}