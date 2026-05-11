# Advanced TypeScript Pair Programming Session

This document covers advanced TypeScript patterns found in the HustleCalc codebase, with explanations and improvement suggestions.

## 1. Discriminated Unions (Already in Use)

**Location:** `src/lib/uk-tax-engine.ts:4-5`

```typescript
export type Country = 'england' | 'scotland' | 'wales' | 'northern_ireland';
export type StudentLoanPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'postgraduate';
```

**What it does:** Creates strict literal union types that narrow properly in switch/if statements.

**Improvement - Add exhaustive checking:**

```typescript
export function computeIncomeTax(taxableIncome: number, country: Country = 'england'): number {
  switch (country) {
    case 'scotland':
      return computeScottishTax(taxable);
    case 'england':
    case 'wales':
    case 'northern_ireland':
      // Rest of the logic
      break;
    default:
      // Exhaustiveness check - TypeScript error if a case is missed
      const _exhaustive: never = country;
      throw new Error(`Unhandled country: ${_exhaustive}`);
  }
}
```

## 2. Guard Functions with Type Predicates

**Location:** `src/lib/validation.ts:6-13`

```typescript
export function clampNumber(value: number, min?: number, max?: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min ?? 0;
  }
  // ...
}
```

**Improvement - Add a type predicate version:**

```typescript
export function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// Usage
function processInput(value: unknown) {
  if (isValidNumber(value)) {
    // value is narrowed to number here
    console.log(value.toFixed(2));
  }
}
```

## 3. Template Literal Types for Schema Generation

**Location:** `src/lib/schemas.ts:89`

```typescript
item: /^(https?:|\/)/.test(item.url) ? item.url : '#',
```

**Improvement - Use a type-safe URL validation:**

```typescript
type SafeProtocol = 'https:' | 'http:' | '/';

function isSafeUrl(url: string): url is `${SafeProtocol}${string}` {
  return /^(https?:|\/)/.test(url);
}

// Or with a branded type for zero-cost URL safety
type ValidatedUrl = string & { __brand: 'validated-url' };

function validateUrl(url: string): ValidatedUrl | null {
  return isSafeUrl(url) ? url as ValidatedUrl : null;
}
```

## 4. Const Assertions for Configuration

**Current pattern in `uk-tax-data.ts` - verify it's using const:**

```typescript
// Good - inferred as readonly
export const UK_INCOME_TAX_BANDS = {
  personalAllowance: 12570,
  basicRate: { threshold: 39450, rate: 0.20 },
  // ...
} as const;

// Type becomes:
// {
//   readonly personalAllowance: 12570;
//   readonly basicRate: {
//     readonly threshold: 39450;
//     readonly rate: 0.20;
//   };
// }
```

## 5. Variance Annotations for Interface Safety

When defining interfaces used across module boundaries:

```typescript
// Covariant (output) - safe for return types
interface TaxBreakdown {
  readonly totalTax: number;  // readonly = covariant
}

// Contravariant (input) - safe for parameter types
type TaxCalculator = {
  compute: (input: UkTaxInput) => UkTaxBreakdown; // input is contravariant
};
```

## 6. Mapped Types for Dynamic Validation

```typescript
// Create a validator from a schema type
type ValidationRules<T> = {
  [K in keyof T]?: {
    validate?: (value: T[K]) => boolean;
    message?: string;
  };
};

interface UserInput {
  grossAnnual: number;
  country: Country;
}

// Results in: { grossAnnual?: Rule<number>; country?: Rule<Country> }
type UserInputRules = ValidationRules<UserInput>;
```

## 7. Conditional Types for Flexible APIs

```typescript
// Make fields optional based on a flag
type ProOptional<T, IsPro extends boolean> = IsPro extends true
  ? Partial<T>
  : T;

// Usage
interface CalculatorProps<T extends Record<string, unknown>> {
  inputs: T;
  proFeatures?: ProOptional<PremiumFeatures, boolean>;
}
```

## 8. Infer Types from Functions

```typescript
// Extract return type
type TaxBreakdown = ReturnType<typeof computeFullUkTaxBreakdown>;

// Extract parameter type
type TaxInput = Parameters<typeof computeFullUkTaxBreakdown>[0];

// Extract a deeply nested type
type CountryString = typeof UK_INCOME_TAX_BANDS.basicRate.rate extends number ? 'number' : never;
// = 'number'
```

## 9. Builder Pattern with Type Safety

```typescript
class TaxCalculatorBuilder<T extends Partial<UkTaxInput> = {}> {
  private state: UkTaxInput = {
    grossAnnual: 0,
    country: 'england',
    studentLoanPlan: 'none',
    pensionContributionAnnual: 0,
    salarySacrificeAnnual: 0,
    giftAidAnnual: 0,
  };

  grossAnnual(amount: number): TaxCalculatorBuilder<T & { grossAnnual: number }> {
    this.state.grossAnnual = amount;
    return this as unknown as TaxCalculatorBuilder<T & { grossAnnual: number }>;
  }

  country(c: Country): TaxCalculatorBuilder<T & { country: Country }> {
    this.state.country = c;
    return this as unknown as TaxCalculatorBuilder<T & { country: Country }>;
  }

  build(): T extends UkTaxInput ? UkTaxBreakdown : never {
    if (!('grossAnnual' in T)) {
      throw new Error('grossAnnual is required');
    }
    return computeFullUkTaxBreakdown(this.state) as UkTaxBreakdown;
  }
}
```

## 10. Discriminated Unions for State Machines

```typescript
type CalculatorState<T> =
  | { status: 'idle' }
  | { status: 'calculating' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

function renderState<T>(state: CalculatorState<T>) {
  switch (state.status) {
    case 'idle': return <IdleState />;
    case 'calculating': return <Loading />;
    case 'success': return <Result data={state.data} />; // data is available
    case 'error': return <ErrorMessage error={state.error} />; // error is available
  }
}
```

## Exercises for the Coder Agent

1. Add exhaustive checking to `computeIncomeTax` for all Country variants
2. Create a type-safe `Result<T, E>` type similar to Rust's Result
3. Refactor `computeMarriageAllowance` to use a discriminated union for its return type
4. Add a branded type for validated currency amounts (non-negative, finite)
5. Create a generic `pipe` function that enforces type safety across transformations

## Real Issues Found in Codebase (Live Examples)

### Issue 1: Unnecessary nullish coalescing (logger.ts:35)

**Before:**
```typescript
function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[LOG_LEVEL as LogLevel] ?? LOG_LEVELS[LogLevel.INFO]
}
```

**Problem:** `LOG_LEVEL` is always a `string` (from env var), and `LOG_LEVELS[...]` returns `number`. A number is never nullish, so `?? LOG_LEVELS[LogLevel.INFO]` is dead code.

**After:**
```typescript
function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[LOG_LEVEL]
}
```

### Issue 2: Optional field access (accessibility.spec.ts:48)

**Before:**
```typescript
impact: v.impact,  // v.impact is string | null | undefined
```

**After:**
```typescript
impact: v.impact ?? 'unknown',
```

### Issue 3: Record<string, unknown> not assignable to LogContext

**Problem:** `Record<string, unknown>` is too wide for `LogContext`. The fix is either:
- Narrow the Record to only contain valid LogContext fields
- Use `satisfies` keyword to check at compile time

### Issue 4: Missing function arguments (api-schemas.ts)

TypeScript caught that some functions are being called with wrong arity.

## Key Principles to Reinforce

1. **Make illegal states unrepresentable** - Use types to prevent invalid combinations
2. **Prefer narrow types over wide ones** - `type Status = 'idle' | 'loading' | 'error'` beats `string`
3. **Use `as const` for configuration objects** - Prevents accidental mutations
4. **Type inference over explicit annotations** - Let TS do the work when possible
5. **Error handling at boundaries** - Validate external input, trust internal code
6. **Trust the compiler** - If TypeScript complains, investigate before silencing