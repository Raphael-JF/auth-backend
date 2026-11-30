import { verifySession } from "./authelia.js";
import { canAccess } from "./authorization.js";

export function registerAuthRoutes(app, config, service) {
  const options = {
    constraints: {
      host: service.domain,
    },
  };

  app.get("/_auth/login", options, async (request, reply) => {
    const loginUrl = new URL(config.authelia.portalUrl);

    loginUrl.searchParams.set(
      "rd",
      `https://${service.domain}/`
    );

    return reply.redirect(loginUrl.href);
  });

  app.get("/_auth/me", options, async (request, reply) => {
    reply.header("cache-control", "no-store");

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
      if (session.authenticationRequired || session.status === 403) {
        return {
          authenticated: false,
          authorized: false,
        };
      }

      return reply.code(503).send({
        error: "Authentication unavailable",
      });
    }

    return {
      authenticated: true,
      authorized: canAccess(session, service),
      username: session.username,
      groups: session.groups,
      uuid: session.uuid,
    };
  });
}
