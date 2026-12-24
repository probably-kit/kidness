import { Link } from "react-router-dom";
import { listPublicKittens, usePublicRequest } from "../api.js";
import { KittenGroup } from "../components/KittenGroup.js";
import { RequestState } from "../components/RequestState.js";
import { CallLink } from "../components/CallLink.js";
import { getHomeIntro } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function Home() {
  const { locale, messages, contacts } = usePublicSite();
  const { request, retry } = usePublicRequest(listPublicKittens);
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
      <div className={styles.availability}>
        {request.state === "ready" ? (
          <KittenGroup status="available" kittens={request.data.filter(({ status }) => status === "available")} />
        ) : <RequestState state={request.state} retry={retry} />}
      </div>
    </>
  );
}
