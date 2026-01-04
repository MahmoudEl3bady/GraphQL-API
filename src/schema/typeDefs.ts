export const typeDefs = `
  type User{
    id: ID!
    email: String!
    username: String!
    createdAt: String!
  }

  type Link {
    id: ID!
    title: String!
    url: String!
    description: String
    createdAt: String!
    voteScore: Int!
    hotScore: Float!
    votes: [Vote!]!
    comments: [Comment!]!
  }

  type Vote {
    id: ID!
    value: Int!
    voterId: String!
  }

  type Comment {
    id: ID!
    text: String!
    createdAt: String!
  }

  type Query {
    healthz: String
    links(sort: String = "hot"): [Link!]!
    link(id: ID!): Link
    user(username: String): User
  }

  type Mutation {
    createLink(title: String!, url: String!, description: String): Link!
    vote(linkId: ID!, value: Int!, voterId: String!): Link!
    addComment(linkId: ID!, text: String!): Comment!
    createUser(username: String!, email: String!) : User!  
  }

  
`;
