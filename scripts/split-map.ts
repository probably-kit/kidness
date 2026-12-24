import type { Locale } from "../shared/src/locale.js";
import type { SectionId } from "../shared/src/sections.js";

// One-based inclusive source line ranges from PLAN.md.
export const splitMap = {
  fi: [
    ["about","H1, P3-8, P10-18, P20-24, P26-28, P30"],
    ["ourKittens","H32, P34-38, P40, L41-47, P49-50, P52-56"],
    ["breed","H58, P60-69, P70-72, P73-81, P82-89"],
    ["health","H91, P92-98, P99-102"],
    ["importantInformation","H103, S104, P105-109, S110, P111-117, P118-121"],
    ["whyUs","H123, P124, S126, P127-131, S133, P134-138, S140, P141-144, S146, P147-152, P154-157, P158, L159-164, P165-166"],
  ],
  en: [
    ["about","H1, P2-3, P5-7, P9-10, P12-14, P16-19, P21-22, P24-26, P28-30"],
    ["ourKittens","H32, P34-36, P38-40, P42, L43-49, P51-52, P54-55, P57-59"],
    ["breed","H61, P62-70, P72-83, P85-91"],
    ["health","H93, P94-98, P99-100, P101, L102-105"],
    ["importantInformation","H106, S107, P108-111, S112, P113-118, P119-122"],
    ["whyUs","H124, P125, S127, P128-133, S135, P136-140, S142, P143-146, S148, P149-151, P153-159, P161, L162-167, P169-171"],
  ],
  ru: [
    ["about","H1, P3-10, P12-18, P20-29, P31-32"],
    ["ourKittens","H34, P36-40, P42-45, P47-50"],
    ["breed","H52, P54-60, P62-64, P66-75, P77-82"],
    ["health","H84, P86-96"],
    ["importantInformation","H98, I100-103, I105-114"],
    ["whyUs","H116, P117, P118-123, P124-128, P129-131, P132-140, P141-147"],
  ],
} as const satisfies Record<Locale, readonly (readonly [SectionId, string])[]>;

export const homeMap = {
  fi: { first: 3, last: 4 },
  en: { first: 2, last: 3 },
  ru: { first: 3, last: 5, end: "занятием для души." },
} as const satisfies Record<Locale, { first: number; last: number; end?: string }>;
