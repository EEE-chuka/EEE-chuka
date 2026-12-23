

import { z } from "zod";

const productCategories = [
  "MERCHANDISE",
  "ELECTRONICS",
  "ACCESSORIES",
  "BOOKS",
  "SERVICES",
  "OTHER",
] as const;

const whatsappNumberSchema = z
  .string()
  .trim()
  .regex(
    /^\+?[1-9]\d{7,14}$/,
    "Enter a valid WhatsApp number with country code, e.g. +254712345678"
  );

const optionalDescriptionSchema = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.string().trim().max(3000).optional()
);

export const productIdParamsSchema = z.object({
  id: z.string().trim().min(1, "Product ID is required"),
});

export const createProductSchema = z
  .object({
    name: z.string().trim().min(3).max(100),

    description: optionalDescriptionSchema,

    price: z.coerce.number().finite().positive().max(100000000),

    category: z.enum(productCategories).default("OTHER"),

    whatsappNumber: whatsappNumberSchema,
  })
  .strict();

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(3).max(100).optional(),

    description: optionalDescriptionSchema,

    price: z.coerce
      .number()
      .finite()
      .positive()
      .max(100000000)
      .optional(),

    category: z.enum(productCategories).optional(),

    whatsappNumber: whatsappNumberSchema.optional(),
  })
  .strict();

export const listProductsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(12),

  category: z.enum(productCategories).optional(),

  search: z.string().trim().max(100).optional(),
});

export type CreateProductInput = z.infer<
  typeof createProductSchema
>;

export type UpdateProductInput = z.infer<
  typeof updateProductSchema
>;

export type ListProductsQuery = z.infer<
  typeof listProductsQuerySchema
>;
