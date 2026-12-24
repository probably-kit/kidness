import { z } from "zod";
import { fieldsSchema, statusSchema } from "./catalog.js";

export { editSchema, fieldsSchema } from "./catalog.js";
export type { Edit, Fields } from "./catalog.js";

export const idSchema = z.uuid();
export const kittenParamsSchema = z.strictObject({ id: idSchema });
export const catalogQuerySchema = z.strictObject({ status: statusSchema.optional() });
export const photoParamsSchema = z.strictObject({
  photoId: idSchema,
  width: z.string().regex(/^[1-9][0-9]*$/).transform(Number).pipe(z.int().positive()),
});
export const kittenPhotoParamsSchema = kittenParamsSchema.extend({ photoId: idSchema });

export const photoVariantSchema = z.strictObject({
  url: z.string().min(1),
  width: z.int().positive(),
  height: z.int().positive(),
});
export const photoSchema = z.strictObject({
  id: idSchema,
  variants: z.array(photoVariantSchema).min(1),
});
export const kittenSchema = fieldsSchema.extend({
  id: idSchema,
  photos: z.array(photoSchema).min(1),
});
export const adminKittenSchema = kittenSchema.extend({
  photos: z.array(photoSchema),
  published: z.boolean(),
}).refine((kitten) => !kitten.published || kitten.photos.length > 0, {
  path: ["photos"],
  message: "A published kitten requires a photo",
});

export const sessionSchema = z.strictObject({
  authenticated: z.boolean(),
  csrfToken: z.string().min(1),
});
export const loginSchema = z.strictObject({
  login: z.string().min(1),
  password: z.string().min(1),
});

// Check membership against this kitten's current photo IDs in the transaction.
export const orderSchema = z.strictObject({
  photoIds: z.array(idSchema).refine(
    (ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length,
    "Photo IDs must be unique",
  ),
});

export const errorCodes = [
  "INVALID_INPUT", "UNAUTHENTICATED", "CSRF", "NOT_FOUND",
  "PHOTO_REQUIRED", "ORDER_CONFLICT", "TOO_LARGE", "INVALID_IMAGE",
  "RATE_LIMITED", "INTERNAL",
] as const;
export const apiErrorSchema = z.strictObject({
  code: z.enum(errorCodes),
  field: z.string().min(1).optional(),
});

export type PhotoVariant = z.infer<typeof photoVariantSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type Kitten = z.infer<typeof kittenSchema>;
export type AdminKitten = z.infer<typeof adminKittenSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type Login = z.infer<typeof loginSchema>;
export type Order = z.infer<typeof orderSchema>;
export type ErrorCode = typeof errorCodes[number];
export type ApiError = z.infer<typeof apiErrorSchema>;
