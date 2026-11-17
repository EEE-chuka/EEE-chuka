
import "dotenv/config";

import app from "./app";
import { prisma } from "./lib/prisma";

import {
  ensureDefaultSettings,
} from "./modules/settings/settings.service";

const PORT = Number(process.env.PORT) || 5000;

let server: ReturnType<typeof app.listen> | null = null;
let shuttingDown = false;

// ============================================================
// START SERVER
// ============================================================

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Connected to PostgreSQL");

    await ensureDefaultSettings();

    console.log("Default system settings initialized");

    server = app.listen(PORT, "0.0.0.0", () => {
      console.log(
        `Engineering Hub API running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Failed to initialize the server:",
      error
    );

    await prisma.$disconnect().catch(() => undefined);

    process.exit(1);
  }
}

// ============================================================
// GRACEFUL SHUTDOWN
// ============================================================

async function shutdown(signal: string) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`Received ${signal}. Shutting down API...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    await prisma.$disconnect();

    console.log(
      "Engineering Hub API shut down successfully."
    );

    process.exit(0);
  } catch (error) {
    console.error("API shutdown error:", error);
    process.exit(1);
  }
}

// ============================================================
// PROCESS SIGNALS
// ============================================================

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

// ============================================================
// INITIALIZE
// ============================================================

void startServer();

