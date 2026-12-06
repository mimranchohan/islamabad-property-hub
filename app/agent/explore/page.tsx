export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ISLAMABAD_SECTORS } from "@/lib/sectors-data";
import ExploreClient, { ExploreProperty, SectorOption } from "./ExploreClient";

export default async function ExplorePage() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id) redirect("/login");

  const limit = 30;
  const where = user.role === "AGENT" ? { deletedAt: null, status: "ACTIVE" } : { deletedAt: null };
  const agentSelect = user.role === "ADMIN"
    ? { name: true, phone: true, email: true, agencyName: true, website: true }
    : { name: true, agencyName: true };

  const [rawProperties, dbSectors] = await Promise.all([
    prisma.property.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit + 1,
      select: {
        id: true,
        title: true,
        propertyType: true,
        purpose: true,
        price: true,
        priceUnit: true,
        areaSize: true,
        areaUnit: true,
        bedrooms: true,
        bathrooms: true,
        sector: true,
        block: true,
        status: true,
        fullAddress: true,
        features: true,
        furnishStatus: true,
        description: true,
        createdAt: true,
        agent: { select: agentSelect },
      },
    }),
    prisma.sector.findMany({
      where: { isActive: true },
      select: { id: true, name: true, zone: true },
      orderBy: [{ zone: "asc" }, { name: "asc" }],
    }),
  ]);

  const hasMore = rawProperties.length > limit;
  const slice = hasMore ? rawProperties.slice(0, -1) : rawProperties;
  const nextCursor = hasMore ? slice[slice.length - 1].id : null;

  const initialProperties: ExploreProperty[] = slice.map((p) => ({
    ...p,
    createdAt: p.createdAt.toISOString(),
  }));

  const initialSectors: SectorOption[] = dbSectors.length > 0 ? dbSectors : ISLAMABAD_SECTORS;

  return (
    <ExploreClient
      initialProperties={initialProperties}
      initialHasMore={hasMore}
      initialNextCursor={nextCursor}
      initialSectors={initialSectors}
    />
  );
}
