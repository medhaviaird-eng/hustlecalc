import { describe, it, expect } from 'vitest';
import {
  generateFAQSchema,
  generateSoftwareAppSchema,
  generateBreadcrumbSchema,
  generateArticleSchema,
} from '@/lib/schemas';

// =============================================================================
// generateFAQSchema tests
// =============================================================================

describe('generateFAQSchema', () => {
  it('generates valid FAQPage schema', () => {
    const schema = generateFAQSchema([
      { question: 'What is a mortgage?', answer: 'A loan to buy property.' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('FAQPage');
    expect(parsed.mainEntity).toHaveLength(1);
    expect(parsed.mainEntity[0]['@type']).toBe('Question');
    expect(parsed.mainEntity[0].name).toBe('What is a mortgage?');
    expect(parsed.mainEntity[0].acceptedAnswer['@type']).toBe('Answer');
    expect(parsed.mainEntity[0].acceptedAnswer.text).toBe('A loan to buy property.');
  });

  it('escapes HTML in question', () => {
    const schema = generateFAQSchema([
      { question: '<script>alert("xss")</script>', answer: 'Safe answer' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity[0].name).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('escapes HTML in answer', () => {
    const schema = generateFAQSchema([
      { question: 'Safe question', answer: '<img src=x onerror=alert(1)>' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity[0].acceptedAnswer.text).toBe('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('handles multiple FAQ items', () => {
    const schema = generateFAQSchema([
      { question: 'Q1', answer: 'A1' },
      { question: 'Q2', answer: 'A2' },
      { question: 'Q3', answer: 'A3' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity).toHaveLength(3);
  });

  it('handles empty array', () => {
    const schema = generateFAQSchema([]);
    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity).toHaveLength(0);
  });

  it('handles special characters', () => {
    const schema = generateFAQSchema([
      { question: 'Q & A', answer: 'A "quoted" string' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity[0].name).toBe('Q &amp; A');
    expect(parsed.mainEntity[0].acceptedAnswer.text).toBe('A &quot;quoted&quot; string');
  });

  it('handles apostrophes', () => {
    const schema = generateFAQSchema([
      { question: "It's a test", answer: "That's fine" },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.mainEntity[0].name).toBe("It&#39;s a test");
    expect(parsed.mainEntity[0].acceptedAnswer.text).toBe("That&#39;s fine");
  });
});

// =============================================================================
// generateSoftwareAppSchema tests
// =============================================================================

describe('generateSoftwareAppSchema', () => {
  it('generates valid SoftwareApplication schema', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Mortgage Calculator',
      description: 'Calculate your monthly mortgage payments',
      url: 'https://example.com/mortgage',
    });

    const parsed = JSON.parse(schema);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('SoftwareApplication');
    expect(parsed.name).toBe('Mortgage Calculator');
    expect(parsed.description).toBe('Calculate your monthly mortgage payments');
    expect(parsed.url).toBe('https://example.com/mortgage');
  });

  it('defaults category to Finance', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Test App',
      description: 'Test',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.applicationCategory).toBe('Finance');
  });

  it('uses custom category when provided', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Test App',
      description: 'Test',
      url: 'https://example.com',
      category: 'Utilities',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.applicationCategory).toBe('Utilities');
  });

  it('sets operating system to All', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Test',
      description: 'Test',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.operatingSystem).toBe('All');
  });

  it('includes free offer', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Test',
      description: 'Test',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.offers['@type']).toBe('Offer');
    expect(parsed.offers.price).toBe('0');
    expect(parsed.offers.priceCurrency).toBe('USD');
  });

  it('escapes HTML in name', () => {
    const schema = generateSoftwareAppSchema({
      name: '<script>alert(1)</script>',
      description: 'Safe',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.name).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('escapes HTML in description', () => {
    const schema = generateSoftwareAppSchema({
      name: 'Safe Name',
      description: '<img src=x onerror=alert(1)>',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.description).toBe('&lt;img src=x onerror=alert(1)&gt;');
  });
});

// =============================================================================
// generateBreadcrumbSchema tests
// =============================================================================

describe('generateBreadcrumbSchema', () => {
  it('generates valid BreadcrumbList schema', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Tools', url: '/tools' },
      { name: 'Mortgage', url: '/tools/mortgage' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('BreadcrumbList');
    expect(parsed.itemListElement).toHaveLength(3);
  });

  it('sets correct positions', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Tools', url: '/tools' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].position).toBe(1);
    expect(parsed.itemListElement[1].position).toBe(2);
  });

  it('escapes HTML in name', () => {
    const schema = generateBreadcrumbSchema([
      { name: '<script>alert(1)</script>', url: '/' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].name).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('allows https URLs', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'External', url: 'https://external.com/page' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].item).toBe('https://external.com/page');
  });

  it('allows http URLs', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'HTTP', url: 'http://example.com/page' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].item).toBe('http://example.com/page');
  });

  it('allows relative URLs starting with /', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Relative', url: '/tools/mortgage' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].item).toBe('/tools/mortgage');
  });

  it('falls back to # for invalid protocols', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Invalid', url: 'javascript:alert(1)' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].item).toBe('#');
  });

  it('falls back to # for data: URLs', () => {
    const schema = generateBreadcrumbSchema([
      { name: 'Data', url: 'data:text/html,<script>alert(1)</script>' },
    ]);

    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement[0].item).toBe('#');
  });

  it('handles empty array', () => {
    const schema = generateBreadcrumbSchema([]);
    const parsed = JSON.parse(schema);
    expect(parsed.itemListElement).toHaveLength(0);
  });
});

// =============================================================================
// generateArticleSchema tests
// =============================================================================

describe('generateArticleSchema', () => {
  it('generates valid Article schema', () => {
    const schema = generateArticleSchema({
      title: 'How to Save Money',
      description: 'Tips for saving money',
      url: 'https://example.com/article',
    });

    const parsed = JSON.parse(schema);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('Article');
    expect(parsed.headline).toBe('How to Save Money');
    expect(parsed.description).toBe('Tips for saving money');
    expect(parsed.url).toBe('https://example.com/article');
  });

  it('uses custom publish date when provided', () => {
    const schema = generateArticleSchema({
      title: 'Test',
      description: 'Test',
      url: 'https://example.com',
      publishDate: '2024-01-15',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.datePublished).toBe('2024-01-15');
  });

  it('uses current date when publish date not provided', () => {
    const before = new Date().toISOString();
    const schema = generateArticleSchema({
      title: 'Test',
      description: 'Test',
      url: 'https://example.com',
    });
    const after = new Date().toISOString();

    const parsed = JSON.parse(schema);
    expect(parsed.datePublished).toBeDefined();
    expect(parsed.datePublished >= before).toBe(true);
    expect(parsed.datePublished <= after).toBe(true);
  });

  it('defaults author to GrindStack', () => {
    const schema = generateArticleSchema({
      title: 'Test',
      description: 'Test',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.author.name).toBe('GrindStack');
  });

  it('uses custom author when provided', () => {
    const schema = generateArticleSchema({
      title: 'Test',
      description: 'Test',
      url: 'https://example.com',
      author: 'John Doe',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.author.name).toBe('John Doe');
  });

  it('includes publisher with logo', () => {
    const schema = generateArticleSchema({
      title: 'Test',
      description: 'Test',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.publisher['@type']).toBe('Organization');
    expect(parsed.publisher.name).toBe('GrindStack');
    expect(parsed.publisher.logo['@type']).toBe('ImageObject');
    expect(parsed.publisher.logo.url).toBe('/favicon.svg');
  });

  it('escapes HTML in title', () => {
    const schema = generateArticleSchema({
      title: '<script>alert(1)</script>',
      description: 'Safe',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.headline).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('escapes HTML in description', () => {
    const schema = generateArticleSchema({
      title: 'Safe Title',
      description: '<img src=x onerror=alert(1)>',
      url: 'https://example.com',
    });

    const parsed = JSON.parse(schema);
    expect(parsed.description).toBe('&lt;img src=x onerror=alert(1)&gt;');
  });
});

// =============================================================================
// Cross-schema security tests
// =============================================================================

describe('schema XSS prevention', () => {
  const xssPayloads = [
    '<script>alert("xss")</script>',
    '<img src=x onerror=alert(1)>',
    '<svg onload=alert(1)>',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    "onclick=alert(1)",
    '<a href="javascript:alert(1)">',
  ];

  it('prevents XSS in FAQ schema', () => {
    for (const payload of xssPayloads) {
      const schema = generateFAQSchema([{ question: payload, answer: 'test' }]);
      const parsed = JSON.parse(schema);
      // Content should be HTML-escaped
      expect(parsed.mainEntity[0].name).not.toContain('<script>');
      expect(parsed.mainEntity[0].name).not.toContain('javascript:');
    }
  });

  it('prevents XSS in SoftwareApp schema', () => {
    for (const payload of xssPayloads) {
      const schema = generateSoftwareAppSchema({
        name: payload,
        description: payload,
        url: 'https://example.com',
      });
      const parsed = JSON.parse(schema);
      expect(parsed.name).not.toContain('<script>');
      expect(parsed.description).not.toContain('<script>');
    }
  });

  it('prevents XSS in Breadcrumb schema', () => {
    for (const payload of xssPayloads) {
      const schema = generateBreadcrumbSchema([{ name: payload, url: payload }]);
      const parsed = JSON.parse(schema);
      // Names should be escaped
      expect(parsed.itemListElement[0].name).not.toContain('<script>');
      expect(parsed.itemListElement[0].name).not.toContain('javascript:');
    }
  });

  it('prevents XSS in Article schema', () => {
    for (const payload of xssPayloads) {
      const schema = generateArticleSchema({
        title: payload,
        description: payload,
        url: 'https://example.com',
      });
      const parsed = JSON.parse(schema);
      expect(parsed.headline).not.toContain('<script>');
      expect(parsed.description).not.toContain('<script>');
    }
  });
});