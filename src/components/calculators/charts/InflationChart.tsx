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

function formatGBP(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function formatGBP0(n: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

interface InflationChartProps {
  chartData: Array<{ year: number; purchasingPower: number; original: number }>;
  inflationRate: number;
  amount: number;
  futurePurchasingPower: number;
  years: number;
}

export function InflationChart({
  chartData,
  inflationRate,
  amount,
  futurePurchasingPower,
  years,
}: InflationChartProps) {
  return (
    <>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="year"
              tickFormatter={(v) => `Yr ${v}`}
              tick={{ fontSize: 11, fill: 'var(--color-text-[var(--color-text-secondary)])' }}
            />
            <YAxis
              tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 11, fill: 'var(--color-text-[var(--color-text-secondary)])' }}
              width={55}
            />
            <Tooltip
              formatter={(value: number) => formatGBP(value)}
              labelFormatter={(label) => `Year ${label}`}
              contentStyle={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Line
              type="monotone"
              dataKey="purchasingPower"
              name="Purchasing Power"
              stroke="var(--color-primary)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="original"
              name="Original Amount"
              stroke="var(--color-text-[var(--color-text-secondary)])"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-[var(--color-text-secondary)]">
        At {inflationRate}% annual inflation, your {formatGBP0(amount)} will have the purchasing power of {formatGBP0(Math.round(futurePurchasingPower))} in {years} years.
      </p>
    </>
  );
}
