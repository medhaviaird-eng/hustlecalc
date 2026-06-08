"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { CalculatorShell } from "@/components/CalculatorShell";
import { CalculatorActions } from "@/components/CalculatorActions";
import { buildShareUrl, copyToClipboard } from "@/lib/sharing";

type FIType = "Fat FI" | "Lean FI" | "Barista FI" | "Coast FI" | "Pre-FI";

interface QuizQuestion {
  id: number;
  question: string;
  options: { label: string; value: number }[];
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: "What percentage of your income do you save?",
    options: [
      { label: "Less than 10%", value: 0 },
      { label: "10–20%", value: 1 },
      { label: "20–30%", value: 2 },
      { label: "More than 30%", value: 3 },
    ],
  },
  {
    id: 2,
    question: "How many months of emergency fund do you have?",
    options: [
      { label: "None", value: 0 },
      { label: "1–3 months", value: 1 },
      { label: "3–6 months", value: 2 },
      { label: "6+ months", value: 3 },
    ],
  },
  {
    id: 3,
    question: "What is your current debt situation?",
    options: [
      { label: "High-interest debt (credit cards)", value: 0 },
      { label: "Medium-interest debt (personal loans, car loans)", value: 1 },
      { label: "Only low-interest debt (mortgage, student loans)", value: 2 },
      { label: "No debt", value: 3 },
    ],
  },
  {
    id: 4,
    question: "How stable is your income?",
    options: [
      { label: "Variable / gig / seasonal", value: 0 },
      { label: "Stable but below median", value: 1 },
      { label: "Stable and above median", value: 2 },
      { label: "Very stable + multiple income streams", value: 3 },
    ],
  },
  {
    id: 5,
    question: "How would you describe your investment knowledge?",
    options: [
      { label: "Beginner (mostly savings account)", value: 0 },
      { label: "Basic (index funds, 401k)", value: 1 },
      { label: "Intermediate (tax optimization, diversification)", value: 2 },
      { label: "Advanced (options, real estate, tax strategies)", value: 3 },
    ],
  },
  {
    id: 6,
    question: "Do you have health insurance coverage?",
    options: [
      { label: "None", value: 0 },
      { label: "Through employer (active)", value: 1 },
      { label: "COBRA or spouse's plan", value: 2 },
      { label: "Own plan (ACA/self-employed)", value: 3 },
    ],
  },
  {
    id: 7,
    question: "How many years until you want to be financially independent?",
    options: [
      { label: "20+ years", value: 0 },
      { label: "10–20 years", value: 1 },
      { label: "5–10 years", value: 2 },
      { label: "Less than 5 years", value: 3 },
    ],
  },
  {
    id: 8,
    question: "What's your main motivation for FIRE?",
    options: [
      { label: "More free time / flexibility", value: 0 },
      { label: "Security / not worrying about money", value: 1 },
      { label: "Early retirement / stop working", value: 2 },
      { label: "Already achieved FI / optimizing", value: 3 },
    ],
  },
];

interface FITypeInfo {
  label: FIType;
  description: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
}

const FI_TYPES: Record<FIType, FITypeInfo> = {
  "Fat FI": {
    label: "Fat FI",
    description:
      "You're in excellent shape. Your savings rate is high, your portfolio is substantial, and your financial foundations are strong. You could retire today on a generous budget, or continue optimizing through tax strategies, real estate, and alternative investments. Focus on wealth preservation, tax efficiency, and legacy planning.",
    colorClass: "text-[var(--color-purple)]",
    bgClass: "bg-[var(--color-purple-50)]",
    borderClass: "border-[var(--color-purple)]/30",
  },
  "Lean FI": {
    label: "Lean FI",
    description:
      "You're on a solid path with strong financial habits. Your savings rate and emergency fund are good, and you have a clear vision of early retirement. The remaining gaps are minor — tax optimization, a slightly higher savings rate, or a few more years of contributions will get you to full FI. Keep doing what you're doing with small refinements.",
    colorClass: "text-[var(--color-success)]",
    bgClass: "bg-[var(--color-success)]/10",
    borderClass: "border-[var(--color-success)]/30",
  },
  "Barista FI": {
    label: "Barista FI",
    description:
      "You're making great progress and could cover essential expenses through investments alone — you're not starting from zero. You likely need to supplement with part-time income or reduce expenses slightly to fully close the gap. A Barista FI approach lets you transition to lighter work while building to full FI.",
    colorClass: "text-[var(--color-blue)]",
    bgClass: "bg-[var(--color-blue-50)]",
    borderClass: "border-[var(--color-blue)]/30",
  },
  "Coast FI": {
    label: "Coast FI",
    description:
      "You're building serious momentum. If you stopped saving today and let investments grow, you'd likely reach FI by traditional retirement age. The next phase is either accelerating savings to reach FI earlier, or ensuring your investment strategy is optimized for long-term compound growth. You're past the hardest part.",
    colorClass: "text-[var(--color-warning)]",
    bgClass: "bg-[var(--color-warning)]/10",
    borderClass: "border-[var(--color-warning)]/30",
  },
  "Pre-FI": {
    label: "Pre-FI",
    description:
      "You're in the early stages of your financial independence journey — and that's a great place to be. Focus on building an emergency fund, eliminating high-interest debt, and establishing consistent investment habits. Even small increases in your savings rate compound dramatically over time. Every dollar you save now is worth far more than a dollar saved later.",
    colorClass: "text-[var(--color-text-primary)]",
    bgClass: "bg-[var(--color-primary)]/5",
    borderClass: "border-[var(--color-primary)]/30",
  },
};

function getFIType(score: number): FIType {
  if (score >= 20) return "Fat FI";
  if (score >= 15) return "Lean FI";
  if (score >= 10) return "Barista FI";
  if (score >= 6) return "Coast FI";
  return "Pre-FI";
}

function getNextSteps(fiType: FIType): string[] {
  switch (fiType) {
    case "Fat FI":
      return [
        "Review tax optimization strategies (Roth conversions, charitable giving, loss harvesting)",
        "Explore alternative assets: real estate syndications, private credit, or small business ownership",
        "Consider a financial advisor to review estate planning and insurance needs",
        "Model different withdrawal strategies for a potentially 40+ year retirement",
      ];
    case "Lean FI":
      return [
        "Run a detailed FIRE projection with your current numbers to confirm your timeline",
        "Review your asset allocation — ensure you're not too conservative given your runway",
        "Explore ways to boost your savings rate by 5–10% without lifestyle creep",
        "Check whether you're maxing out tax-advantaged accounts (401k, Roth IRA, HSA)",
      ];
    case "Barista FI":
      return [
        "Calculate your 'barista number' — the amount needed to cover essentials with investment income",
        "Explore part-time or contract work that covers the gap between your investments and expenses",
        "Build 1–2 income streams that can flex with your schedule (consulting, freelancing, rental income)",
        "Reduce one major expense (housing, car) to shorten the timeline to full FI",
      ];
    case "Coast FI":
      return [
        "Confirm your coast number using the Coast FIRE calculator to verify your current trajectory",
        "Optimize your investment allocation — you have time to recover from market downturns",
        "Build additional income streams that could accelerate your timeline by 5+ years",
        "Consider a gradual transition plan: reduce hours or shift to lower-stress work while continuing to invest",
      ];
    case "Pre-FI":
      return [
        "Build a 3–6 month emergency fund as your top financial priority",
        "Pay off any high-interest debt (credit cards, personal loans above 8%) as fast as possible",
        "Automate consistent contributions to a low-cost index fund (e.g., VTI or VOO via 401k/IRA)",
        "Track your spending for one month — awareness is the first step to optimizing",
      ];
  }
}

export function FireReadinessQuiz() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const totalQuestions = QUESTIONS.length;
  const score = answers.reduce((sum, v) => sum + v, 0);
  const fiType = getFIType(score);
  const fiTypeInfo = FI_TYPES[fiType];
  const nextSteps = getNextSteps(fiType);

  function handleSelect(value: number) {
    const newAnswers = [...answers, value];
    setAnswers(newAnswers);
    if (currentQuestion < totalQuestions - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setAnswers(newAnswers);
      setFinished(true);
    }
  }

  function handleBack() {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setAnswers(answers.slice(0, -1));
    }
  }

  function handleRestart() {
    setCurrentQuestion(0);
    setAnswers([]);
    setFinished(false);
  }

  async function handleShare() {
    const url = buildShareUrl("/tools/fire-readiness-quiz", { score, type: fiType });
    await copyToClipboard(url);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  }

  // ── Header ──────────────────────────────────────────────────────────────────
  const header = (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-[var(--color-amber)]/10 border border-[var(--color-primary)]/15 p-6">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[var(--color-warning)]/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-[var(--color-primary)]/10 rounded-full blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-amber)] flex items-center justify-center shadow-lg shadow-[var(--color-primary)]/20">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
            <path d="M9 11l3 3L22 4" />
            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
          </svg>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--color-text-secondary)] mb-1">Retirement</p>
          <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-1">FIRE Readiness Quiz</h2>
          <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">Assess your financial independence readiness</p>
        </div>
      </div>
    </div>
  );

  // ── Left column (inputs) ────────────────────────────────────────────────────
  const left = finished ? (
    <Card className="space-y-6">
      {/* Quiz complete summary */}
      <div className="text-center py-4">
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">Quiz Complete</p>
        <p className="font-serif text-3xl text-[var(--color-text-primary)] mb-1">{fiTypeInfo.label}</p>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Score: {score} / {totalQuestions * 3}
        </p>
      </div>

      {/* Retake button */}
      <div className="text-center pt-2">
        <Button variant="ghost" onClick={handleRestart}>
          Retake quiz
        </Button>
      </div>
    </Card>
  ) : (
    <Card className="space-y-6">
      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1.5 bg-[var(--color-primary)]/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-300"
            style={{ width: `${(currentQuestion / totalQuestions) * 100}%` }}
          />
        </div>
        <span className="text-xs text-[var(--color-text-secondary)] font-medium">
          {currentQuestion + 1} of {totalQuestions}
        </span>
      </div>

      {/* Question */}
      <div>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] mb-3">
          Question {currentQuestion + 1}
        </p>
        <h2 className="font-serif text-2xl text-[var(--color-text-primary)] mb-6 leading-snug">
          {QUESTIONS[currentQuestion].question}
        </h2>

        {/* Options */}
        <div className="flex flex-col gap-3">
          {QUESTIONS[currentQuestion].options.map((opt) => (
            <button type="button"
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              className="w-full text-left rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] px-5 py-4 text-base text-[var(--color-text-primary)]
                hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 hover:shadow-card
                transition-all duration-200 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{opt.label}</span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className="text-[var(--color-text-secondary)] flex-shrink-0"
                >
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Back button */}
      {currentQuestion > 0 && (
        <div className="text-center">
          <Button variant="ghost" onClick={handleBack}>
            Back
          </Button>
        </div>
      )}
    </Card>
  );

  // ── Right column (results) ──────────────────────────────────────────────────
  const right = finished ? (
    <>
      {/* Primary result card */}
      <div className={`rounded-card border-2 ${fiTypeInfo.borderClass} ${fiTypeInfo.bgClass} p-6 text-center`}>
        <p className="text-xs uppercase tracking-wider text-[var(--color-text-primary)] mb-2">Your FI Type</p>
        <p className={`font-serif text-4xl ${fiTypeInfo.colorClass} leading-tight mb-3`}>
          {fiTypeInfo.label}
        </p>
        <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed mb-4">
          {fiTypeInfo.description}
        </p>
        <button type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)] border border-[var(--color-primary)]/30 rounded-full px-4 py-2 hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-primary)]/5 transition-all duration-200"
        >
          {shareCopied ? (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M2 7l4 4 6-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M10 4L6 8M6 8L10 12M6 8H2a1 1 0 01-1-1V3a1 1 0 011-1h9a1 1 0 011 1v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Share result
            </>
          )}
        </button>
      </div>

      {/* Score breakdown */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-3">Score Breakdown</h3>
        <div className="flex flex-col gap-2">
          {QUESTIONS.map((q, i) => (
            <div key={q.id} className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--color-primary)]/5 last:border-0">
              <span className="text-xs text-[var(--color-text-secondary)] text-wrap max-w-[70%]">Q{q.id}: {q.question}</span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className={`font-semibold text-xs ${
                  answers[i] === 3
                    ? "text-[var(--color-success)]"
                    : answers[i] === 0
                    ? "text-[var(--color-error)]"
                    : "text-[var(--color-text-primary)]"
                }`}>
                  {answers[i]}/3
                </span>
                <div className="flex gap-0.5">
                  {[0, 1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className={`w-1.5 h-1.5 rounded-full ${n <= answers[i] ? "bg-[var(--color-primary)]" : "bg-[var(--color-primary)]/20"}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 pt-3 border-t border-[var(--color-primary)]/10 flex items-center justify-between">
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">Total Score</span>
          <span className="font-serif text-xl text-[var(--color-text-primary)]">{score} / {totalQuestions * 3}</span>
        </div>
      </div>

      {/* Next steps */}
      <div className="rounded-card border border-[var(--color-primary)]/20 bg-[var(--color-surface)] p-5">
        <h3 className="font-serif text-lg text-[var(--color-text-primary)] mb-3">Your Next Steps</h3>
        <ul className="flex flex-col gap-2">
          {nextSteps.map((step, i) => (
            <li key={i} className="flex items-start gap-3">
              <div className="flex-shrink-0 w-5 h-5 rounded-full bg-[var(--color-primary)] text-white flex items-center justify-center text-xs font-bold mt-0.5">
                {i + 1}
              </div>
              <p className="text-sm text-[var(--color-text-primary)] leading-relaxed">{step}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  ) : (
    <Card className="text-center py-8">
      <p className="text-xs uppercase tracking-wider text-[var(--color-text-secondary)] mb-2">Ready to start?</p>
      <p className="font-serif text-xl text-[var(--color-text-primary)] mb-2">FIRE Readiness Quiz</p>
      <p className="text-sm text-[var(--color-text-secondary)]">
        Answer {totalQuestions} questions to discover your FI type and personalized next steps.
      </p>
    </Card>
  );

  const resultsSummary = finished
    ? `FI Type: ${fiType} — Score ${score}/${totalQuestions * 3}`
    : "Take the quiz to discover your FIRE readiness";

  return (
    <>
      <CalculatorActions calculatorName="FIRE Readiness Quiz" resultsSummary={resultsSummary} />
      <CalculatorShell header={header} left={left} right={right} />
    </>
  );
}