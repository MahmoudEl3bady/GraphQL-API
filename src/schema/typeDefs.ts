export const typeDefs = `
  type User {
    id: ID!
    username: String!
    createdAt: String!
  }

  type Link {
    id: ID!
    title: String!
    url: String!
    description: String
    createdAt: String!

    author: User!

    voteScore: Int!
    hotScore: Float!

    comments: [Comment!]!
  }

  type Comment {
    id: ID!
    text: String!
    createdAt: String!
    author: User!
  }

  enum VoteValue {
    UP
    DOWN
  }

  enum LinkSort {
    HOT
    NEW
  }

  type Query {
    healthz: Boolean!

    links(
      sort: LinkSort = HOT
      limit: Int = 20
      offset: Int = 0
    ): [Link!]!

    link(id: ID!): Link
    
    foundLinks (
      title: String!
    ): [Link!]!
    
    me: User
  }

  type Mutation {
    createLink(
      title: String!
      url: String!
      description: String
    ): Link!

    updateLink(
    linkId: ID!
    title:String
    url: String
    description: String
    ): Link!


    deleteLink(
    linkId: ID!
    ): Link!
    
    deleteComment(
      commentId: ID! 
    ): Comment!

    updateComment(
    commentId: ID!
    text: String!  
    ): Comment!
    
    vote(
      linkId: ID!
      value: VoteValue!
    ): Boolean!

    addComment(
      linkId: ID!
      text: String!
    ): Comment!
  
  }
`;
