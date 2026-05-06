import type { Metadata } from 'next';

/**
 * Generates a JSON-LD FAQPage schema for Google search FAQ rich results.
 */
export function generateFAQSchema(
  faqItems: { question: string; answer: string }[]
): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return JSON.stringify(schema);
}

/**
 * Generates a JSON-LD SoftwareApplication schema for Google search software listings.
 */
export function generateSoftwareAppSchema({
  name,
  description,
  url,
  category,
}: {
  name: string;
  description: string;
  url: string;
  category?: string;
}): string {
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name,
    description,
    url,
    applicationCategory: category ?? 'Finance',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  return JSON.stringify(schema);
}

/**
 * Generates a JSON-LD BreadcrumbList schema for Google breadcrumb rich results.
 */
export function generateBreadcrumbSchema(
  items: { name: string; url: string }[]
): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return JSON.stringify(schema);
}

/**
 * Generates a JSON-LD Article schema for Google search article rich results.
 */
export function generateArticleSchema({
  title,
  description,
  url,
  publishDate,
  author,
}: {
  title: string;
  description: string;
  url: string;
  publishDate?: string;
  author?: string;
}): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    url,
    datePublished: publishDate ?? new Date().toISOString(),
    author: {
      '@type': 'Organization',
      name: author ?? 'GrindStack',
    },
    publisher: {
      '@type': 'Organization',
      name: 'GrindStack',
      logo: {
        '@type': 'ImageObject',
        url: '/favicon.svg',
      },
    },
  };

  return JSON.stringify(schema);
}
