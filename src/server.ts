import express from "express";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./schema/schema.js";

const app = express();
const PORT = 4000;

// Important: parse JSON bodies
app.use(express.json());

// GraphQL endpoint
app.all(
  "/graphql",
  createHandler({
    schema,
    // You can add context, formatError, etc here
    context: async () => ({
      // You can add auth, loaders, etc later
      timestamp: new Date().toISOString(),
    }),
  })
);

// Optional: simple welcome page
app.get("/", (_req, res) => {
  res.send(`
    <h1>GraphQL Server</h1>
    <p>Go to <a href="/graphql">/graphql</a> (use GraphiQL or any client)</p>
  `);
});

app.listen(PORT, () => {
  console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`);
  console.log(
    `Try it: curl -X POST -H "Content-Type: application/json" -d '{"query":"{hello}"}' http://localhost:${PORT}/graphql`
  );
});
