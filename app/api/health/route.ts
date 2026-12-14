import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      { ok: true, db: "connected", timestamp: new Date().toISOString() },
      { status: 200 }
    );
  } catch (err) {
    console.error("Healthcheck failed:", err);
    return NextResponse.json(
      { ok: false, db: "unreachable", timestamp: new Date().toISOString() },
      { status: 503 }
    );
  }
}
