"use client";

import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface GuideCardProps extends Omit<HTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  category: string;
  readingTime: string;
  title: string;
  excerpt: string;
}

export function GuideCard({
  href,
  category,
  readingTime,
  title,
  excerpt,
  className,
  ...props
}: GuideCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "group block bg-[var(--color-surface)] rounded-card border border-[var(--color-primary)]/20 p-5",
        "no-underline transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-card",
        className
      )}
      {...props}
    >
      {/* Category badge + reading time */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-medium text-[var(--color-text-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full leading-none">
          {category}
        </span>
        <span className="text-xs text-[var(--color-text-secondary)]">{readingTime}</span>
      </div>

      {/* Title */}
      <h3 className="font-serif text-xl text-[var(--color-text-primary)] group-hover:text-[var(--color-text-primary)] transition-colors mb-2 leading-snug">
        {title}
      </h3>

      {/* Excerpt */}
      <p className="text-sm text-[var(--color-text-secondary)] line-clamp-3 leading-relaxed">
        {excerpt}
      </p>
    </Link>
  );
}
