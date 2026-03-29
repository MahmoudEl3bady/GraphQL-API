# gql-api

A link-sharing API built while learning GraphQL. Think of it as a stripped-down Hacker News backend. users can share links, vote on them, and leave comments. The main point was getting comfortable with how GraphQL schemas, resolvers, and context actually work in practice, not just in theory.

## Getting started

You'll need a Supabase project set up with the following tables: `users`, `links`, `votes`, and `comments`.

Create a `.env` file in the root with your Supabase credentials:

```
SUPABASE_DB_PASSWORD=
SUPABASE_URL=
SUPABASE_KEY=
```

Then install and run:

```bash
pnpm install
pnpm dev
```

The server starts at `http://localhost:8080`. The GraphQL endpoint is at `/graphql`.

## Auth

Authentication is handled outside GraphQL via two plain REST endpoints, since Supabase's auth flow fits more naturally there.

**Sign up**

```
POST /auth/signup
{ "email": "...", "password": "...", "username": "..." }
```

**Sign in**

```
POST /auth/signin
{ "email": "...", "password": "..." }
```

Sign in returns an `access_token`. Pass it as a Bearer token in the `Authorization` header for any mutation that requires login.

## GraphQL API

### Queries

**Get all links**

```graphql
query {
  links(sort: HOT, limit: 20, offset: 0) {
    id
    title
    url
    description
    voteScore
    hotScore
    createdAt
    author {
      username
    }
    comments {
      text
      author {
        username
      }
    }
  }
}
```

**Get a single link**

```graphql
query {
  link(id: "some-uuid") {
    title
    url
    voteScore
  }
}
```

**Get the current user**

```graphql
query {
  me {
    id
    username
    createdAt
  }
}
```

Returns `null` if you're not authenticated.

### Mutations

All mutations below require a valid Bearer token.

**Create a link**

```graphql
mutation {
  createLink(
    title: "Some title"
    url: "https://example.com"
    description: "Optional"
  ) {
    id
    title
  }
}
```

**Update a link** (only your own)

```graphql
mutation {
  updateLink(linkId: "some-uuid", title: "Updated title") {
    id
    title
  }
}
```

**Delete a link** (only your own)

```graphql
mutation {
  deleteLink(linkId: "some-uuid") {
    id
  }
}
```

**Vote on a link** (you can't vote on your own)

```graphql
mutation {
  vote(linkId: "some-uuid", value: UP)
}
```

Value is either `UP` or `DOWN`. Voting again on the same link overwrites your previous vote.

**Add a comment**

```graphql
mutation {
  addComment(linkId: "some-uuid", text: "Great link") {
    id
    text
  }
}
```

**Update a comment** (only your own)

```graphql
mutation {
  updateComment(commentId: "some-uuid", text: "Edited text") {
    id
    text
  }
}
```

**Delete a comment** (only your own)

```graphql
mutation {
  deleteComment(commentId: "some-uuid") {
    id
  }
}
```
