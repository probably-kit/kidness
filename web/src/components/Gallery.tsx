import { useState } from "react";
import type { Photo } from "../../../shared/src/contracts.js";
import { usePublicSite } from "./PublicLayout.js";
import styles from "../styles/kittens.module.css";

export function Gallery({ name, photos }: { name: string; photos: readonly Photo[] }) {
  const { messages } = usePublicSite();
  const [position, setPosition] = useState(0);
  const total = photos.length;
  const index = Math.min(position, total - 1);
  const photo = photos[index];
  const variant = photo?.variants[0];
  if (!photo || !variant) return null;

  const description = messages.gallery.photo({ name, n: index + 1, total });
  return (
    <figure className={styles.gallery}>
      <img
        src={variant.url}
        srcSet={photo.variants.map(({ url, width }) => `${url} ${width}w`).join(", ")}
        sizes="(max-width: 48rem) 100vw, 55vw"
        alt={description}
        width={variant.width}
        height={variant.height}
      />
      {total > 1 && (
        <figcaption className={styles.galleryControls}>
          <button type="button" onClick={() => setPosition((index + total - 1) % total)}>
            {messages.gallery.previous}
          </button>
          <span role="status">{description}</span>
          <button type="button" onClick={() => setPosition((index + 1) % total)}>
            {messages.gallery.next}
          </button>
        </figcaption>
      )}
    </figure>
  );
}
