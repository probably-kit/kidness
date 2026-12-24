import { z } from "zod";

export const sexes = ["male", "female"] as const;
export const statuses = ["available", "reserved", "moved"] as const;
// Provisional local testing values. Replace with the owner's approved list before launch.
export const colours = ["black", "blue", "white"] as const;

export const sexSchema = z.enum(sexes);
export const statusSchema = z.enum(statuses);
export const colourSchema = z.enum(colours);

export type Sex = z.infer<typeof sexSchema>;
export type Status = z.infer<typeof statusSchema>;
export type Colour = z.infer<typeof colourSchema>;

const finlandDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Helsinki",
  calendar: "gregory",
  numberingSystem: "latn",
  dateStyle: "short",
});

export const birthDateSchema = z.iso.date().refine(
  (date) => date >= "0001-01-01" && date <= finlandDate.format(new Date()),
  "Birth date must be a calendar date on or before today in Finland",
);

export const fieldsSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  sex: sexSchema,
  colour: colourSchema,
  birthDate: birthDateSchema,
  status: statusSchema,
});

export const editSchema = fieldsSchema.partial().extend({
  published: z.boolean().optional(),
}).refine((edit) => Object.values(edit).some((value) => value !== undefined), "At least one field is required");

export type Fields = z.infer<typeof fieldsSchema>;
export type Edit = z.infer<typeof editSchema>;
