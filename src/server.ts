import express from "express";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./schema/schema.js";
import { createClient } from "@supabase/supabase-js";

const app = express();
const PORT = 8080;

app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_KEY!;
const authSupabase = createClient(supabaseUrl, supabaseKey);

app.post("/auth/signup", async (req, res) => {
  const { email, password, username } = req.body;

  const { data: signUpData, error: signUpError } =
    await authSupabase.auth.signUp({
      email,
      password,
    });

  if (signUpError) {
    return res.status(400).json({ error: signUpError.message });
  }

  if (signUpData.user) {
    const { error: profileError } = await authSupabase.from("users").insert({
      id: signUpData.user.id,
      username: username,
    });

    if (profileError) {
      return res.status(400).json({ error: profileError.message });
    }
  }

  res.json({
    user: signUpData.user,
    session: signUpData.session,
  });
});

app.post("/auth/signin", async (req, res) => {
  const { email, password } = req.body;

  const { data, error } = await authSupabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({
    user: data.user,
    session: data.session,
    access_token: data.session?.access_token,
  });
});

app.all(
  "/graphql",
  createHandler({
    schema,
    context: async (req: any) => {
      const authHeader = req.headers.authorization;
      const token = authHeader?.replace("Bearer ", "");

      const supabase = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_KEY!,
        {
          global: {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          },
        },
      );

      let user = null;
      if (token) {
        const { data, error } = await supabase.auth.getUser(token);
        if (!error && data.user) {
          user = data.user;
        }
      }

      return {
        supabase,
        user,
        timestamp: new Date().toISOString(),
      };
    },
  }),
);

app.get("/", (_req, res) => {
  res.send(`
    <div style="text-align:center;">
      <h1>GraphQL Server</h1>
      <p>Go to <a href="/graphql">/graphql</a> (use any client to check it out!)</p>
      <h2>Auth Endpoints:</h2>
      <ul>
        <li>POST /auth/signup - Create account</li>
        <li>POST /auth/signin - Get token</li>
      </ul>
    </div>
  `);
});

app.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}/graphql`);
  console.log(
    `Auth endpoints at http://localhost:${PORT}/auth/signup and /signin`,
  );
});
