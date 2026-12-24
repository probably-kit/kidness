import { Link } from "react-router-dom";
import type { Kitten } from "../../../shared/src/contracts.js";
import { usePublicSite } from "./PublicLayout.js";
import styles from "../styles/kittens.module.css";

export function KittenCard({ kitten }: { kitten: Kitten }) {
  const { locale, messages } = usePublicSite();
  const cover = kitten.photos[0];
  const variant = cover?.variants[0];
  return (
    <li className={styles.card}>
      <Link to={`/${locale}/kittens/${kitten.id}`} className={styles.cardLink}>
        {cover && variant && (
          <img
            className={styles.cardPhoto}
            alt=""
            src={variant.url}
            srcSet={cover.variants.map(({ url, width }) => `${url} ${width}w`).join(", ")}
            sizes="(max-width: 39rem) 100vw, (max-width: 62rem) 50vw, 33vw"
            width={variant.width}
            height={variant.height}
            loading="lazy"
          />
        )}
        <h3>{kitten.name}</h3>
      </Link>
      <p>{messages.status[kitten.status]}</p>
    </li>
  );
}
