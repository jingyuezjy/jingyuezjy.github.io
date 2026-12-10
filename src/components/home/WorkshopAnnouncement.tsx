import ReactMarkdown from 'react-markdown';
import type { SectionConfig } from './HomePageClient';

export default function WorkshopAnnouncement({ section }: { section: SectionConfig }) {
  const headingId = `${section.id}-title`;
  return (
    <section id={section.id} aria-labelledby={headingId}
      className="grid scroll-mt-28 items-baseline gap-y-2 sm:grid-cols-[max-content_minmax(0,1fr)] sm:gap-x-5">
      <h2 id={headingId} className="font-serif text-lg italic text-primary">{section.title}</h2>
      <div>
        <div className="space-y-2 text-neutral-700 leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:decoration-accent [&_a]:underline-offset-4 hover:[&_a]:decoration-2">
          <ReactMarkdown>{section.content}</ReactMarkdown>
        </div>
        {section.credits && (
          <details className="mt-1 text-sm leading-relaxed text-neutral-600">
            <summary className="w-fit cursor-pointer py-1 underline decoration-accent underline-offset-4 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2">
              Organizers
            </summary>
            <div className="mt-1"><ReactMarkdown>{section.credits}</ReactMarkdown></div>
          </details>
        )}
      </div>
    </section>
  );
}
