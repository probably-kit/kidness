export interface Contacts {
  phone?: string;
  email?: string;
  city?: string;
  socials?: readonly { name: string; url: string }[];
}

export function phoneDestination(phone?: string): string | undefined {
  const number = phone?.trim().replace(/[\s().-]/g, "");
  return number && /^\+?\d+$/.test(number) ? `tel:${number}` : undefined;
}

export const contacts: Contacts = {};

