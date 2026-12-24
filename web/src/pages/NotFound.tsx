import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/layout.module.css";

export function NotFound() {
  const { messages } = usePublicSite();
  return <section className={styles.message}><h1>{messages.request.notFound}</h1></section>;
}
