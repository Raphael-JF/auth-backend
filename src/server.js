import Fastify from "fastify";
import proxy from "@fastify/http-proxy";
import { readFileSync } from "node:fs";

import {
  rewriteRequestHeaders,
  rewriteResponseHeaders,
} from "./headers.js";

import {
  createAuthHook,
  createAccessHook,
} from "./auth.js";

import { registerAuthRoutes } from "./auth-routes.js";

const config = JSON.parse(
  readFileSync(
    process.env.CONFIG_PATH ?? "./config.json",
    "utf8"
  )
);

const app = Fastify({
  logger: true,
});

app.decorateRequest("session", null);

for (const service of Object.values(config.services)) {
  const authenticate = createAuthHook(config, service);
  const authorize = createAccessHook(config, service);

  registerAuthRoutes(app, config, service, authenticate);

  app.register(proxy, {
    upstream: service.upstream,

    constraints: {
      host: service.domain,
    },
    
    replyOptions: {
      rewriteRequestHeaders: (request, headers) =>
        rewriteRequestHeaders(
          request,
          headers,
          config.authelia.cookieName
        ),
      rewriteResponseHeaders: (headers) =>
        rewriteResponseHeaders(
          headers,
          config.authelia.cookieName
        ),
    },

    websocket: false,

    preHandler: async (request, reply) => {
      await authenticate(request, reply);

      if (reply.sent)
        return;

      await authorize(request, reply);
    },
  });
}

app.setNotFoundHandler(async (request, reply) => {
  return reply.code(404).send({
    error: "Unknown service",
  });
});

await app.listen({
  host: "127.0.0.1",
  port: config.port,
});
