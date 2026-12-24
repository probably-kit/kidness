import { getSection, Passage } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function WhyUs() {
  const { locale } = usePublicSite();
  return (
    <div className={styles.editorial}>
      <Passage section={getSection(locale, "whyUs")} headingLevel={1} />
    </div>
  );
}
