/**
 * Calculator schema markup for Google rich results.
 */

export interface CalculatorMetadata {
  name: string
  description: string
  url: string
  category?: string
}

interface PropsWithMetadata {
  metadata: CalculatorMetadata
}

interface PropsWithIndividual {
  name: string
  description: string
  url: string
  category?: string
}

export function CalculatorSchemaMarkup(props: PropsWithMetadata | PropsWithIndividual) {
  const { name, description, url, category } = 'metadata' in props ? props.metadata : props

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url,
    applicationCategory: category ?? 'FinanceApplication',
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'GBP',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  )
}

export const CalculatorSchema = CalculatorSchemaMarkup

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
}
