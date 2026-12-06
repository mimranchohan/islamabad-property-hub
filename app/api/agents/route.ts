import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sanitizeString, isValidEmail, isValidPassword, isValidPhone, requireAdmin } from "@/lib/security";

// GET - list all agents (admin only)
export async function GET() {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;

  try {
    const agents = await prisma.user.findMany({
      where: { role: "AGENT", deletedAt: null },
      select: {
        id: true, name: true, email: true, phone: true,
        agencyName: true, website: true, isActive: true, createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(agents);
  } catch (err) {
    console.error("Agents GET error:", err);
    return NextResponse.json({ error: "Failed to load agents" }, { status: 500 });
  }
}

// POST - create new agent (admin only)
export async function POST(req: NextRequest) {
  const user = await requireAdmin();
  if (user instanceof NextResponse) return user;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { name, email, phone, agencyName, website, password } = body;

  const cleanName = sanitizeString(name, 100);
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanAgency = sanitizeString(agencyName, 200);

  if (!cleanName) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  const phoneCheck = isValidPhone(phone);
  if (!phoneCheck.ok) return NextResponse.json({ error: phoneCheck.error }, { status: 400 });

  if (cleanEmail && !isValidEmail(cleanEmail)) {
    return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
  }

  const pwCheck = isValidPassword(password);
  if (!pwCheck.ok) return NextResponse.json({ error: pwCheck.error }, { status: 400 });

  // Validate website URL if provided
  const cleanWebsite = sanitizeString(website, 200);
  if (cleanWebsite && !/^https?:\/\/.+/.test(cleanWebsite)) {
    return NextResponse.json({ error: "Website must start with http:// or https://" }, { status: 400 });
  }

  const existingPhone = await prisma.user.findUnique({ where: { phone: phoneCheck.normalized } });
  if (existingPhone) return NextResponse.json({ error: "Mobile number already exists" }, { status: 409 });

  if (cleanEmail) {
    const existingEmail = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existingEmail) return NextResponse.json({ error: "Email already exists" }, { status: 409 });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const agent = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail || null,
        phone: phoneCheck.normalized,
        agencyName: cleanAgency || null,
        website: cleanWebsite || null,
        password: hashedPassword,
        role: "AGENT",
        isActive: false,
      },
    });
    return NextResponse.json({ id: agent.id, name: agent.name, phone: agent.phone, email: agent.email }, { status: 201 });
  } catch (err) {
    console.error("Agent POST error:", err);
    return NextResponse.json({ error: "Failed to create agent" }, { status: 500 });
  }
}
