
import "dotenv/config";
import app from "./app";
import { prisma } from "./lib/prisma";
import { ensureDefaultSettings } from "./modules/settings/settings.service";

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Connected to PostgreSQL");

    await ensureDefaultSettings();

    console.log("Default system settings initialized");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Engineering Hub API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to initialize the server:", error);

    await prisma.$disconnect().catch(() => undefined);

    process.exit(1);
  }
}

void startServer();
