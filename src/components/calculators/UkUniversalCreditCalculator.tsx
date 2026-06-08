"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { CalculatorShell } from "@/components/CalculatorShell";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";
import { CalculatorActions } from "@/components/CalculatorActions";
import { UNIVERSAL_CREDIT } from "@/lib/uk-tax-data";

// ─── UK Universal Credit Rates 2026/27 ───────────────────────────────────────
// All values from UNIVERSAL_CREDIT in uk-tax-data.ts (gov.uk, DWP April 2026)
// All values are monthly unless otherwise stated.

const CHILD_BIRTH_DATES = [
  { value: "before-april-2017", label: "Before 6 April 2017" },
  { value: "april-2017-or-after", label: "6 April 2017 or after" },
];

const CAPACITY_OPTIONS = [
  { value: "none", label: "No health condition or disability" },
  { value: "limited", label: "Limited capability for work" },
  { value: "severely-limited", label: "Severely limited capability for work" },
];

const CARER_OPTIONS = [
  { value: "no", label: "No" },
  { value: "yes", label: "Yes — I care for someone" },
];

type HouseholdType = "single-25-plus" | "single-18-24" | "couple-25-plus" | "couple-18-24";
type CapacityType = "none" | "limited" | "severely-limited";

interface Child {
  bornAfterApril2017: boolean;
  disabled: "none" | "lower" | "middle";
}

function calculateUC(params: {
  householdType: HouseholdType;
  children: Child[];
  rent: number;
  capacity: CapacityType;
  isCarer: boolean;
  monthlyEarnings: number;
  otherIncome: number;
}) {
  const { householdType, children, rent, capacity, isCarer, monthlyEarnings, otherIncome } = params;

  // Guard against invalid inputs
  const safeRent = Number.isFinite(rent) ? Math.max(0, rent) : 0;
  const safeEarnings = Number.isFinite(monthlyEarnings) ? Math.max(0, monthlyEarnings) : 0;
  const safeOtherIncome = Number.isFinite(otherIncome) ? Math.max(0, otherIncome) : 0;

  // 1. Standard allowance
  const standardAllowance = UNIVERSAL_CREDIT.standardAllowances[householdType] ?? 0;

  // 2. Child elements
  // gov.uk confirmed structure: basePerChild (303.94) + firstBornSupplement (47.94) for first child
  const firstChildAmount = UNIVERSAL_CREDIT.childElement.basePerChild + UNIVERSAL_CREDIT.childElement.firstBornSupplement;
  const subsequentChildAmount = UNIVERSAL_CREDIT.childElement.basePerChild;
  const childElements = children.reduce((sum, child, index) => {
    const baseChildAmount = index === 0 ? firstChildAmount : subsequentChildAmount;
    const disabledAmount = UNIVERSAL_CREDIT.disabledChildAddition[child.disabled as keyof typeof UNIVERSAL_CREDIT.disabledChildAddition] ?? 0;
    return sum + baseChildAmount + disabledAmount;
  }, 0);

  // 3. Carer element
  const carerElement = isCarer ? UNIVERSAL_CREDIT.carerElement : 0;

  // 4. Capacity for work element
  const capacityElement = capacity !== "none" ? (UNIVERSAL_CREDIT.capacityForWorkElement[capacity as keyof typeof UNIVERSAL_CREDIT.capacityForWorkElement] ?? 0) : 0;

  // 5. Housing element (eligible rent up to LHA rates — simplified)
  // Using national average caps; actual LHA varies by region and bedroom entitlement
  const housingElement = Math.min(safeRent, rentCappedByType(householdType, rent));

  // 6. Total UC before income tapers
  const totalBeforeIncome = standardAllowance + childElements + carerElement + capacityElement + housingElement;

  // 7. Work allowance (the amount of earnings that are ignored before taper applies)
  // Applies to those with children, disabled, or carer responsibilities
  const hasWorkAllowance = children.length > 0 || capacity !== "none" || isCarer;
  const workAllowance = hasWorkAllowance ? UNIVERSAL_CREDIT.workAllowance : 0;

  // 8. Calculate tapered income
  // First: subtract work allowance from earnings
  const earningsAfterWorkAllowance = Math.max(0, safeEarnings - workAllowance);
  // Then: apply 55% taper if work allowance applies, otherwise 100% taper (no disregard)
  const taperRate = workAllowance > 0 ? UNIVERSAL_CREDIT.taperRate : UNIVERSAL_CREDIT.noWorkAllowanceTaper;
  const taperAmount = earningsAfterWorkAllowance * taperRate;

  // 9. Other income reduces UC pound-for-pound (no taper)
  const totalIncomeReduction = taperAmount + safeOtherIncome;

  // 10. Final UC entitlement
  const ucEntitlement = Math.max(0, totalBeforeIncome - totalIncomeReduction);

  // 11. Calculate breakeven point (where UC drops to zero)
  // totalBeforeIncome = taperRate * (earnings - workAllowance) + otherIncome
  // Solving for earnings: earnings = (totalBeforeIncome - otherIncome) / taperRate + workAllowance
  // Guard: if income already exceeds totalBeforeIncome, breakeven is 0 or negative (UC never applies)
  const incomeExcess = totalBeforeIncome - safeOtherIncome;
  const breakevenEarnings = incomeExcess > 0
    ? workAllowance + incomeExcess / taperRate
    : 0;

  // 12. Build a monthly income profile at key earning points
  const monthlyProfile = buildMonthlyProfile(totalBeforeIncome, workAllowance, safeOtherIncome, ucEntitlement, breakevenEarnings);

  return {
    standardAllowance,
    childElements,
    carerElement,
    capacityElement,
    housingElement,
    totalBeforeIncome,
    workAllowance,
    taperRate,
    taperAmount,
    totalIncomeReduction,
    ucEntitlement,
    breakevenEarnings,
    monthlyProfile,
    earningsAfterWorkAllowance,
    hasWorkAllowance,
  };
}

function rentCappedByType(householdType: HouseholdType, rent: number): number {
  // LHA caps vary by local authority and bedroom entitlement; these are approximate national averages
  const cap = UNIVERSAL_CREDIT.lhaCaps[householdType] ?? 950;
  return Math.min(rent, cap);
}

function buildMonthlyProfile(
  totalBeforeIncome: number,
  workAllowance: number,
  otherIncome: number,
  ucAtCurrentEarnings: number,
  breakevenEarnings: number
) {
  // Show 5 points: £0 earnings, work allowance point, 50% of breakeven, current, and breakeven
  const points: { label: string; earnings: number; uc: number }[] = [];
  const addPoint = (label: string, earnings: number) => {
    const afterAllowance = Math.max(0, earnings - workAllowance);
    const taperRate = workAllowance > 0 ? UNIVERSAL_CREDIT.taperRate : UNIVERSAL_CREDIT.noWorkAllowanceTaper;
    const taper = afterAllowance * taperRate;
    const reduction = taper + otherIncome;
    const uc = Math.max(0, totalBeforeIncome - reduction);
    points.push({ label, earnings, uc });
  };

  addPoint("No earnings", 0);
  if (workAllowance > 0) {
    addPoint(`Work allowance\n(£${workAllowance}/mo)`, workAllowance);
  }
  if (breakevenEarnings > 0) {
    const midBreakeven = breakevenEarnings * 0.5;
    if (midBreakeven > workAllowance && midBreakeven !== workAllowance) {
      addPoint("50% to breakeven", midBreakeven);
    }
  }
  addPoint("Your earnings", Math.max(0, breakevenEarnings * 0.8)); // placeholder, updated in component

  return points;
}

function formatMonthlyProfile(
  points: { label: string; earnings: number; uc: number }[],
  currentEarnings: number,
  workAllowance: number,
  otherIncome: number,
  totalBeforeIncome: number
) {
  return points.map((point) => {
    if (point.label === "Your earnings") {
      const afterAllowance = Math.max(0, currentEarnings - workAllowance);
      const taperRate = workAllowance > 0 ? UNIVERSAL_CREDIT.taperRate : UNIVERSAL_CREDIT.noWorkAllowanceTaper;
      const taper = afterAllowance * taperRate;
      const reduction = taper + otherIncome;
      const uc = Math.max(0, totalBeforeIncome - reduction);
      return { ...point, earnings: currentEarnings, uc };
    }
    return point;
  });
}

export function UkUniversalCreditCalculator() {
  const [householdType, setHouseholdType] = useState<HouseholdType>("single-25-plus");
  const [rent, setRent] = useState(600);
  const [capacity, setCapacity] = useState<CapacityType>("none");
  const [isCarer, setIsCarer] = useState(false);
  const [monthlyEarnings, setMonthlyEarnings] = useState(0);
  const [otherIncome, setOtherIncome] = useState(0);
  const [children, setChildren] = useState<Child[]>([]);
  const [showChildren, setShowChildren] = useState(false);

  const isCouple = householdType.startsWith("couple");

  const result = useMemo(() => {
    return calculateUC({
      householdType,
      children,
      rent,
      capacity,
      isCarer,
      monthlyEarnings,
      otherIncome,
    });
  }, [householdType, children, rent, capacity, isCarer, monthlyEarnings, otherIncome]);

  const profilePoints = useMemo(() => {
    const pts = buildMonthlyProfile(
      result.totalBeforeIncome,
      result.workAllowance,
      otherIncome,
      result.ucEntitlement,
      result.breakevenEarnings
    );
    return formatMonthlyProfile(pts, monthlyEarnings, result.workAllowance, otherIncome, result.totalBeforeIncome);
  }, [result, monthlyEarnings, otherIncome]);

  function addChild() {
    setChildren((prev) => [
      ...prev,
      { bornAfterApril2017: true, disabled: "none" },
    ]);
  }

  function removeChild(index: number) {
    setChildren((prev) => prev.filter((_, i) => i !== index));
  }

  function updateChild(index: number, field: keyof Child, value: unknown) {
    setChildren((prev) =>
      prev.map((child, i) =>
        i === index ? { ...child, [field]: value } : child
      )
    );
  }

  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-warning)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="absolute top-4 right-4 w-2 h-2 bg-[var(--color-warning)]/30 rounded-full" />
      <div className="absolute bottom-4 right-12 w-1.5 h-1.5 bg-[var(--color-primary)]/20 rounded-full" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-warning)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Benefits</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">Universal Credit Calculator</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Estimate your UK UC entitlement and see how income affects your payments</p>
        </div>
      </div>
    </div>
  );

    const left = (
      <>
        <SelectField
          label="Your household"
          value={householdType}
          onChange={(e) => setHouseholdType(e.target.value as HouseholdType)}
          options={[
            { value: "single-25-plus", label: "Single, 25 or over" },
            { value: "single-18-24", label: "Single, 18–24" },
            { value: "couple-25-plus", label: "Couple, 25 or over" },
            { value: "couple-18-24", label: "Couple, 18–24" },
          ]}
        />

        <InputField
          label="Monthly rent / housing costs"
          prefix="£"
          value={rent.toString()}
          onChange={(v) => {
            const raw = v.replace(/[^0-9]/g, "");
            setRent(validateCurrency(Number(raw) || 0, 10000));
          }}
          helper="Enter your monthly rent or mortgage payment"
        />

        <SliderInput
          label="Monthly net earnings"
          value={monthlyEarnings}
          onChange={setMonthlyEarnings}
          min={0}
          max={4000}
          step={50}
          formatValue={(v) => `£${v.toLocaleString()}`}
          helper="After tax, National Insurance, and pension deductions"
        />

        <SliderInput
          label="Other monthly income"
          value={otherIncome}
          onChange={setOtherIncome}
          min={0}
          max={2000}
          step={25}
          formatValue={(v) => `£${v.toLocaleString()}`}
          helper="Benefit income, maintenance, etc. — reduces UC pound-for-pound"
        />

        {/* Children section */}
        <div className="border-t border-[var(--color-primary)]/20 pt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">Children</h3>
            <button type="button"
              onClick={() => setShowChildren((v) => !v)}
              className="text-sm text-[var(--color-text-primary)] hover:underline"
            >
              {showChildren ? "Hide children" : "Add children"}
            </button>
          </div>

          {showChildren && (
            <div className="flex flex-col gap-4">
              {children.length === 0 && (
                <p className="text-sm text-[var(--color-text-secondary)] italic">No children added yet.</p>
              )}
              {children.map((child, i) => (
                <div key={i} className="bg-[var(--color-surface)] border border-[var(--color-primary)]/20 rounded-card p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Child {i + 1}</p>
                    <button type="button"
                      onClick={() => removeChild(i)}
                      className="text-xs text-[var(--color-error)] hover:text-[var(--color-error)]/80 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                  <SelectField
                    label="Date of birth"
                    value={child.bornAfterApril2017 ? "april-2017-or-after" : "before-april-2017"}
                    onChange={(e) => updateChild(i, "bornAfterApril2017", e.target.value === "april-2017-or-after")}
                    options={CHILD_BIRTH_DATES}
                  />
                  <SelectField
                    label="Disability"
                    value={child.disabled}
                    onChange={(e) => updateChild(i, "disabled", e.target.value as Child["disabled"])}
                    options={[
                      { value: "none", label: "No disability" },
                      { value: "lower", label: "Disabled child (lower rate)" },
                      { value: "middle", label: "Disabled child (middle/higher rate)" },
                    ]}
                  />
                </div>
              ))}
              <button type="button"
                onClick={addChild}
                className="self-start text-sm px-4 py-2 rounded-full border border-[var(--color-primary)]/30 text-[var(--color-text-primary)] hover:bg-[var(--color-primary)] hover:text-white transition-colors"
              >
                + Add child
              </button>
            </div>
          )}
        </div>

        {/* Health & care section */}
        <div className="border-t border-[var(--color-primary)]/20 pt-6 flex flex-col gap-4">
          <h3 className="font-sans font-semibold text-base text-[var(--color-text-primary)]">Health &amp; Care</h3>
          <SelectField
            label="Health condition or disability"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value as CapacityType)}
            options={CAPACITY_OPTIONS}
          />
          <SelectField
            label="Carer"
            value={isCarer ? "yes" : "no"}
            onChange={(e) => setIsCarer(e.target.value === "yes")}
            options={CARER_OPTIONS}
          />
        </div>
      </>
    );

    const right = (
      <>
        <div>
          <ResultCard
            label="Monthly UC Entitlement"
            value={formatGBP(Math.round(result.ucEntitlement))}
            sublabel={
              result.ucEntitlement > 0
                ? "After income tapers"
                : "Your income exceeds the UC threshold"
            }
            variant={result.ucEntitlement > 0 ? "primary" : "accent"}
          />
        </div>

        {result.breakevenEarnings > 0 && (
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 shadow-sm hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
            <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">Breakeven Point</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">UC ends when earnings reach</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(Math.round(result.breakevenEarnings))}/mo
              </span>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Annual equivalent</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(Math.round(result.breakevenEarnings * 12))}/yr
              </span>
            </div>
            {result.hasWorkAllowance && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-[var(--color-text-secondary)]">Work allowance</span>
                <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                  {formatGBP(result.workAllowance)}/mo ignored
                </span>
              </div>
            )}
          </div>
        )}

        <div className="rounded-card border border-[var(--color-primary)]/20 bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-primary)]/5 p-5 flex flex-col gap-3 shadow-sm hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--color-primary)]/10">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
            <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">UC Entitlement Breakdown</p>
          </div>
          <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
            <span className="text-sm text-[var(--color-text-secondary)]">Standard allowance</span>
            <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
              {formatGBP(result.standardAllowance)}
            </span>
          </div>
          {result.childElements > 0 && (
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Children element</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(result.childElements)}
              </span>
            </div>
          )}
          {result.housingElement > 0 && (
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Housing element</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(result.housingElement)}
              </span>
            </div>
          )}
          {result.carerElement > 0 && (
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Carer element</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(result.carerElement)}
              </span>
            </div>
          )}
          {result.capacityElement > 0 && (
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-[var(--color-text-secondary)]">Health element</span>
              <span className="text-sm font-semibold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(result.capacityElement)}
              </span>
            </div>
          )}
          <div className="border-t border-[var(--color-primary)]/10 pt-2 mt-1">
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total before income</span>
              <span className="text-sm font-bold text-[var(--color-text-primary)] tabular-nums">
                {formatGBP(result.totalBeforeIncome)}
              </span>
            </div>
          </div>
        </div>

        {result.totalIncomeReduction > 0 && (
          <div className="rounded-card border border-[var(--color-info)]/40 bg-[var(--color-info)]/10 p-5 flex flex-col gap-2 shadow-sm hover:shadow-md transition-all duration-300">
            <p className="text-xs uppercase tracking-wider text-[var(--color-info)] font-medium mb-1">Income Reduction Applied</p>
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm text-[var(--color-info)]">Taper ({result.taperRate * 100}%)</span>
              <span className="text-sm font-semibold text-[var(--color-info)] tabular-nums">
                -{formatGBP(Math.round(result.taperAmount))}
              </span>
            </div>
            {result.earningsAfterWorkAllowance > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-[var(--color-info)]">
                  Earnings after work allowance: {formatGBP(Math.round(result.earningsAfterWorkAllowance))}
                </span>
              </div>
            )}
            {otherIncome > 0 && (
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-[var(--color-info)]">Other income</span>
                <span className="text-sm font-semibold text-[var(--color-info)] tabular-nums">
                  -{formatGBP(otherIncome)}
                </span>
              </div>
            )}
            <div className="flex items-start justify-between gap-3 pt-1 border-t border-[var(--color-info)]/40">
              <span className="text-sm font-semibold text-[var(--color-info)]">Total reduction</span>
              <span className="text-sm font-bold text-[var(--color-info)] tabular-nums">
                -{formatGBP(Math.round(result.totalIncomeReduction))}
              </span>
            </div>
          </div>
        )}

        {/* Monthly income profile chart */}
        {result.breakevenEarnings > 0 && result.totalBeforeIncome > 0 && (
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 flex flex-col gap-3 shadow-sm hover:shadow-md hover:border-[var(--color-primary)]/30 transition-all duration-300">
            <div className="flex items-center gap-2 mb-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-text-primary)]">
                <path d="M3 3v18h18" />
                <path d="M18 9l-5 5-4-4-3 3" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] font-medium">UC vs Earnings</p>
            </div>
            <div className="flex flex-col gap-2">
              {profilePoints.map((point, i) => {
                const barWidth = result.breakevenEarnings > 0
                  ? Math.min(100, (point.earnings / (result.breakevenEarnings * 1.2)) * 100)
                  : 0;
                const ucBarWidth = result.totalBeforeIncome > 0
                  ? (point.uc / result.totalBeforeIncome) * 100
                  : 0;
                const isCurrentEarnings = point.label === "Your earnings";

                return (
                  <div key={i} className={`flex items-center gap-3 group transition-all duration-200 hover:bg-[var(--color-primary)]/10 -mx-2 px-2 py-1.5 rounded-lg ${isCurrentEarnings ? "bg-[var(--color-primary)]/10" : ""}`}>
                    <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-24 flex-shrink-0 text-right" style={{ whiteSpace: "pre-line" }}>
                      {point.label}
                    </span>
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <div className="w-full bg-[var(--color-primary)]/10 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${isCurrentEarnings ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/50"}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-16 text-right flex-shrink-0">
                          {formatGBP(Math.round(point.earnings))}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-full bg-[var(--color-accent)]/10 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-[var(--color-accent)] h-1.5 rounded-full transition-all duration-500"
                            style={{ width: `${ucBarWidth}%` }}
                          />
                        </div>
                        <span className={`text-xs tabular-nums w-16 text-right flex-shrink-0 ${point.uc > 0 ? "text-[var(--color-accent)]" : "text-[var(--color-text-secondary)]"}`}>
                          {formatGBP(Math.round(point.uc))}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-2 mt-1 pt-2 border-t border-[var(--color-primary)]/10">
                <span className="text-xs text-[var(--color-text-secondary)] w-24 flex-shrink-0" />
                <div className="flex items-center gap-4 flex-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-2 bg-[var(--color-primary)] rounded-full" />
                    <span className="text-xs text-[var(--color-text-secondary)]">Earnings</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-1.5 bg-[var(--color-accent)] rounded-full" />
                    <span className="text-xs text-[var(--color-text-secondary)]">UC entitlement</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {result.ucEntitlement === 0 && result.totalBeforeIncome > 0 && (
          <div className="rounded-card border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-5 flex flex-col gap-2">
            <p className="text-xs uppercase tracking-wider text-[var(--color-success)] font-medium">Not Eligible for UC</p>
            <p className="text-xs text-[var(--color-success)] leading-relaxed">
              Your income is above the UC threshold. You may still be eligible for other benefits such as Working Tax Credit, Child Tax Credit, or Housing Benefit — use our other calculators to check.
            </p>
          </div>
        )}

        {result.totalBeforeIncome === 0 && (
          <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5 text-center">
            <p className="text-sm text-[var(--color-text-secondary)]">Enter your household details to see your UC estimate.</p>
          </div>
        )}
      </>
    );

  const resultsSummary = `UC: ${formatGBP(Math.round(result.ucEntitlement))}/mo | Earnings: ${formatGBP(monthlyEarnings)}/mo | Children: ${children.length} | Total before income: ${formatGBP(result.totalBeforeIncome)}`;

    return (
      <>
        <CalculatorActions calculatorName="Universal Credit" resultsSummary={resultsSummary} />
        {/* Taper explanation banner — outside the shell */}
        {result.hasWorkAllowance && (
          <div className="bg-[var(--color-info)]/10 border border-[var(--color-info)]/40 rounded-card p-4 flex items-start gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-info)] mt-0.5 flex-shrink-0">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <div className="text-sm text-[var(--color-info)]">
              <strong>How the UC taper works:</strong> You keep £1 of UC for every £1 you earn above your work allowance of{" "}
              <strong>{formatGBP(result.workAllowance)}/month</strong>. After that, UC reduces by 55p per £1 earned. Other income reduces UC pound-for-pound.
            </div>
          </div>
        )}

        <CalculatorShell
          header={header}
          left={left}
          right={right}
          headerDelay={0}
          leftStartDelay={0}
          leftDelayStep={50}
          rightStartDelay={0}
          rightDelayStep={50}
        />
      </>
    );
}
