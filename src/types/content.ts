export type BlogPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  bodyMarkdown: string;
  readMinutes: number;
  tags: string[];
  sourceName: string;
  sourceUrl: string;
  license: string;
  imageCredit: string | null;
  publishedAt: string;
};

export type ReviewVideo = {
  id: string;
  title: string;
  firstName: string | null;
  caption: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  displayOrder: number;
  publishedAt: string;
};
