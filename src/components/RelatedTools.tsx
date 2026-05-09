import Link from "next/link";

export interface RelatedTool {
  name: string;
  slug: string;
  description?: string;
}

interface RelatedToolsProps {
  tools: RelatedTool[];
  title?: string;
}

export function RelatedTools({ tools, title = "Related Tools" }: RelatedToolsProps) {
  if (tools.length === 0) return null;

  return (
    <div className="mt-12 pt-8 border-t border-primary/10">
      <h3 className="font-serif text-lg text-primary mb-4">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tools.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="group flex items-start gap-3 p-4 bg-surface rounded-card border border-primary/20 no-underline transition-all duration-200 hover:border-primary/40 hover:shadow-card"
          >
            <div className="flex-1 min-w-0">
              <h4 className="font-sans font-semibold text-sm text-primary group-hover:text-primary truncate">
                {tool.name}
              </h4>
              {tool.description && (
                <p className="text-xs text-secondary mt-0.5 line-clamp-2">{tool.description}</p>
              )}
            </div>
            <svg
              className="flex-shrink-0 mt-0.5 text-secondary group-hover:text-primary transition-colors"
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3 8h10M9 4l4 4-4 4"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}
