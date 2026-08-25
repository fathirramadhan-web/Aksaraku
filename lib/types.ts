export interface Poem {
  id: string;
  title: string;
  body: string;
  tags: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  poemId: string;
  author: string;
  authorId?: string | null;
  body: string;
  createdAt: string;
  approved: boolean;
}

export type Likes = Record<string, number>;

export interface SiteSettings {
  siteName: string;
  tagline: string;
  bio: string;
}

export interface StoredAuth {
  username: string;
  salt: string;
  hash: string;
}

export interface Reader {
  id: string;
  name: string;
  username: string;
  salt: string;
  hash: string;
  googleId?: string;
  role?: 'admin' | 'reader';
  createdAt: string;
}
