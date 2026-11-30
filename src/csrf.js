const safeMethods = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export function createCsrfHook(service) {
  const expectedOrigin = `https://${service.domain}`;

  return async (request, reply) => {
    if (safeMethods.has(request.method))
      return;

    if (request.headers.origin !== expectedOrigin) {
      return reply.code(403).send({
        error: "Invalid request origin",
      });
    }
  };
}
