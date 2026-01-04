export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}
export interface Link {
  id: string;
  title: string;
  url: string;
  description?: string | null;
  createdAt: string;
  voteScore: number;
  hotScore: number;
}

export interface Vote {
  id: string;
  linkId: string;
  value: 1 | -1;
  voterId: string;
}

export interface Comment {
  id: string;
  linkId: string;
  text: string;
  createdAt: string;
}
