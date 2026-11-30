import Fastify from "fastify";

const port = Number(process.env.PORT ?? 8082);
const name = process.env.NAME ?? "homepage";

const app = Fastify({ logger: true });

app.get("/", async () => {
  return {
    service: name,
    port,
  };
});

app.get("/headers", async (request) => {
  return request.headers;
});

app.get("/cookies", async (request, reply) => {
  reply.header("set-cookie", [
    "mock_session=fake; Path=/",
    "theme=dark; Path=/",
    "language=fr; Path=/",
  ]);

  return { message: "Cookie test" };
});

app.post("/action", async () => {
  return { success: true };
});

await app.listen({
  host: "127.0.0.1",
  port,
});
