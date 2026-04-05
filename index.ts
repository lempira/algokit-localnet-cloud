import * as fs from "node:fs";
import * as path from "node:path";
import * as pulumi from "@pulumi/pulumi";
import { deployGcp } from "./infra/vm/gcp";
import { deployAws } from "./infra/vm/aws";
import { generateCloudInit } from "./infra/vm/cloudInit";

// pulumi.Config() reads values from Pulumi.<stack>.yaml.
// `require()` throws if the value isn't set; `get()` returns undefined.
const config = new pulumi.Config();
const provider = config.get("provider") || "gcp";
const domain = config.get("domain"); // Optional: enables HTTPS via Caddy

// Read all config files that need to be deployed to the VM.
// These are read at `pulumi up` time (on your machine), then
// embedded into the cloud-init script that runs on the VM.
const configDir = path.join(import.meta.dirname, "config");
const vmDir = path.join(import.meta.dirname, "infra", "vm");

const scriptsDir = path.join(import.meta.dirname, "scripts");

const configFiles: Record<string, string> = {
    // Shared Algorand configs
    "algod_config.json": fs.readFileSync(path.join(configDir, "algod_config.json"), "utf-8"),
    "algod_network_template.json": fs.readFileSync(path.join(configDir, "algod_network_template.json"), "utf-8"),
    "conduit.yml": fs.readFileSync(path.join(configDir, "conduit.yml"), "utf-8"),
    // VM-specific docker-compose and Caddyfile
    "docker-compose.yml": fs.readFileSync(path.join(vmDir, "docker-compose.yml"), "utf-8"),
    "Caddyfile": fs.readFileSync(path.join(vmDir, "Caddyfile"), "utf-8"),
    // Scripts
    "reset-localnet.sh": fs.readFileSync(path.join(scriptsDir, "reset-localnet.sh"), "utf-8"),
};

const cloudInitScript = generateCloudInit(configFiles, domain);

const deploy = provider === "aws" ? deployAws : deployGcp;
const result = deploy({
    instanceName: `algokit-localnet-${pulumi.getStack()}`,
    domain: domain,
}, cloudInitScript);

// These show up in `pulumi stack output`
export const publicIp = result.publicIp;
export const instanceId = result.instanceId;
export const sshCommand = pulumi.interpolate`ssh ubuntu@${result.publicIp}`;
export const algodUrl = pulumi.interpolate`http://${result.publicIp}:4001`;
export const indexerUrl = pulumi.interpolate`http://${result.publicIp}:8980`;
export const kmdUrl = pulumi.interpolate`http://${result.publicIp}:4002`;

export const algodHttpsUrl = domain ? `https://algod.${domain}` : undefined;
export const indexerHttpsUrl = domain ? `https://indexer.${domain}` : undefined;
export const kmdHttpsUrl = domain ? `https://kmd.${domain}` : undefined;