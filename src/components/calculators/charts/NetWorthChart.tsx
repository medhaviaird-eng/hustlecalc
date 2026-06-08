"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { formatCurrency } from "@/lib/numberFormat";

interface BenchmarkEntry {
  label: string;
  value: number;
  bucket: string;
}

interface NetWorthChartProps {
  data: BenchmarkEntry[];
  netWorth: number;
}

export function NetWorthChart({ data, netWorth }: NetWorthChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
        barCategoryGap="30%"
      >
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-primary)" strokeOpacity={0.08} vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
          tickLine={false}
          axisLine={{ stroke: "var(--color-primary)", strokeOpacity: 0.15 }}
        />
        <YAxis
          tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) =>
            v >= 1_000_000
              ? `$${(v / 1_000_000).toFixed(0)}M`
              : v >= 1000
              ? `$${(v / 1000).toFixed(0)}K`
              : `$${v}`
          }
          width={55}
        />
        <Tooltip
          contentStyle={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-primary)",
            borderRadius: "8px",
            fontSize: 12,
            color: "var(--color-primary)",
          }}
          formatter={(value: number) => [formatCurrency(value), "Net Worth"]}
        />
        <ReferenceLine
          y={netWorth}
          stroke="var(--color-accent)"
          strokeWidth={2}
          strokeDasharray="5 3"
          label={{
            value: "You",
            position: "right",
            fontSize: 11,
            fill: "var(--color-accent)",
          }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry) => (
            <Cell
              key={entry.bucket}
              fill={
                entry.bucket === "median"
                  ? "var(--color-primary)"
                  : "var(--color-primary)"
              }
              fillOpacity={entry.bucket === "median" ? 1 : 0.5}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
