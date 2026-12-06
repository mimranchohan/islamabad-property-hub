import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity-logger";
import { sanitizeString, safeFloat, safeInt, requireAuth } from "@/lib/security";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;

  const { id } = await params;
  if (!id || typeof id !== "string") return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const isEditMode = new URL(req.url).searchParams.get("edit") === "1";

  const property = await prisma.property.findFirst({
    where: { id, deletedAt: null },
    include: { agent: { select: { id: true, name: true, phone: true, email: true, agencyName: true, website: true } } },
  });

  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Prevent competing agents from fetching other agents' contact details
  const canSeeContact = user.role === "ADMIN" || property.agentId === user.id;
  const safeProperty = canSeeContact
    ? property
    : { ...property, agent: { name: property.agent.name, agencyName: property.agent.agencyName } };

  // Only log view & increment viewCount when viewed by someone else (not owner opening edit form)
  if (!isEditMode && property.agentId !== user.id) {
    await Promise.all([
      logActivity({
        agentId: user.id!,
        actionType: "VIEW_PROPERTY",
        propertyId: id,
        metadata: { propertyTitle: property.title },
      }),
      prisma.property.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      }).catch((e) => console.error("View count increment failed", e)),
    ]);
  }

  return NextResponse.json(safeProperty);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;

  const { id } = await params;
  if (!id || typeof id !== "string") return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const property = await prisma.property.findFirst({ where: { id, deletedAt: null } });

  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && property.agentId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  // ✅ SECURITY FIX: Whitelist only allowed fields — no mass assignment
  const allowedFields = [
    "title", "description", "propertyType", "purpose", "price", "priceUnit",
    "areaSize", "areaUnit", "bedrooms", "bathrooms", "floors", "kitchens",
    "sector", "block", "streetNo", "fullAddress", "latitude", "longitude",
    "images", "features", "furnishStatus", "status",
  ];

  const updateData: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (!(field in body)) continue;
    const val = body[field];
    if (["title", "sector", "block", "streetNo", "fullAddress", "furnishStatus", "priceUnit", "areaUnit", "status", "propertyType", "purpose"].includes(field)) {
      const cleaned = sanitizeString(val, 500);
      if (field === "areaUnit" && cleaned === "SQ_FT") {
        updateData[field] = "SQFT";
      } else {
        updateData[field] = cleaned;
      }
    } else if (field === "description") {
      updateData[field] = sanitizeString(val, 5000);
    } else if (["price", "areaSize", "latitude", "longitude"].includes(field)) {
      const n = safeFloat(val);
      if (n !== null) updateData[field] = n;
    } else if (["bedrooms", "bathrooms", "floors", "kitchens"].includes(field)) {
      const n = safeInt(val);
      updateData[field] = n;
    } else if (field === "images" || field === "features") {
      if (Array.isArray(val)) {
        updateData[field] = JSON.stringify(val.map((v) => sanitizeString(v, 100)).filter(Boolean));
      } else if (typeof val === "string") {
        updateData[field] = val;
      }
    }
  }

  if (updateData.status && !["ACTIVE", "INACTIVE", "SOLD", "RENTED"].includes(String(updateData.status))) {
    delete updateData.status;
  }

  const [updated] = await Promise.all([
    prisma.property.update({ where: { id }, data: updateData }),
    logActivity({
      agentId: user.id!,
      actionType: "EDIT_PROPERTY",
      propertyId: id,
      metadata: { changes: Object.keys(updateData) },
    }),
  ]);

  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireAuth();
  if (user instanceof NextResponse) return user;

  const { id } = await params;
  if (!id || typeof id !== "string") return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const property = await prisma.property.findFirst({ where: { id, deletedAt: null } });

  if (!property) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (user.role !== "ADMIN" && property.agentId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await Promise.all([
    logActivity({
      agentId: user.id!,
      actionType: "DELETE_PROPERTY",
      metadata: { propertyId: id, propertyTitle: property.title },
    }),
    prisma.$transaction([
      prisma.activityLog.updateMany({ where: { propertyId: id }, data: { propertyId: null } }),
      prisma.property.delete({ where: { id } }),
    ]),
  ]);

  return NextResponse.json({ success: true });
}
