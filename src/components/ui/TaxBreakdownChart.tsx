"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { formatGBP } from "@/lib/uk-tax-engine";

export interface TaxBreakdownData {
  incomeTax: number;
  nationalInsurance: number;
  studentLoan: number;
  pension: number;
  netAnnual: number;
}

interface TaxBreakdownChartProps {
  data: TaxBreakdownData;
  grossAnnual: number;
}

// Design system colors — uses CSS variables for dark mode support
const COLORS = {
  net: "var(--color-chart-net)",
  incomeTax: "var(--color-primary)",
  ni: "var(--color-chart-ni)",
  studentLoan: "var(--color-chart-ss)",
  pension: "var(--color-chart-pension)",
};

export function TaxBreakdownChart({ data, grossAnnual }: TaxBreakdownChartProps) {
  const { incomeTax, nationalInsurance, studentLoan, pension, netAnnual } = data;

  // Build slices — only include non-zero categories
  const slices = [
    { name: "Take-Home", value: netAnnual, color: COLORS.net },
    ...(incomeTax > 0 ? [{ name: "Income Tax", value: incomeTax, color: COLORS.incomeTax }] : []),
    ...(nationalInsurance > 0 ? [{ name: "National Insurance", value: nationalInsurance, color: COLORS.ni }] : []),
    ...(studentLoan > 0 ? [{ name: "Student Loan", value: studentLoan, color: COLORS.studentLoan }] : []),
    ...(pension > 0 ? [{ name: "Pension", value: pension, color: COLORS.pension }] : []),
  ];

  if (grossAnnual <= 0 || slices.length === 0) return null;

  const tooltipFormatter = (value: number) => [formatGBP(Math.round(value)), ""];

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
        Where Your Money Goes
      </p>

      {/* Donut chart */}
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
            >
              {slices.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={tooltipFormatter}
              contentStyle={{
                backgroundColor: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
                fontSize: "12px",
                color: "var(--color-text-primary)",
              }}
              itemStyle={{ color: "var(--color-text-primary)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex flex-col gap-1.5">
        {slices.map(({ name, value, color }) => {
          const pct = grossAnnual > 0 ? ((value / grossAnnual) * 100).toFixed(1) : "0.0";
          return (
            <div key={name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs text-[var(--color-text-secondary)]">{name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {formatGBP(Math.round(value))}
                </span>
                <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-10 text-right">
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}

        {/* Gross total divider */}
        <div className="border-t border-[var(--color-primary)]/10 pt-1.5 mt-1 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">Gross salary</span>
          <span className="text-xs font-bold text-[var(--color-text-primary)] tabular-nums">
            {formatGBP(grossAnnual)}
          </span>
        </div>
      </div>
    </div>
  );
}
