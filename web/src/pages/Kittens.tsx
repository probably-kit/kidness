import { statuses } from "../../../shared/src/catalog.js";
import { listPublicKittens, usePublicRequest } from "../api.js";
import { KittenGroup } from "../components/KittenGroup.js";
import { getSection, Passage } from "../components/Passage.js";
import { usePublicSite } from "../components/PublicLayout.js";
import { RequestState } from "../components/RequestState.js";
import styles from "../styles/kittens.module.css";

export function Kittens() {
  const { locale, messages } = usePublicSite();
  const { request, retry } = usePublicRequest(listPublicKittens);

  return (
    <div className={styles.catalogue}>
      <h1>{messages.nav.kittens}</h1>
      {request.state === "ready" ? (
        statuses.map((status) => (
          <KittenGroup
            key={status}
            status={status}
            kittens={request.data.filter((kitten) => kitten.status === status)}
          />
        ))
      ) : <RequestState state={request.state} retry={retry} />}
      <Passage section={getSection(locale, "ourKittens")} headingLevel={2} />
    </div>
  );
}
