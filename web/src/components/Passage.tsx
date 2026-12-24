import { type ReactElement } from "react";
import type { Locale } from "../../../shared/src/locale.js";
import type { ContentSection, LocaleContent, SectionId } from "../../../shared/src/sections.js";
import fi from "../content/fi.json";
import en from "../content/en.json";
import ru from "../content/ru.json";
import styles from "../styles/pages.module.css";

const contentByLocale: Record<Locale, LocaleContent> = {
  fi: fi as LocaleContent,
  en: en as LocaleContent,
  ru: ru as LocaleContent,
};

export function getHomeIntro(locale: Locale) {
  return contentByLocale[locale].homeIntro;
}

export function getSection(locale: Locale, id: SectionId) {
  const section = contentByLocale[locale].sections.find((section) => section.id === id);
  if (!section) throw new Error(`Missing ${locale} content section ${id}`);
  return section;
}

export function Passage({
  section,
  headingLevel,
}: {
  section: ContentSection;
  headingLevel: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? "h1" : "h2";
  const Subheading = headingLevel === 1 ? "h2" : "h3";
  const body: ReactElement[] = [];
  let list: { ordered: boolean; items: ReactElement[] } | undefined;

  function appendList() {
    if (!list) return;
    const List = list.ordered ? "ol" : "ul";
    body.push(<List key={body.length} className={styles.sourceList} role="list">{list.items}</List>);
    list = undefined;
  }

  for (const [index, block] of section.blocks.entries()) {
    if (block.kind === "listItem" || block.kind === "numberedItem") {
      const ordered = block.kind === "numberedItem";
      if (list?.ordered !== ordered) appendList();
      list ??= { ordered, items: [] };
      list.items.push(<li key={index}>{block.text}</li>);
      continue;
    }

    appendList();
    const Block = block.kind === "heading" ? Heading : block.kind === "subheading" ? Subheading : "p";
    body.push(<Block key={`block-${index}`}>{block.text}</Block>);
  }

  appendList();
  return <section className={styles.passage}>{body}</section>;
}

