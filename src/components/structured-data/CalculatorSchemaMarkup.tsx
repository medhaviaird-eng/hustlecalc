/**
 * Calculator schema markup for Google rich results.
 */

export interface CalculatorMetadata {
  name: string
  description: string
  url: string
  category: string
}

// Alias — many pages import CalculatorSchema
export const CalculatorSchema = CalculatorSchemaMarkup

export function CalculatorSchemaMarkup({ metadata }: { metadata: CalculatorMetadata }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: metadata.name,
    description: metadata.description,
    url: `https://grindstack.io${metadata.url}`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    provider: {
      '@type': 'Organization',
      name: 'GrindStack',
      url: 'https://grindstack.io',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
<<<<<<< Updated upstream
=======
}

export function HowToSchemaMarkup({
  name,
  steps,
}: {
  name: string
  steps: Array<{ name: string; text: string }>
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
>>>>>>> Stashed changes
}