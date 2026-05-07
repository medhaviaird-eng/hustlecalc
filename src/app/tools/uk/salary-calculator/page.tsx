import type { Metadata } from "next";
import { UkSalaryHourlyCalculator } from "@/components/calculators/UkSalaryHourlyCalculator";

export const metadata: Metadata = {
  title: "UK Salary Calculator — Real Hourly Rate — GrindStack",
  description:
    "Convert any UK annual salary into an hourly rate, monthly take-home, and weekly pay. Includes National Insurance and income tax deductions.",
};

export default function SalaryCalculatorPage() {
  return (
    <main className="max-w-[1100px] mx-auto px-6 py-12">
      <div className="mb-4">
        <span className="text-xs font-medium uppercase tracking-widest text-secondary">
          🇬🇧 United Kingdom
        </span>
      </div>
      <h1 className="font-serif text-4xl text-primary mb-4 leading-tight">
        UK Salary Calculator
      </h1>
      <p className="text-secondary text-base leading-relaxed max-w-2xl mb-10">
        See your exact hourly rate, monthly take-home, and weekly pay from any gross annual salary. Includes UK income tax and National Insurance deductions.
      </p>
      <div className="mb-16">
        <UkSalaryHourlyCalculator />
      </div>
    </main>
  );
}
