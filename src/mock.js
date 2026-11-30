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

await app.listen({
  host: "127.0.0.1",
  port,
});
