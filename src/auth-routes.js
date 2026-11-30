import { canAccess } from "./authorization.js";

export function registerAuthRoutes(
  app,
  config,
  service,
  authenticate
) {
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

  app.get("/_auth/me", {
    ...options,
    preHandler: authenticate,
  }, async (request, reply) => {
    reply.header("cache-control", "no-store");

    const session = request.session;

    if (!session.authenticated) {
      return {
        authenticated: false,
        authorized: false,
      };
    }

    return {
      authenticated: true,
      authorized: session.authorized,
      username: session.username,
      groups: session.groups,
      uuid: session.uuid,
    };
  });

  app.get("/_auth/services", {
    ...options,
    preHandler: authenticate,
  }, async (request, reply) => {
    reply.header("cache-control", "no-store");

    const session = request.session;

    return Object.entries(config.services)
      .filter(([name, service]) => canAccess(session, service))
      .map(([name, service]) => ({
        name,
        domain: service.domain,
        url: `https://${service.domain}/`,
      }));
  });

  app.get("/_auth/logout", options, async (request, reply) => {
    const logoutUrl = new URL("logout", config.authelia.portalUrl);

    return reply.redirect(logoutUrl.href);
  });
}
