import type { Status } from "../../../shared/src/catalog.js";
import type { Kitten } from "../../../shared/src/contracts.js";
import { CallLink } from "./CallLink.js";
import { KittenCard } from "./KittenCard.js";
import { usePublicSite } from "./PublicLayout.js";
import styles from "../styles/kittens.module.css";

export function KittenGroup({ status, kittens }: { status: Status; kittens: readonly Kitten[] }) {
  const { contacts, messages } = usePublicSite();
  if (status !== "available" && kittens.length === 0) return null;

  return (
    <section className={styles.group}>
      <h2>{messages.groups[status]}</h2>
      {kittens.length > 0 ? (
        <ul className={styles.cards} role="list">
          {kittens.map((kitten) => <KittenCard key={kitten.id} kitten={kitten} />)}
        </ul>
      ) : (
        <>
          <p>{messages.emptyAvailability}</p>
          <CallLink phone={contacts.phone} />
        </>
      )}
    </section>
  );
}
