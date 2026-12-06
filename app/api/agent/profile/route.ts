import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { requireAuth, isValidPassword, sanitizeString, isValidEmail, invalidateAuthCache } from "@/lib/security";

// GET — fetch logged-in agent's own profile
export async function GET() {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: { id: true, name: true, phone: true, email: true, agencyName: true, website: true },
  });

  if (!profile) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(profile);
}

// PATCH — allow logged-in agent to change their own password (and optional agency/email/website)
export async function PATCH(req: NextRequest) {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { currentPassword, newPassword, agencyName, website, email } = body;

  const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!dbUser || dbUser.deletedAt) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const updateData: {
    password?: string;
    agencyName?: string | null;
    website?: string | null;
    email?: string | null;
  } = {};

  if (newPassword !== undefined && newPassword !== "") {
    if (!currentPassword || typeof currentPassword !== "string") {
      return NextResponse.json({ error: "Purana (current) password lazmi dalein" }, { status: 400 });
    }
    const valid = await bcrypt.compare(currentPassword, dbUser.password);
    if (!valid) {
      return NextResponse.json({ error: "Current password galat hai" }, { status: 400 });
    }
    const pwCheck = isValidPassword(newPassword);
    if (!pwCheck.ok) {
      return NextResponse.json({ error: pwCheck.error }, { status: 400 });
    }
    updateData.password = await bcrypt.hash(newPassword, 10);
  }

  if (agencyName !== undefined) {
    updateData.agencyName = sanitizeString(agencyName, 200) || null;
  }

  if (website !== undefined) {
    const cleanWebsite = sanitizeString(website, 200);
    if (cleanWebsite && !/^https?:\/\/.+/.test(cleanWebsite)) {
      return NextResponse.json({ error: "Website must start with http:// or https://" }, { status: 400 });
    }
    updateData.website = cleanWebsite || null;
  }

  if (email !== undefined) {
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!cleanEmail) {
      updateData.email = null;
    } else {
      if (!isValidEmail(cleanEmail)) {
        return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
      }
      const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (existing && existing.id !== user.id) {
        return NextResponse.json({ error: "Email already in use" }, { status: 409 });
      }
      updateData.email = cleanEmail;
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: updateData,
    select: { id: true, name: true, phone: true, email: true, agencyName: true, website: true },
  });

  invalidateAuthCache(user.id!);
  return NextResponse.json({ success: true, user: updated });
}
