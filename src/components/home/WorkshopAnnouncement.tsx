import ReactMarkdown from 'react-markdown';
import type { SectionConfig } from './HomePageClient';

export default function WorkshopAnnouncement({ section }: { section: SectionConfig }) {
  const headingId = `${section.id}-title`;
  return (
    <section id={section.id} aria-labelledby={headingId}
      className="scroll-mt-28 border-s-2 border-accent bg-accent/5 px-4 py-3.5 sm:px-5">
      <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-amber-800 dark:text-amber-300">
        {section.label}
      </p>
      <h2 id={headingId} className="mb-2 font-serif text-2xl font-bold text-primary">{section.title}</h2>
      <div className="space-y-2 text-neutral-700 leading-relaxed">
        <ReactMarkdown>{section.content}</ReactMarkdown>
      </div>
      {section.credits && (
        <details className="mt-3 text-sm leading-relaxed text-neutral-600">
          <summary className="w-fit cursor-pointer rounded-sm font-medium marker:text-amber-700 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 dark:marker:text-accent">
            Organizers
          </summary>
          <div className="mt-1.5"><ReactMarkdown>{section.credits}</ReactMarkdown></div>
        </details>
      )}
    </section>
  );
}
