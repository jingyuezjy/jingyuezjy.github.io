'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { artworks } from './artworks';
import styles from './gallery.module.css';

type Artwork = (typeof artworks)[number];

export default function GalleryWork({ art, first }: { art: Artwork; first: boolean }) {
  const cover = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [showFrame, setShowFrame] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!art.liveCover || art.proceduralCover || !cover.current) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    function update() {
      const visible = inView && !document.hidden && !motion.matches;
      setShowFrame(visible);
      if (!visible) setReady(false);
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    function onMessage(event: MessageEvent) {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow
          && event.data?.type === 'gallery-preview-ready') setReady(true);
    }
    window.addEventListener('message', onMessage);
    observer.observe(cover.current);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('message', onMessage);
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [art.liveCover, art.proceduralCover]);

  function movePreview(event: PointerEvent<HTMLElement>) {
    if (!ready || !cover.current || event.pointerType === 'touch') return;
    const bounds = cover.current.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
      frame.current?.contentWindow?.postMessage({ type: 'gallery-pointer', x, y }, location.origin);
    }
  }

  return (
    <article className={styles.work} onPointerMove={art.liveCover ? movePreview : undefined}>
      <div ref={cover} className={art.proceduralCover ? `${styles.media} ${styles.paintCover}` : styles.media}
        role={art.proceduralCover ? 'img' : undefined} aria-label={art.proceduralCover ? art.alt : undefined}>
        {!art.proceduralCover && (
          <Image src={`/art/${art.slug}/cover.webp`} alt={art.alt}
            width={art.coverWidth} height={art.coverHeight}
            loading={first ? 'eager' : 'lazy'} className={styles.cover} />
        )}
        {(art.proceduralCover || showFrame) && (
          <iframe ref={frame} src={`/art/${art.slug}/index.html?preview`}
            loading={art.proceduralCover ? 'lazy' : undefined}
            title={`${art.title} preview`} tabIndex={-1} aria-hidden="true"
            className={styles.liveFrame} style={{ opacity: art.proceduralCover || ready ? 1 : 0 }} />
        )}
      </div>
      <div className={styles.caption}>
        <h2><Link href={`/gallery/${art.slug}/`} className={styles.workLink}>{art.title}</Link></h2>
        <p className={styles.description}>{art.description}</p>
        <span className={styles.play} aria-hidden="true">Play artwork ↗</span>
      </div>
    </article>
  );
}
