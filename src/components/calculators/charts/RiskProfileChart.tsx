"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/numberFormat";

interface RiskProfileChartProps {
  data: { year: number; conservative: number; recommended: number; aggressive: number }[];
}

export function RiskProfileChart({ data }: RiskProfileChartProps) {
  return (
    <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-6">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium mb-4">
        30-Year Portfolio Projection
      </p>
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-primary)" strokeOpacity={0.08} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12, fill: "var(--color-text-[var(--color-text-secondary)])" }}
              tickLine={false}
              axisLine={{ stroke: "var(--color-primary)", strokeOpacity: 0.15 }}
              label={{
                value: "Years",
                position: "insideBottomRight",
                offset: -5,
                fontSize: 11,
                fill: "var(--color-text-[var(--color-text-secondary)])",
              }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "var(--color-text-[var(--color-text-secondary)])" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) =>
                v >= 1_000_000
                  ? `$${(v / 1_000_000).toFixed(1)}M`
                  : v >= 1000
                  ? `$${(v / 1000).toFixed(0)}K`
                  : `$${v}`
              }
              width={58}
            />
            <Tooltip
              contentStyle={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-primary)",
                borderRadius: "8px",
                fontSize: 12,
                color: "var(--color-primary)",
              }}
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name.charAt(0).toUpperCase() + name.slice(1),
              ]}
              labelFormatter={(year: number) => `Year ${year}`}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: "var(--color-text-[var(--color-text-secondary)])" }}
            />
            <Line
              type="monotone"
              dataKey="conservative"
              stroke="var(--color-text-[var(--color-text-secondary)])"
              strokeWidth={2}
              dot={false}
              name="Conservative (40/60)"
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="recommended"
              stroke="var(--color-success)"
              strokeWidth={2.5}
              dot={false}
              name="Recommended"
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="aggressive"
              stroke="var(--color-error)"
              strokeWidth={2}
              strokeDasharray="5 3"
              dot={false}
              name="Aggressive (85/15)"
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[var(--color-text-secondary)] text-center mt-3">
        Projected at 7% annual return. Does not account for inflation or taxes.
      </p>
    </div>
  );
}
