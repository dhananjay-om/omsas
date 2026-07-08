interface AccordionItem {
  title: string;
  content: string;
  icon?: string;
}

interface Props {
  items: AccordionItem[];
}

export function ProductAccordion({ items }: Props) {
  return (
    <div
      className="divide-y"
      style={{ borderColor: 'var(--color-border, #e5e7eb)' }}
    >
      {items.map((item, i) => (
        <details key={i} className="group">
          <summary className="flex items-center justify-between py-3 cursor-pointer list-none select-none">
            <span
              className="flex items-center gap-2 text-sm font-medium"
              style={{ color: 'var(--color-text)' }}
            >
              {item.icon && <span aria-hidden="true">{item.icon}</span>}
              {item.title}
            </span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              className="w-4 h-4 flex-shrink-0 transition-transform group-open:rotate-180"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              style={{ color: 'var(--color-muted)' }}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </summary>
          <div
            className="pb-4 text-sm leading-relaxed"
            style={{ color: 'var(--color-muted)' }}
          >
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}
