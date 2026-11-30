import Fastify from "fastify";
import proxy from "@fastify/http-proxy";
import { loadConfig } from "./config.js";

import {
  rewriteRequestHeaders,
  rewriteResponseHeaders,
} from "./headers.js";

import {
  createAuthHook,
  createAccessHook,
} from "./auth.js";

import { registerAuthRoutes } from "./auth-routes.js";
import { createCsrfHook } from "./csrf.js";

const config = loadConfig(
  process.env.CONFIG_PATH ?? "./config.json"
);

const app = Fastify({
  logger: true,
  trustProxy: "127.0.0.1",
});

app.decorateRequest("session", null);

for (const service of Object.values(config.services)) {
  const authenticate = createAuthHook(config, service);
  const authorize = createAccessHook(config, service);
  const csrf = createCsrfHook(service);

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
          config.authelia.cookieName,
          service
        ),
      rewriteHeaders: (headers) =>
        rewriteResponseHeaders(
          headers,
          config.authelia.cookieName
        ),
    },

    websocket: false,

    preHandler: async (request, reply) => {
      await csrf(request, reply);

      if (reply.sent)
        return;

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
