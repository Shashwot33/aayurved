import "server-only";

export type ReviewType = "video" | "text";

export type ReviewInput = {
  type: ReviewType;
  title: string | null;
  customerName: string | null;
  caption: string | null;
  body: string | null;
  rating: number | null;
  videoUrl: string | null;
  videoStorageKey: string | null;
  externalVideoUrl: string | null;
  posterUrl: string | null;
  posterStorageKey: string | null;
  durationSeconds: number | null;
  portrait: boolean;
  sortOrder: number;
  isPublished: boolean;
  consentConfirmed: boolean;
};

export type Review = ReviewInput & { id: string; createdAt: string; updatedAt: string };
export type ReviewQuery = {
  publishedOnly?: boolean;
  status?: "published" | "draft";
  type?: ReviewType;
  search?: string;
  limit?: number;
  offset?: number;
};

export interface ReviewRepository {
  list(opts: ReviewQuery): Promise<{ items: Review[]; total: number }>;
  getById(id: string): Promise<Review | null>;
  create(input: ReviewInput, identity?: Pick<Review, "id" | "createdAt" | "updatedAt">): Promise<Review>;
  update(id: string, patch: Partial<ReviewInput>): Promise<Review>;
  remove(id: string): Promise<void>;
  setPublished(ids: string[], published: boolean): Promise<void>;
  reorder(orderedIds: string[]): Promise<void>;
}
