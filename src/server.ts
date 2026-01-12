import express from "express";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./schema/schema.js";

const app = express();
const PORT = 8080;

app.use(express.json());

app.all(
  "/graphql",
  createHandler({
    schema,
    context: async () => ({
      timestamp: new Date().toISOString(),
    }),
  })
);

app.get("/", (_req, res) => {
  res.send(`
    <div style="text-align:center;">
      <h1>GraphQL Server</h1>
      <p>Go to <a href="/graphql">/graphql</a> (use any client to check it out!)</p>
    </div>
  `);
});

app.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}/graphql`);
  console.log(
    `Try it: curl -X POST -H "Content-Type: application/json" -d '{"query":"{healthz}"}' http://localhost:${PORT}/graphql`
  );
});
