import { getSection, Passage } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function Breed() {
  const { locale } = usePublicSite();
  return (
    <div className={styles.editorial}>
      <Passage section={getSection(locale, "breed")} headingLevel={1} />
      <Passage section={getSection(locale, "health")} headingLevel={2} />
      <Passage section={getSection(locale, "importantInformation")} headingLevel={2} />
    </div>
  );
}
