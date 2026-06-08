"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { formatCurrency } from "@/lib/numberFormat";

export interface AmortizationEntry {
  month: number;
  principal: number;
  interest: number;
  balance: number;
  totalPrincipal: number;
  totalInterest: number;
}

interface AmortizationChartProps {
  entries: AmortizationEntry[];
  showTotal?: boolean;
  height?: number;
  principalColor?: string;
  interestColor?: string;
}

const DEFAULT_PRINCIPAL = "var(--color-primary)";
const DEFAULT_INTEREST = "var(--color-chart-ss)";

export function AmortizationChart({
  entries,
  showTotal = true,
  height = 320,
  principalColor = DEFAULT_PRINCIPAL,
  interestColor = DEFAULT_INTEREST,
}: AmortizationChartProps) {
  if (!entries || entries.length === 0) return null;

  // Thin out labels to avoid crowding — every Nth month
  const step = Math.max(1, Math.floor(entries.length / 8));
  const tickFormatter = (month: number) => {
    if (month === 1 || month === entries.length) return `M${month}`;
    return month % step === 0 ? `M${month}` : "";
  };

  const tooltipFormatter = (value: number, name: string) => {
    const label = name === "principal" ? "Principal" : name === "interest" ? "Interest" : name;
    return [formatCurrency(Math.round(value)), label];
  };

  const tooltipLabelFormatter = (month: number) => {
    const entry = entries[month - 1];
    if (!entry) return `Month ${month}`;
    return `Month ${month} — ${formatCurrency(Math.round(entry.balance))} remaining`;
  };

  
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">
        Amortization Schedule
      </p>

      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={entries}
            margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
          >
            <defs>
              <linearGradient id="gradientPrincipal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={principalColor} stopOpacity={0.4} />
                <stop offset="95%" stopColor={principalColor} stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="gradientInterest" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={interestColor} stopOpacity={0.4} />
                <stop offset="95%" stopColor={interestColor} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border)"
              strokeOpacity={0.5}
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tickFormatter={tickFormatter}
              tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
              interval={0}
            />
            <YAxis
              tickFormatter={(v) => `£${(v / 1000).toFixed(0)}k`}
              tick={{ fontSize: 10, fill: "var(--color-text-secondary)" }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <Tooltip
              formatter={tooltipFormatter}
              labelFormatter={tooltipLabelFormatter}
              contentStyle={{
                backgroundColor: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "10px",
                fontSize: "12px",
                boxShadow: "var(--shadow-card)",
              }}
              itemStyle={{ color: "var(--color-text-primary)" }}
            />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
            />
                        <Area
              type="monotone"
              dataKey="interest"
              name="Interest"
              stroke={interestColor}
              strokeWidth={2}
              fill="url(#gradientInterest)"
              animationDuration={600}
            />
            <Area
              type="monotone"
              dataKey="principal"
              name="Principal"
              stroke={principalColor}
              strokeWidth={2}
              fill="url(#gradientPrincipal)"
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {showTotal && entries.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-[var(--color-primary)]/10 pt-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: principalColor }} />
              <span className="text-xs text-[var(--color-text-secondary)]">Principal</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: interestColor }} />
              <span className="text-xs text-[var(--color-text-secondary)]">Interest</span>
            </div>
          </div>
          <div className="flex gap-3 text-xs tabular-nums">
            <span className="font-semibold text-[var(--color-text-primary)]">
              {formatCurrency(Math.round(entries[entries.length - 1]?.totalPrincipal))}
            </span>
            <span className="text-[var(--color-text-secondary)]">vs</span>
            <span className="font-semibold text-[var(--color-warning)]">
              {formatCurrency(Math.round(entries[entries.length - 1]?.totalInterest))}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}