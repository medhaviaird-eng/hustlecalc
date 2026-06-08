"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatGBP } from "@/lib/uk-tax-engine";

interface ProjectionEntry {
  year: number;
  gross: number;
  net: number;
  support: number;
}

interface Props {
  data: ProjectionEntry[];
}

export function ChildcareProjectionChart({ data }: Props) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
        <XAxis
          dataKey="year"
          tickFormatter={(v) => `Yr ${v}`}
          tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }}
        />
        <YAxis
          tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }}
          width={50}
        />
        <Tooltip
          formatter={(value: number) => formatGBP(value)}
          labelFormatter={(l) => `Year ${l}`}
          contentStyle={{
            backgroundColor: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: "8px",
            fontSize: "12px",
          }}
        />
        <Bar dataKey="gross" name="Gross Cost" fill="var(--color-primary)" radius={[2, 2, 0, 0]} />
        <Bar dataKey="net" name="Net Cost" fill="var(--color-success)" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
