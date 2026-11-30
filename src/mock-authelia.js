import Fastify from "fastify";

const app = Fastify({ logger: true });

const sessions = new Map([
  ["mock_session=admin", {
    username: "raph",
    uuid: "11111111-1111-4111-8111-111111111111",
    groups: ["admins", "recipiz"],
  }],

  ["mock_session=recipiz", {
    username: "alice",
    uuid: "22222222-2222-4222-8222-222222222222",
    groups: ["recipiz"],
  }],

  ["mock_session=guest", {
    username: "bob",
    uuid: "33333333-3333-4333-8333-333333333333",
    groups: [],
  }],
]);

app.get("/api/authz/forward-auth", async (request, reply) => {
  const sessionCookie = (request.headers.cookie ?? "")
    .split(";")
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith("mock_session="));

  const session = sessions.get(sessionCookie);

  if (!session) {
    const target = new URL(
      request.headers["x-forwarded-uri"],
      `https://${request.headers["x-forwarded-host"]}`
    );

    const loginUrl = new URL("https://auth.test/");

    loginUrl.searchParams.set("rd", target.href);

    return reply
      .header("location", loginUrl.href)
      .code(302)
      .send();
  }

  return reply
    .header("remote-user", session.username)
    .header("remote-uuid", session.uuid)
    .header("remote-groups", session.groups.join(","))
    .code(200)
    .send();
});

await app.listen({
  host: "127.0.0.1",
  port: 9091,
});
