export const sectionIds = ["about","ourKittens","breed","health","importantInformation","whyUs"] as const;
export type SectionId = typeof sectionIds[number];

export interface ContentBlock {
  kind: "heading" | "subheading" | "paragraph" | "numberedItem" | "listItem";
  text: string;
}

export interface ContentSection {
  id: SectionId;
  blocks: readonly ContentBlock[];
}

export interface LocaleContent {
  homeIntro: string;
  sections: readonly ContentSection[];
}
