import { Link, useParams } from "react-router-dom";
import { brandedTitle } from "../../../shared/src/messages.js";
import { missingMetadata } from "../../../shared/src/metadata.js";
import { browserMetadata, useRouteMetadata } from "../components/RouteMetadata.js";
import { getPublicKitten, usePublicRequest } from "../api.js";
import { CallLink } from "../components/CallLink.js";
import { Gallery } from "../components/Gallery.js";
import { usePublicSite } from "../components/PublicLayout.js";
import { RequestState } from "../components/RequestState.js";
import styles from "../styles/kittens.module.css";
import { NotFound } from "./NotFound.js";

export function KittenDetail() {
  const { id = "" } = useParams();
  const { locale, messages, contacts } = usePublicSite();
  const { request, retry } = usePublicRequest(getPublicKitten, id);
  const metadata = request.state === "ready"
    ? request.data ? browserMetadata(locale, request.data) : missingMetadata(locale)
    : request.state === "error"
      ? { locale, title: brandedTitle(messages.request.error), noindex: true }
      : undefined;
  useRouteMetadata(metadata);

  if (request.state !== "ready") {
    return <div className={styles.catalogue}><RequestState state={request.state} retry={retry} /></div>;
  }
  if (!request.data) return <NotFound />;

  const kitten = request.data;
  const birthDate = new Intl.DateTimeFormat(locale, { dateStyle: "short", timeZone: "UTC" })
    .format(new Date(`${kitten.birthDate}T00:00:00Z`));

  return (
    <article className={styles.detail}>
      <div>
        <Link className={styles.back} to={`/${locale}/kittens`}>{messages.actions.backToKittens}</Link>
        <h1>{kitten.name}</h1>
        <dl>
          <dt>{messages.fields.sex}</dt>
          <dd>{messages.sex[kitten.sex]}</dd>
          <dt>{messages.fields.colour}</dt>
          <dd>{messages.colour[kitten.colour]}</dd>
          <dt>{messages.fields.birthDate}</dt>
          <dd><time dateTime={kitten.birthDate}>{birthDate}</time></dd>
          <dt>{messages.fields.status}</dt>
          <dd>{messages.status[kitten.status]}</dd>
        </dl>
        <CallLink phone={contacts.phone} />
      </div>
      <Gallery key={kitten.id} name={kitten.name} photos={kitten.photos} />
    </article>
  );
}


