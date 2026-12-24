import { getSection, Passage } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function About() {
  const { locale, messages } = usePublicSite();
  return (
    <div className={styles.about}>
      <Passage section={getSection(locale, "about")} headingLevel={1} />
      <figure className={styles.aboutPhoto}>
        <img
          src={`${import.meta.env.BASE_URL}images/about.webp`}
          alt={messages.editorial.about}
          width={480}
          height={600}
        />
      </figure>
    </div>
  );
}
