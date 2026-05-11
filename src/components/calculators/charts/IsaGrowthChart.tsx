"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatGBP } from "@/lib/uk-tax-engine";

interface IsaGrowthChartProps {
  data: Array<{
    year: number;
    contributions: number;
    growth: number;
    total: number;
    doubleTotal: number;
    halfTotal: number;
    maxTotal: number;
  }>;
}

export function IsaGrowthChart({ data }: IsaGrowthChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="year"
          tickFormatter={(v) => `Yr ${v}`}
          tick={{ fontSize: 11, fill: '#6b7280' }}
        />
        <YAxis
          tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
          tick={{ fontSize: 11, fill: '#6b7280' }}
          width={50}
        />
        <Tooltip
          formatter={(value: number) => formatGBP(value)}
          labelFormatter={(label) => `Year ${label}`}
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Bar dataKey="halfTotal" name="Half Contrib" fill="#f59e0b" radius={[4, 4, 0, 0]} />
        <Bar dataKey="total" name="Current" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
        <Bar dataKey="doubleTotal" name="Double" fill="#10b981" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
