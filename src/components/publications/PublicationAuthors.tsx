import { Fragment } from 'react';
import type { Author } from '@/types/publication';
import { cn } from '@/lib/utils';
import websites from '../../../content/author-websites.json';

const authorWebsites = new Map(Object.entries(websites));

export default function PublicationAuthors({ authors }: { authors: Author[] }) {
    return authors.map((author, index) => {
        const website = authorWebsites.get(author.name);
        const highlighted = Boolean(website || author.isHighlighted);
        const className = cn(
            highlighted && 'font-semibold text-accent',
            author.isCoAuthor && 'underline underline-offset-4',
            author.isCoAuthor && (highlighted ? 'decoration-accent' : 'decoration-neutral-400'),
        );

        return (
            <Fragment key={index}>
                {website ? (
                    <a href={website} target="_blank" rel="noopener noreferrer" className={cn(className, 'hover:underline')}>
                        {author.name}
                    </a>
                ) : (
                    <span className={className}>{author.name}</span>
                )}
                {author.isCorresponding && <sup className={highlighted ? 'text-accent' : undefined}>†</sup>}
                {index < authors.length - 1 && ', '}
            </Fragment>
        );
    });
}
