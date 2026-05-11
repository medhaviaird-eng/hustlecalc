import type { Metadata } from 'next';

/**
 * Escapes HTML special characters to prevent XSS when content is rendered.
 * Also neutralizes javascript: and data: protocols.
 */
function escapeHtml(str: string): string {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  // Neutralize dangerous protocols before HTML escaping
  const neutralized = String(str).replace(/(javascript|data):/gi, '_proto_');
  return neutralized.replace(/[&<>"']/g, (chr) => htmlEscapes[chr]);
}

/**
 * Generates a JSON-LD FAQPage schema for Google search FAQ rich results.
 * Text fields are HTML-escaped to prevent XSS via schema injection.
 */
export function generateFAQSchema(
  faqItems: { question: string; answer: string }[]
): string {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: escapeHtml(item.question),
      acceptedAnswer: {
        '@type': 'Answer',
        text: escapeHtml(item.answer),
      },
    })),
  };

  return JSON.stringify(schema);
}

/**
 * Generates a JSON-LD SoftwareApplication schema for Google search software listings.
 * Text fields are HTML-escaped to prevent XSS.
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
    name: escapeHtml(name),
    description: escapeHtml(description),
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
 * Text fields are HTML-escaped to prevent XSS.
 * URLs are validated to prevent javascript: and other dangerous protocols.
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
      name: escapeHtml(item.name),
      // Validate URL protocol to prevent javascript: injection
      item: /^(https?:|\/)/.test(item.url) ? item.url : '#',
    })),
  };

  return JSON.stringify(schema);
}

/**
 * Generates a JSON-LD Article schema for Google search article rich results.
 * Text fields are HTML-escaped to prevent XSS.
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
    headline: escapeHtml(title),
    description: escapeHtml(description),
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
