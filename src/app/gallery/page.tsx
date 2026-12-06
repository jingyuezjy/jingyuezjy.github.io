import { artworks } from './artworks';
import GalleryWork from './GalleryWork';
import styles from './gallery.module.css';

export const metadata = { title: 'Gallery', description: 'Interactive artworks by Jingyue Zhang.' };

export default function Gallery() {
  return (
    <div className={styles.gallery}>
      <h1 className={styles.heading}>Gallery</h1>
      <div className={styles.collection}>
        {artworks.map((art, index) => (
          <GalleryWork key={art.slug} art={art} first={index === 0} />
        ))}
      </div>
    </div>
  );
}
