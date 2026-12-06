import "server-only";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  // RUNTIME must use the TRANSACTION pooler (port 6543, ?pgbouncer=true) via
  // DATABASE_URL — it is built for serverless (many short-lived connections).
  // DIRECT_URL is the SESSION pooler (port 5432) capped at 15 clients; using it
  // in serverless exhausts the pool → EMAXCONNSESSION. Keep DIRECT_URL for
  // migrations/seed only.
  const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL!;
  // Use up to 5 pooled connections over Supabase Transaction Pooler (port 6543)
  // so Promise.all queries run in parallel instead of serializing behind max: 1.
  const adapter = new PrismaPg({ connectionString, max: 5 });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
