import { z } from "zod";
import { readFileSync } from "node:fs";

export function loadConfig(path) {
  const raw = JSON.parse(readFileSync(path, "utf8"));

  const config = configSchema.parse(raw);

  const domains = new Set();

  for (const service of Object.values(config.services)) {
    if (domains.has(service.domain)) {
      throw new Error(
        `Duplicate service domain: ${service.domain}`
      );
    }

    domains.add(service.domain);
  }

  return config;
}

const serviceSchema = z.strictObject({
  domain: z.string().regex(
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]+$/
  ),

  upstream: z.url({
    protocol: /^https?$/,
  }),

  allowedGroups: z.array(z.string().min(1)),

  authMode: z.enum(["required", "optional"]),
});

const configSchema = z.strictObject({
  port: z.number().int().min(1).max(65535),

  services: z.record(z.string(), serviceSchema),

  authelia: z.strictObject({
    url: z.url({
      protocol: /^https?$/,
    }),

    portalUrl: z.url({
      protocol: /^https$/,
    }).refine(url => url.endsWith("/")),

    cookieName: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  }),
  ldap: z.strictObject({
    url: z.url({
      protocol: /^ldaps?$/,
    }),

    bindDN: z.string().min(2),

    baseDN: z.string().min(2),

    passwordFile: z.string().min(2),

    usernameAttribute: z.string()
    .regex(/^[a-zA-Z][a-zA-Z1-9-]*$/),

    uuidAttribute: z.string()
    .regex(/^[a-zA-Z][a-zA-Z1-9-]*$/),
  }),
});
