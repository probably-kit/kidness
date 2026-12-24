import { Link } from "react-router-dom";
import { CallLink } from "../components/CallLink.js";
import { getHomeIntro } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function Home() {
  const { locale, messages, contacts } = usePublicSite();
  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className={styles.heroTitle}>{messages.homeTitle}</h1>
          <span className={styles.yarn} aria-hidden="true" />
          <p>{getHomeIntro(locale)}</p>
          <div className={styles.actions}>
            <Link className={styles.primaryAction} to={`/${locale}/kittens`}>{messages.nav.kittens}</Link>
            <Link className={styles.secondaryAction} to={`/${locale}/about`}>{messages.nav.about}</Link>
            {contacts.phone && <CallLink phone={contacts.phone} />}
          </div>
        </div>
        <figure className={styles.heroPhoto}>
          <img
            src={`${import.meta.env.BASE_URL}images/hero.webp`}
            alt={messages.editorial.hero}
            width={900}
            height={1125}
            fetchPriority="high"
          />
        </figure>
      </section>
      <section className={styles.availability}>
        <h2>{messages.groups.available}</h2>
        <p>{messages.emptyAvailability}</p>
        <CallLink phone={contacts.phone} />
      </section>
    </>
  );
}
