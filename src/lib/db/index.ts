import "server-only";

// CONNECT YOUR DATABASE HERE
import { localReviews } from "./adapters/local-json.ts";
import { postgresReviews } from "./adapters/postgres.ts";

export const reviewDatabaseProvider = process.env.DB_PROVIDER || "local";
export const reviewRepo = reviewDatabaseProvider === "local" ? localReviews : postgresReviews;
