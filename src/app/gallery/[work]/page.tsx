import Link from 'next/link';
import { notFound } from 'next/navigation';
import { artworks } from '../artworks';
import styles from '../gallery.module.css';

type Props = { params: Promise<{ work: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return artworks.map(({ slug }) => ({ work: slug }));
}

export async function generateMetadata({ params }: Props) {
  const { work } = await params;
  const art = artworks.find(item => item.slug === work);
  return { title: art?.title, description: art?.description };
}

export default async function ArtworkPage({ params }: Props) {
  const { work } = await params;
  const art = artworks.find(item => item.slug === work);
  if (!art) notFound();
  const canvas = `/art/${art.slug}/index.html`;

  return (
    <div className={styles.viewer}>
      <Link href="/gallery/" className={styles.back}>← Gallery</Link>
      <div className={styles.viewerHead}>
        <h1>{art.title}</h1>
        <div className={styles.tools}>
          <a href={canvas}>Open canvas ↗</a>
          <a href={art.source} target="_blank" rel="noreferrer">Source ↗</a>
        </div>
      </div>
      <p className={styles.artistNote}>{art.artistNote}</p>
      <iframe src={canvas} title={art.title} className={styles.frame}
        allow={art.slug === 'broken-dream' ? 'camera' : undefined} />
      {art.inspiration && (
        <p className={styles.credit}>
          Inspired by {art.inspiration.artist}’s <a href={art.inspiration.url}><cite>{art.inspiration.title}</cite> ({art.inspiration.year})</a>.
        </p>
      )}
    </div>
  );
}
