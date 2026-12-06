import ReactMarkdown from 'react-markdown';
import type { SectionConfig } from './HomePageClient';

export default function WorkshopAnnouncement({ section }: { section: SectionConfig }) {
  const headingId = `${section.id}-title`;
  return (
    <section id={section.id} aria-labelledby={headingId}
      className="scroll-mt-28">
      <h2 id={headingId} className="mb-2 border-s-2 border-accent ps-3 font-serif text-2xl font-bold text-primary">{section.title}</h2>
      <div className="space-y-2 text-neutral-700 leading-relaxed">
        <ReactMarkdown>{section.content}</ReactMarkdown>
      </div>
      {section.credits && (
        <details className="mt-2 text-sm leading-relaxed text-neutral-600">
          <summary className="w-fit cursor-pointer rounded-sm font-medium marker:text-amber-700 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 dark:marker:text-accent">
            Workshop details &amp; organizers
          </summary>
          {section.workshop_title && <p className="mt-2 font-medium">{section.workshop_title}</p>}
          <div className="mt-1.5"><ReactMarkdown>{section.credits}</ReactMarkdown></div>
        </details>
      )}
    </section>
  );
}
