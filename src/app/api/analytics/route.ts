import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  try {
    const [
      totalVehicles,
      avgBid,
      makeDistribution,
      damageDistribution,
      stateDistribution,
      yearDistribution,
      recentImports,
      priceRanges,
      bodyStyleDistribution,
    ] = await Promise.all([
      // Total count
      prisma.vehicle.count(),

      // Average bid
      prisma.vehicle.aggregate({
        _avg: { currentBid: true },
        _min: { currentBid: true },
        _max: { currentBid: true },
        _count: { currentBid: true },
        where: { currentBid: { not: null, gt: 0 } },
      }),

      // Top makes
      prisma.vehicle.groupBy({
        by: ["make"],
        _count: { make: true },
        _avg: { currentBid: true },
        orderBy: { _count: { make: "desc" } },
        take: 15,
      }),

      // Damage types
      prisma.vehicle.groupBy({
        by: ["damageType"],
        _count: { damageType: true },
        where: { damageType: { not: null } },
        orderBy: { _count: { damageType: "desc" } },
        take: 10,
      }),

      // States
      prisma.vehicle.groupBy({
        by: ["locationState"],
        _count: { locationState: true },
        _avg: { currentBid: true },
        where: { locationState: { not: null } },
        orderBy: { _count: { locationState: "desc" } },
        take: 15,
      }),

      // Years
      prisma.vehicle.groupBy({
        by: ["year"],
        _count: { year: true },
        _avg: { currentBid: true },
        where: { year: { not: null, gte: 2000 } },
        orderBy: { year: "desc" },
        take: 25,
      }),

      // Recent imports
      prisma.importLog.findMany({
        orderBy: { startedAt: "desc" },
        take: 10,
      }),

      // Price ranges
      Promise.all([
        prisma.vehicle.count({ where: { currentBid: { gt: 0, lte: 1000 } } }),
        prisma.vehicle.count({ where: { currentBid: { gt: 1000, lte: 5000 } } }),
        prisma.vehicle.count({ where: { currentBid: { gt: 5000, lte: 10000 } } }),
        prisma.vehicle.count({ where: { currentBid: { gt: 10000, lte: 25000 } } }),
        prisma.vehicle.count({ where: { currentBid: { gt: 25000, lte: 50000 } } }),
        prisma.vehicle.count({ where: { currentBid: { gt: 50000 } } }),
        prisma.vehicle.count({ where: { OR: [{ currentBid: null }, { currentBid: 0 }] } }),
      ]),

      // Body styles
      prisma.vehicle.groupBy({
        by: ["bodyStyle"],
        _count: { bodyStyle: true },
        where: { bodyStyle: { not: null } },
        orderBy: { _count: { bodyStyle: "desc" } },
        take: 10,
      }),
    ]);

    return NextResponse.json({
      overview: {
        totalVehicles,
        avgBid: avgBid._avg.currentBid ? Number(avgBid._avg.currentBid) : null,
        minBid: avgBid._min.currentBid ? Number(avgBid._min.currentBid) : null,
        maxBid: avgBid._max.currentBid ? Number(avgBid._max.currentBid) : null,
        vehiclesWithBids: avgBid._count.currentBid,
      },
      makes: makeDistribution.map((m) => ({
        name: m.make,
        count: m._count.make,
        avgBid: m._avg.currentBid ? Number(m._avg.currentBid) : null,
      })),
      damage: damageDistribution.map((d) => ({
        type: d.damageType,
        count: d._count.damageType,
      })),
      states: stateDistribution.map((s) => ({
        state: s.locationState,
        count: s._count.locationState,
        avgBid: s._avg.currentBid ? Number(s._avg.currentBid) : null,
      })),
      years: yearDistribution.map((y) => ({
        year: y.year,
        count: y._count.year,
        avgBid: y._avg.currentBid ? Number(y._avg.currentBid) : null,
      })),
      priceRanges: [
        { range: "$0-$1K", count: priceRanges[0] },
        { range: "$1K-$5K", count: priceRanges[1] },
        { range: "$5K-$10K", count: priceRanges[2] },
        { range: "$10K-$25K", count: priceRanges[3] },
        { range: "$25K-$50K", count: priceRanges[4] },
        { range: "$50K+", count: priceRanges[5] },
        { range: "No bid", count: priceRanges[6] },
      ],
      bodyStyles: bodyStyleDistribution.map((b) => ({
        style: b.bodyStyle,
        count: b._count.bodyStyle,
      })),
      recentImports: recentImports.map((i) => ({
        id: i.id,
        source: i.source,
        filename: i.filename,
        recordCount: i.recordCount,
        newRecords: i.newRecords,
        updatedRecords: i.updatedRecords,
        status: i.status,
        startedAt: i.startedAt,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load analytics", details: String(error) },
      { status: 500 }
    );
  }
}
