import Fastify from "fastify";
import proxy from "@fastify/http-proxy";
import { readFileSync } from "node:fs";
import { verifySession } from "./authelia.js";

const config = JSON.parse(
  readFileSync(
    process.env.CONFIG_PATH ?? "./config.json",
    "utf8"
  )
);

const app = Fastify({
  logger: true,
});

for (const [name, service] of Object.entries(config.services)) {
  app.register(proxy, {
    upstream: service.upstream,

    constraints: {
      host: service.domain,
    },

    websocket: false,

    preHandler: async (request, reply) => {
      let session;

      try {
        session = await verifySession(
          request,
          config.authelia,
          service
        );
      } catch (error) {
        request.log.error(error);

        return reply.code(503).send({
          error: "Authentication unavailable",
        });
      }

      if (!session.authenticated) {
        return reply
          .code([401, 403].includes(session.status) ? session.status : 503)
          .send({
            error: "Access denied",
          });
      }

      request.log.info({
        username: session.username,
        groups: session.groups,
        service: name,
      }, "Authenticated request");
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
