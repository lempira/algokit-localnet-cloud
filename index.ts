import * as gcp from "@pulumi/gcp";

// Create a static external IP address.
//
// In Pulumi, every cloud resource is a TypeScript object.
// The first argument ("localnet-ip") is the logical name — Pulumi uses
// this to track the resource across deployments (its identity in state).
const staticIp = new gcp.compute.Address("localnet-ip", {
    name: "algokit-localnet-ip",
    region: "us-central1",
});

// Export the IP address so we can see it after `pulumi up`.
// Exports are like return values — they show up in `pulumi stack output`.
export const publicIp = staticIp.address;