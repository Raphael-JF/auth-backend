import Fastify from "fastify";

const app = Fastify({ logger: true });

const sessions = new Map([
  ["mock_session=admin", {
    username: "raph",
    groups: ["admins", "recipiz"],
  }],

  ["mock_session=recipiz", {
    username: "alice",
    groups: ["recipiz"],
  }],

  ["mock_session=guest", {
    username: "bob",
    groups: [],
  }],
]);

app.get("/api/authz/forward-auth", async (request, reply) => {
  const session = sessions.get(request.headers.cookie);

  if (!session) {
    return reply
      .header("Location", "https://auth.test/")
      .code(401)
      .send();
  }

  return reply
    .header("Remote-User", session.username)
    .header("Remote-Groups", session.groups.join(","))
    .code(200)
    .send();
});

await app.listen({
  host: "127.0.0.1",
  port: 9091,
});
