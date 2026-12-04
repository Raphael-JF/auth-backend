import { isValidLoginUrl } from "./redirects.js";
import { verifySession } from "./authelia.js";
import { canAccess } from "./authorization.js";
import { resolveUUID } from "./ldap.js";

export function createAuthHook(config, service) {
  return async (request, reply) => {
    try {
      const session = await verifySession(
        request,
        config.authelia,
        service
      );

      session.uuid = null;

      if (session.authenticated) {
        session.uuid = await resolveUUID(
          config.ldap,
          session.username
        );

        if (!session.uuid) {
          return reply.code(403).send({
            error: "Unknown LDAP identity",
          });
        }
      }

      request.session = {
        ...session,
        authorized: canAccess(session, service),
      };

    } catch (error) {
      request.log.error(error);

      return reply.code(503).send({
        error: "Authentication unavailable",
      });
    }
  };
}

export function createAccessHook(config, service) {
  return async (request, reply) => {
    const session = request.session;

    if (session.authorized)
      return;

    if (service.authMode === "optional")
      return;

    if (session.authenticated || session.status === 403) {
      return reply.code(403).send({
        error: "Forbidden",
      });
    }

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
  };
}
