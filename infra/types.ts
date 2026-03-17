import * as pulumi from "@pulumi/pulumi";

/**
 * Provider-agnostic deployment inputs.
 * Each provider reads what it needs and applies its own defaults.
 */
export interface DeploymentConfig {
    instanceName: string;
    domain?: string;
}

/**
 * Common outputs from any cloud deployment.
 */
export interface DeploymentResult {
    publicIp: pulumi.Output<string>;
    instanceId: pulumi.Output<string>;
}

/**
 * Each provider implements this signature.
 */
export type DeployFn = (config: DeploymentConfig, cloudInitScript: string) => DeploymentResult;