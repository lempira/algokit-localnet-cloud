import * as pulumi from "@pulumi/pulumi";
import { deployGcp } from "./infra/vm/gcp";

// pulumi.Config() reads values from Pulumi.<stack>.yaml.
// This is how you parameterize deployments without hardcoding.
// `require()` throws if the value isn't set; `get()` returns undefined.
const config = new pulumi.Config();
const gcpConfig = new pulumi.Config("gcp");

const region = gcpConfig.require("region");

const result = deployGcp({
    instanceName: "algokit-localnet",
    machineType: config.get("machineType") || "e2-standard-2",
    region: region,
    zone: config.get("zone") || `${region}-a`,
});

// These show up in `pulumi stack output`
export const publicIp = result.publicIp;
export const instanceId = result.instanceId;
export const sshCommand = pulumi.interpolate`ssh ubuntu@${result.publicIp}`;