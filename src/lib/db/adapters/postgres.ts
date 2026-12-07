import "server-only";

// CONNECT YOUR DATABASE HERE
import type { ReviewRepository } from "../types.ts";

function disconnected(): never {
  throw new Error("The reviews PostgreSQL adapter needs to be connected.");
}

export const postgresReviews: ReviewRepository = {
  async list() { return disconnected(); }, // TODO: Filter, sort and paginate the reviews table.
  async getById() { return disconnected(); }, // TODO: Fetch one review.
  async create() { return disconnected(); }, // TODO: Insert and return the review, honoring migration identity.
  async update() { return disconnected(); }, // TODO: Update and return one review.
  async remove() { return disconnected(); }, // TODO: Delete one review.
  async setPublished() { return disconnected(); }, // TODO: Update the selected reviews atomically.
  async reorder() { return disconnected(); }, // TODO: Update sort orders atomically.
};
