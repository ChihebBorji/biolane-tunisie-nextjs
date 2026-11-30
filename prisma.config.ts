import { defineConfig } from "prisma/config";
import { config } from "dotenv";

config({ path: ".env.local" });

const connection = process.env.DATABASE_URL;

if (connection) {
  const url = new URL(connection);

  if (
    url.protocol !== "postgresql:" ||
    url.hostname !== "127.0.0.1" ||
    url.port !== "5434" ||
    url.pathname !== "/biolane_dev" ||
    url.username !== "biolane_app"
  ) {
    throw new Error(
      "Prisma doit utiliser uniquement PostgreSQL Biolane local."
    );
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(connection
    ? { datasource: { url: connection } }
    : {}),
});