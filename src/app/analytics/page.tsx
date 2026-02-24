"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Analytics {
  overview: {
    totalVehicles: number;
    avgBid: number | null;
    minBid: number | null;
    maxBid: number | null;
    vehiclesWithBids: number;
  };
  makes: { name: string; count: number; avgBid: number | null }[];
  damage: { type: string; count: number }[];
  states: { state: string; count: number; avgBid: number | null }[];
  years: { year: number; count: number; avgBid: number | null }[];
  priceRanges: { range: string; count: number }[];
  bodyStyles: { style: string; count: number }[];
  recentImports: {
    id: string;
    source: string;
    filename: string | null;
    recordCount: number;
    newRecords: number;
    status: string;
    startedAt: string;
  }[];
}

function formatCurrency(n: number | null): string {
  if (n === null) return "N/A";
  return "$" + n.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function Bar({
  value,
  max,
  label,
  detail,
  color = "bg-blue-500",
}: {
  value: number;
  max: number;
  label: string;
  detail?: string;
  color?: string;
}) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-3 py-1">
      <span className="w-32 text-sm text-gray-400 truncate text-right">{label}</span>
      <div className="flex-1 h-6 bg-gray-800 rounded overflow-hidden relative">
        <div
          className={`h-full ${color} rounded transition-all`}
          style={{ width: `${Math.max(pct, 0.5)}%` }}
        />
        <span className="absolute right-2 top-0 h-full flex items-center text-xs text-gray-300">
          {value.toLocaleString()}
          {detail && <span className="text-gray-500 ml-2">{detail}</span>}
        </span>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <p className="text-gray-400 text-xl animate-pulse">Loading analytics...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-xl mb-4">No data available</p>
          <p className="text-gray-600">Import some vehicle data first via Admin → CSV Import</p>
        </div>
      </div>
    );
  }

  const { overview, makes, damage, states, years, priceRanges, bodyStyles, recentImports } = data;
  const maxMake = Math.max(...makes.map((m) => m.count), 1);
  const maxDamage = Math.max(...damage.map((d) => d.count), 1);
  const maxState = Math.max(...states.map((s) => s.count), 1);
  const maxYear = Math.max(...years.map((y) => y.count), 1);
  const maxPrice = Math.max(...priceRanges.map((p) => p.count), 1);
  const maxBody = Math.max(...bodyStyles.map((b) => b.count), 1);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">📊 Market Analytics</h1>
            <p className="text-gray-500 text-sm">Auction vehicle market overview</p>
          </div>
          <nav className="flex gap-4 text-sm">
            <Link href="/" className="text-gray-400 hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/search" className="text-gray-400 hover:text-white transition-colors">
              Search
            </Link>
            <Link href="/admin" className="text-gray-400 hover:text-white transition-colors">
              Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Overview cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 uppercase">Total Vehicles</p>
            <p className="text-3xl font-bold text-white">{overview.totalVehicles.toLocaleString()}</p>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 uppercase">Avg Bid</p>
            <p className="text-3xl font-bold text-green-400">{formatCurrency(overview.avgBid)}</p>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 uppercase">Min Bid</p>
            <p className="text-3xl font-bold text-blue-400">{formatCurrency(overview.minBid)}</p>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 uppercase">Max Bid</p>
            <p className="text-3xl font-bold text-purple-400">{formatCurrency(overview.maxBid)}</p>
          </div>
          <div className="bg-gray-900 rounded-xl border border-gray-800 p-4">
            <p className="text-xs text-gray-500 uppercase">With Bids</p>
            <p className="text-3xl font-bold text-yellow-400">{overview.vehiclesWithBids.toLocaleString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Makes */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">🚗 Top Makes</h2>
            {makes.map((m) => (
              <Bar
                key={m.name}
                label={m.name}
                value={m.count}
                max={maxMake}
                detail={m.avgBid ? `avg ${formatCurrency(m.avgBid)}` : undefined}
                color="bg-blue-500"
              />
            ))}
          </section>

          {/* Price Distribution */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">💰 Price Distribution</h2>
            {priceRanges.map((p) => (
              <Bar
                key={p.range}
                label={p.range}
                value={p.count}
                max={maxPrice}
                color="bg-green-500"
              />
            ))}
          </section>

          {/* Damage Types */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">💥 Damage Types</h2>
            {damage.map((d) => (
              <Bar
                key={d.type}
                label={d.type || "Unknown"}
                value={d.count}
                max={maxDamage}
                color="bg-red-500"
              />
            ))}
          </section>

          {/* States */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">📍 Top States</h2>
            {states.map((s) => (
              <Bar
                key={s.state}
                label={s.state || "Unknown"}
                value={s.count}
                max={maxState}
                detail={s.avgBid ? `avg ${formatCurrency(s.avgBid)}` : undefined}
                color="bg-cyan-500"
              />
            ))}
          </section>

          {/* Years */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">📅 Model Years</h2>
            {years.map((y) => (
              <Bar
                key={y.year}
                label={String(y.year)}
                value={y.count}
                max={maxYear}
                detail={y.avgBid ? `avg ${formatCurrency(y.avgBid)}` : undefined}
                color="bg-amber-500"
              />
            ))}
          </section>

          {/* Body Styles */}
          <section className="bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">🚙 Body Styles</h2>
            {bodyStyles.map((b) => (
              <Bar
                key={b.style}
                label={b.style || "Unknown"}
                value={b.count}
                max={maxBody}
                color="bg-purple-500"
              />
            ))}
          </section>
        </div>

        {/* Import History */}
        {recentImports.length > 0 && (
          <section className="mt-8 bg-gray-900 rounded-xl border border-gray-800 p-5">
            <h2 className="text-lg font-semibold mb-4">📥 Recent Imports</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-gray-500 text-left">
                    <th className="pb-2">Date</th>
                    <th className="pb-2">Source</th>
                    <th className="pb-2">File</th>
                    <th className="pb-2">Records</th>
                    <th className="pb-2">New</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentImports.map((imp) => (
                    <tr key={imp.id} className="border-t border-gray-800">
                      <td className="py-2 text-gray-400">
                        {new Date(imp.startedAt).toLocaleDateString()}
                      </td>
                      <td className="py-2">{imp.source}</td>
                      <td className="py-2 text-gray-400">{imp.filename || "—"}</td>
                      <td className="py-2">{imp.recordCount}</td>
                      <td className="py-2 text-green-400">{imp.newRecords}</td>
                      <td className="py-2">
                        <span
                          className={`px-2 py-0.5 rounded text-xs ${
                            imp.status === "success"
                              ? "bg-green-900 text-green-300"
                              : imp.status === "partial"
                              ? "bg-yellow-900 text-yellow-300"
                              : "bg-red-900 text-red-300"
                          }`}
                        >
                          {imp.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
