import Fastify from "fastify";

const app = Fastify({ logger: true });

app.get("/api/authz/forward-auth", async (request, reply) => {
  const cookie = request.headers.cookie;

  if (cookie !== "mock_session=admin") {
    return reply
      .header("Location", "https://auth.test/")
      .code(401)
      .send();
  }

  return reply
    .header("Remote-User", "raph")
    .header("Remote-Groups", "admins,recipiz")
    .code(200)
    .send();
});

await app.listen({
  host: "127.0.0.1",
  port: 9091,
});
