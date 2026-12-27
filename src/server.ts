
import app from "./app.js";
import { prisma } from "./config/db.js";

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log("Database connected successfully");

    const server = app.listen(PORT, () => {
      console.log(`TaskFlow API running on port ${PORT}`);
    });

    const shutdown = () => {
      setTimeout(() => process.exit(1), 10_000).unref();
      server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
      });
    };
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
