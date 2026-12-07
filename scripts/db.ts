import pg from "pg";
import { CatalogDatabaseError, databaseOptions } from "../src/lib/db/config.ts";
import { migrateCatalog, seedCatalog } from "./catalog-setup.ts";

const operation = process.argv[2];
if (operation !== "migrate" && operation !== "seed") {
  console.error("Expected migrate or seed.");
  process.exitCode = 1;
} else {
  let client: pg.Client | undefined;
  try {
    client = new pg.Client(databaseOptions("DATABASE_ADMIN_URL"));
    await client.connect();
    await (operation === "migrate" ? migrateCatalog(client) : seedCatalog(client));
    console.log(`Catalog ${operation} completed.`);
  } catch (error) {
    // Driver errors can include connection details. Keep CLI output generic.
    console.error(error instanceof CatalogDatabaseError
      ? error.message
      : `Catalog ${operation} failed. Check local database access and migration state.`);
    process.exitCode = 1;
  } finally {
    await client?.end();
  }
}
