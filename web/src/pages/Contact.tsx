import { CallLink } from "../components/CallLink.js";
import { usePublicSite } from "../components/PublicLayout.js";
import styles from "../styles/pages.module.css";

export function Contact() {
  const { contacts, messages } = usePublicSite();
  const labels = messages.contacts;
  const email = contacts.email?.trim();
  const city = contacts.city?.trim();

  return (
    <section className={styles.editorial}>
      <h1>{messages.nav.contact}</h1>
      <dl>
        <dt>{labels.phone}</dt>
        <dd><CallLink phone={contacts.phone} showNumber /></dd>
        <dt>{labels.email}</dt>
        <dd>{email ? <a href={`mailto:${email}`}>{email}</a> : labels.emailPending}</dd>
        <dt>{labels.city}</dt>
        <dd>{city || labels.cityPending}</dd>
        <dt>{labels.socials}</dt>
        <dd>
          {contacts.socials && contacts.socials.length > 0 ? (
            <ul>
              {contacts.socials.map(({ name, url }) => <li key={url}><a href={url}>{name}</a></li>)}
            </ul>
          ) : labels.socialsPending}
        </dd>
      </dl>
    </section>
  );
}
