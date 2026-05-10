import type { Metadata } from "next";

interface CalculatorSchemaProps {
  name: string;
  description: string;
  url: string;
  slug: string;
}

export function CalculatorSchema({ name, description, url, slug }: CalculatorSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url,
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "GBP",
    },
    browserRequirements: "Requires JavaScript",
    softwareHelp: {
      "@type": "FAQPage",
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: url.replace(`/${slug}`, ""),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "UK Calculators",
          item: `${url.replace(`/${slug}`, "")}/tools/uk`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name,
        },
      ],
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}