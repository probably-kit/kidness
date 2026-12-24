import { phoneDestination } from "../contacts.js";
import styles from "../styles/layout.module.css";
import { usePublicSite } from "./PublicLayout.js";

export function CallLink({ phone, showNumber = false }: { phone?: string; showNumber?: boolean }) {
  const { messages } = usePublicSite();
  const href = phoneDestination(phone);
  if (!href) return <span className={styles.callPending}>{messages.contacts.phonePending}</span>;

  return (
    <a className={styles.callLink} href={href}>
      {showNumber ? phone : messages.actions.call}
    </a>
  );
}

