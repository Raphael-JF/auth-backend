import Fastify from "fastify";
import proxy from "@fastify/http-proxy";
import { readFileSync } from "node:fs";
import { verifySession } from "./authelia.js";
import { canAccess } from "./authorization.js";
import { rewriteRequestHeaders } from "./headers.js";
import { isValidLoginUrl } from "./redirects.js";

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

for (const [name, service] of Object.entries(config.services)) {
  app.register(proxy, {
    upstream: service.upstream,

    constraints: {
      host: service.domain,
    },

    replyOptions: {
      rewriteRequestHeaders,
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
        if (session.status === 403) {
          if (optional)
            return;

          return reply.code(403).send({
            error: "Forbidden",
          });
        }

        if (!session.authenticationRequired) {
          return reply.code(503).send({
            error: "Authentication unavailable",
          });
        }

        if (optional)
          return;

        if (["GET", "HEAD"].includes(request.method)) {
          if (!isValidLoginUrl(session.loginUrl, config.authelia)) {
            return reply.code(502).send({
              error: "Invalid authentication redirect",
            });
          }

          return reply.redirect(session.loginUrl);
        }

        return reply.code(401).send({
          error: "Authentication required",
        });
      }

      if (!canAccess(session, service)) {
        return reply.code(403).send({
          error: "Forbidden",
        });
      }

      request.session = session;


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
