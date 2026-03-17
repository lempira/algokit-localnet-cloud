import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import { DeploymentConfig, DeploymentResult } from "../types";

/**
 * Deploy AlgoKit LocalNet to an AWS EC2 instance.
 *
 * Reads AWS-specific settings (region, instanceType) from Pulumi config.
 * Creates an Elastic IP, security group, and EC2 instance with cloud-init.
 */
export function deployAws(config: DeploymentConfig, cloudInitScript: string): DeploymentResult {
    const appConfig = new pulumi.Config();
    const instanceType = appConfig.get("machineType") || "t3.medium";

    // Elastic IP — persists across instance restarts/recreations
    const eip = new aws.ec2.Eip("localnet-eip", {
        tags: { Name: config.instanceName },
    });

    // Security group: SSH + LocalNet service ports
    const sg = new aws.ec2.SecurityGroup("localnet-sg", {
        description: "AlgoKit LocalNet",
        ingress: [
            { protocol: "tcp", fromPort: 22, toPort: 22, cidrBlocks: ["0.0.0.0/0"] },
            { protocol: "tcp", fromPort: 4001, toPort: 4001, cidrBlocks: ["0.0.0.0/0"] },
            { protocol: "tcp", fromPort: 4002, toPort: 4002, cidrBlocks: ["0.0.0.0/0"] },
            { protocol: "tcp", fromPort: 8980, toPort: 8980, cidrBlocks: ["0.0.0.0/0"] },
            { protocol: "tcp", fromPort: 9392, toPort: 9392, cidrBlocks: ["0.0.0.0/0"] },
            ...(config.domain ? [
                { protocol: "tcp", fromPort: 80, toPort: 80, cidrBlocks: ["0.0.0.0/0"] },
                { protocol: "tcp", fromPort: 443, toPort: 443, cidrBlocks: ["0.0.0.0/0"] },
            ] : []),
        ],
        egress: [
            { protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] },
        ],
        tags: { Name: config.instanceName },
    });

    // Look up the latest Ubuntu 24.04 AMI
    const ami = aws.ec2.getAmi({
        mostRecent: true,
        owners: ["099720109477"], // Canonical
        filters: [
            { name: "name", values: ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"] },
            { name: "virtualization-type", values: ["hvm"] },
        ],
    });

    // The EC2 instance
    const instance = new aws.ec2.Instance("localnet-vm", {
        ami: ami.then(a => a.id),
        instanceType: instanceType,
        vpcSecurityGroupIds: [sg.id],
        userData: cloudInitScript,
        rootBlockDevice: {
            volumeSize: 20,
            volumeType: "gp3",
        },
        tags: { Name: config.instanceName },
    });

    // Attach the Elastic IP to the instance
    new aws.ec2.EipAssociation("localnet-eip-assoc", {
        instanceId: instance.id,
        allocationId: eip.id,
    });

    return {
        publicIp: eip.publicIp,
        instanceId: instance.id,
    };
}