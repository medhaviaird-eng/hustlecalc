"use client";

import { useState, useMemo } from "react";
import { ResultCard } from "@/components/ui/ResultCard";
import { InputField } from "@/components/ui/InputField";
import { SelectField } from "@/components/ui/SelectField";
import { SliderInput } from "@/components/ui/SliderInput";
import { formatGBP } from "@/lib/uk-tax-engine";
import { validateCurrency } from "@/lib/validation";

// ─── UK Universal Credit Rates 2024/25 ───────────────────────────────────────
// Source: gov.uk, DWP Universal Credit rates April 2024
// All values are monthly unless otherwise stated.

const STANDARD_ALLOWANCES: Record<string, number> = {
  "single-25-plus": 311.86,
  "single-18-24": 262.69,
  "couple-25-plus": 519.59,
  "couple-18-24": 411.51,
};

const CHILD_RATES = {
  // First child born BEFORE 6 April 2017
  firstOlder: 287.78,
  // First child born ON OR AFTER 6 April 2017
  firstYounger: 333.33,
  // Second and subsequent children (all ages)
  subsequent: 287.78,
};

const DISABLED_CHILD_RATES = {
  lower: 156.11,
  middle: 442.31,
};

const CARER_ELEMENT = 204.86;

const CAPACITY_FOR_WORK_RATES = {
  limited: 132.89,
  severelyLimited: 359.26,
};

const WORK_ALLOWANCES = {
  withHousing: 404.0,
  withLimitedCapability: 404.0,
  withBoth: 404.0,
  none: 0,
};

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

const HOUSING_OPTIONS = [
  { value: "rent", label: "Private or social renting" },
  { value: "owner", label: "Owner-occupier (mortgage)" },
  { value: "none", label: "No housing costs" },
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
  const standardAllowance = STANDARD_ALLOWANCES[householdType] ?? 0;

  // 2. Child elements
  const childElements = children.reduce((sum, child) => {
    const baseRate = child.bornAfterApril2017 ? CHILD_RATES.firstYounger : CHILD_RATES.firstOlder;
    const subsequentRate = CHILD_RATES.subsequent;
    // First child gets first-child rate; subsequent children get subsequent rate
    // We track this by index in the array
    const isFirstChild = children.indexOf(child) === 0;
    const baseChildAmount = isFirstChild ? baseRate : subsequentRate;
    const disabledAmount = DISABLED_CHILD_RATES[child.disabled as keyof typeof DISABLED_CHILD_RATES] ?? 0;
    return sum + baseChildAmount + disabledAmount;
  }, 0);

  // 3. Carer element
  const carerElement = isCarer ? CARER_ELEMENT : 0;

  // 4. Capacity for work element
  const capacityElement = capacity !== "none" ? (CAPACITY_FOR_WORK_RATES[capacity as keyof typeof CAPACITY_FOR_WORK_RATES] ?? 0) : 0;

  // 5. Housing element (eligible rent up to LHA rates — simplified)
  // Using national average caps; actual LHA varies by region and bedroom entitlement
  const housingElement = Math.min(safeRent, rentCappedByType(householdType, rent));

  // 6. Total UC before income tapers
  const totalBeforeIncome = standardAllowance + childElements + carerElement + capacityElement + housingElement;

  // 7. Work allowance (the amount of earnings that are ignored before taper applies)
  // Applies to those with children, disabled, or carer responsibilities
  const hasWorkAllowance = children.length > 0 || capacity !== "none" || isCarer;
  const workAllowance = hasWorkAllowance ? WORK_ALLOWANCES.withHousing : 0;

  // 8. Calculate tapered income
  // First: subtract work allowance from earnings
  const earningsAfterWorkAllowance = Math.max(0, safeEarnings - workAllowance);
  // Then: apply 55% taper if work allowance applies, otherwise 100% taper (no disregard)
  const taperRate = workAllowance > 0 ? 0.55 : 1.0;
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
  // Simplified LHA caps — actual caps vary by local authority and bedroom entitlement
  // Updated to 2024/25 approximate 1-bedroom rates (conservative national average; London is higher)
  const lhaCapByType: Record<string, number> = {
    "single-25-plus": 950,
    "single-18-24": 950,
    "couple-25-plus": 1100,
    "couple-18-24": 1100,
  };
  const cap = lhaCapByType[householdType] ?? 950;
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
    const taperRate = workAllowance > 0 ? 0.55 : 1.0;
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
      const taperRate = workAllowance > 0 ? 0.55 : 1.0;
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

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-card border border-primary/20 bg-gradient-to-br from-surface via-primary/[0.03] to-accent/5 p-6 animate-fade-in-up">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary/8 to-transparent rounded-full -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-20 h-20 bg-gradient-to-tr from-accent/8 to-transparent rounded-full translate-y-1/2 -translate-x-1/4" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-primary/3 rounded-full blur-3xl" />
        <div className="relative flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-lg border border-primary/15">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-xs font-medium text-primary uppercase tracking-wider">Benefits</span>
            </div>
            <h2 className="font-serif text-2xl md:text-3xl text-primary">Universal Credit Calculator</h2>
            <p className="text-sm text-secondary mt-1">Estimate your UK UC entitlement and see how income affects your payments</p>
          </div>
        </div>
      </div>

      {/* Taper explanation banner */}
      {result.hasWorkAllowance && (
        <div className="bg-blue-50 border border-blue-200/60 rounded-card p-4 animate-slide-up flex items-start gap-3">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600 mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="text-sm text-blue-800">
            <strong>How the UC taper works:</strong> You keep £1 of UC for every £1 you earn above your work allowance of{" "}
            <strong>{formatGBP(result.workAllowance)}/month</strong>. After that, UC reduces by 55p per £1 earned. Other income reduces UC pound-for-pound.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-8 lg:gap-12 items-start">
        {/* Left: Inputs */}
        <div className="flex flex-col gap-6">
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

          <SelectField
            label="Housing situation"
            value={children.length > 0 ? "rent" : "rent"}
            onChange={() => {}}
            options={HOUSING_OPTIONS}
            disabled
            helper="Housing element included automatically when rent is entered below"
          />

          <InputField
            label="Monthly rent / housing costs"
            prefix="£"
            value={rent.toString()}
            onChange={(v) => {
              const raw = v.replace(/[^0-9]/g, "");
              setRent(validateCurrency(Number(raw) || 0, 10000)); // Cap at £10,000/month (realistic max for UK rent)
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
          <div className="border-t border-primary/20 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-sans font-semibold text-base text-primary">Children</h3>
              <button
                onClick={() => setShowChildren((v) => !v)}
                className="text-sm text-primary hover:underline"
              >
                {showChildren ? "Hide children" : "Add children"}
              </button>
            </div>

            {showChildren && (
              <div className="flex flex-col gap-4 animate-slide-up">
                {children.length === 0 && (
                  <p className="text-sm text-secondary italic">No children added yet.</p>
                )}
                {children.map((child, i) => (
                  <div key={i} className="bg-surface border border-primary/20 rounded-card p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs uppercase tracking-wider text-primary font-medium">Child {i + 1}</p>
                      <button
                        onClick={() => removeChild(i)}
                        className="text-xs text-red-600 hover:text-red-800 transition-colors"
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
                <button
                  onClick={addChild}
                  className="self-start text-sm px-4 py-2 rounded-full border border-primary/30 text-primary hover:bg-primary hover:text-white transition-colors"
                >
                  + Add child
                </button>
              </div>
            )}
          </div>

          {/* Health & care section */}
          <div className="border-t border-primary/20 pt-6 flex flex-col gap-4">
            <h3 className="font-sans font-semibold text-base text-primary">Health &amp; Care</h3>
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
        </div>

        {/* Right: Results */}
        <div className="lg:sticky lg:top-8 flex flex-col gap-4">
          <div className="animate-slide-up">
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
            <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all">
              <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">Breakeven Point</p>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">UC ends when earnings reach</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(result.breakevenEarnings))}/mo
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Annual equivalent</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(Math.round(result.breakevenEarnings * 12))}/yr
                </span>
              </div>
              {result.hasWorkAllowance && (
                <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                  <span className="text-sm text-secondary">Work allowance</span>
                  <span className="text-sm font-semibold text-primary tabular-nums">
                    {formatGBP(result.workAllowance)}/mo ignored
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="animate-slide-up rounded-card border border-primary/20 bg-gradient-to-br from-surface to-primary/5 p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all" style={{ animationDelay: "100ms" }}>
            <div className="flex items-center gap-2 pb-2 border-b border-primary/10">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
              <p className="text-xs uppercase tracking-wider text-primary font-medium">UC Entitlement Breakdown</p>
            </div>
            <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
              <span className="text-sm text-secondary">Standard allowance</span>
              <span className="text-sm font-semibold text-primary tabular-nums">
                {formatGBP(result.standardAllowance)}
              </span>
            </div>
            {result.childElements > 0 && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Children element</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(result.childElements)}
                </span>
              </div>
            )}
            {result.housingElement > 0 && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Housing element</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(result.housingElement)}
                </span>
              </div>
            )}
            {result.carerElement > 0 && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Carer element</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(result.carerElement)}
                </span>
              </div>
            )}
            {result.capacityElement > 0 && (
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm text-secondary">Health element</span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {formatGBP(result.capacityElement)}
                </span>
              </div>
            )}
            <div className="border-t border-primary/10 pt-2 mt-1">
              <div className="flex items-start justify-between gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg">
                <span className="text-sm font-semibold text-primary">Total before income</span>
                <span className="text-sm font-bold text-primary tabular-nums">
                  {formatGBP(result.totalBeforeIncome)}
                </span>
              </div>
            </div>
          </div>

          {result.totalIncomeReduction > 0 && (
            <div className="animate-slide-up rounded-card border border-blue-200/60 bg-blue-50/50 p-5 flex flex-col gap-2 hover:shadow-md transition-all" style={{ animationDelay: "150ms" }}>
              <p className="text-xs uppercase tracking-wider text-blue-800 font-medium mb-1">Income Reduction Applied</p>
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-blue-700">Taper ({result.taperRate * 100}%)</span>
                <span className="text-sm font-semibold text-blue-800 tabular-nums">
                  -{formatGBP(Math.round(result.taperAmount))}
                </span>
              </div>
              {result.earningsAfterWorkAllowance > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs text-blue-600">
                    Earnings after work allowance: {formatGBP(Math.round(result.earningsAfterWorkAllowance))}
                  </span>
                </div>
              )}
              {otherIncome > 0 && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-blue-700">Other income</span>
                  <span className="text-sm font-semibold text-blue-800 tabular-nums">
                    -{formatGBP(otherIncome)}
                  </span>
                </div>
              )}
              <div className="flex items-start justify-between gap-3 pt-1 border-t border-blue-200/40">
                <span className="text-sm font-semibold text-blue-900">Total reduction</span>
                <span className="text-sm font-bold text-blue-900 tabular-nums">
                  -{formatGBP(Math.round(result.totalIncomeReduction))}
                </span>
              </div>
            </div>
          )}

          {/* Monthly income profile chart */}
          {result.breakevenEarnings > 0 && result.totalBeforeIncome > 0 && (
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 flex flex-col gap-3 hover:shadow-md hover:border-primary/30 transition-all" style={{ animationDelay: "200ms" }}>
              <div className="flex items-center gap-2 mb-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M3 3v18h18" />
                  <path d="M18 9l-5 5-4-4-3 3" />
                </svg>
                <p className="text-xs uppercase tracking-wider text-primary font-medium">UC vs Earnings</p>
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
                    <div key={i} className={`flex items-center gap-3 group transition-all duration-200 hover:bg-primary/10 -mx-2 px-2 py-1.5 rounded-lg ${isCurrentEarnings ? "bg-primary/10" : ""}`}>
                      <span className="text-xs text-secondary tabular-nums w-24 flex-shrink-0 text-right" style={{ whiteSpace: "pre-line" }}>
                        {point.label}
                      </span>
                      <div className="flex-1 flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <div className="w-full bg-primary/10 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full transition-all duration-500 ${isCurrentEarnings ? "bg-primary" : "bg-primary/50"}`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span className="text-xs text-secondary tabular-nums w-16 text-right flex-shrink-0">
                            {formatGBP(Math.round(point.earnings))}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-full bg-accent/10 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-accent h-1.5 rounded-full transition-all duration-500"
                              style={{ width: `${ucBarWidth}%` }}
                            />
                          </div>
                          <span className={`text-xs tabular-nums w-16 text-right flex-shrink-0 ${point.uc > 0 ? "text-accent" : "text-secondary"}`}>
                            {formatGBP(Math.round(point.uc))}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center gap-2 mt-1 pt-2 border-t border-primary/10">
                  <span className="text-xs text-secondary w-24 flex-shrink-0" />
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-2 bg-primary rounded-full" />
                      <span className="text-xs text-secondary">Earnings</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-1.5 bg-accent rounded-full" />
                      <span className="text-xs text-secondary">UC entitlement</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {result.ucEntitlement === 0 && result.totalBeforeIncome > 0 && (
            <div className="animate-slide-up rounded-card border border-green-200/60 bg-green-50/50 p-5 flex flex-col gap-2" style={{ animationDelay: "250ms" }}>
              <p className="text-xs uppercase tracking-wider text-green-800 font-medium">Not Eligible for UC</p>
              <p className="text-xs text-green-700 leading-relaxed">
                Your income is above the UC threshold. You may still be eligible for other benefits such as Working Tax Credit, Child Tax Credit, or Housing Benefit — use our other calculators to check.
              </p>
            </div>
          )}

          {result.totalBeforeIncome === 0 && (
            <div className="animate-slide-up rounded-card border border-primary/20 bg-surface p-5 text-center" style={{ animationDelay: "250ms" }}>
              <p className="text-sm text-secondary">Enter your household details to see your UC estimate.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
