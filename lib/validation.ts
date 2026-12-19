import { z } from "zod";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function ensureUniqueSlug(base: string, existingSlugs: string[]): string {
  const cleanBase = slugify(base) || "item";
  const taken = new Set(existingSlugs.map((s) => s.toLowerCase()));
  if (!taken.has(cleanBase)) return cleanBase;
  let counter = 2;
  while (taken.has(`${cleanBase}-${counter}`)) {
    counter += 1;
  }
  return `${cleanBase}-${counter}`;
}

export const imagePathSchema = z
  .string()
  .trim()
  .min(1, "Image path is required")
  .refine(
    (val) =>
      val.startsWith("/images/") &&
      !val.includes("..") &&
      /\.(jpg|jpeg|png|webp)$/i.test(val),
    "Invalid image path"
  );

export const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(4000),
  categoryId: z.string().trim().min(1),
  images: z.array(imagePathSchema).min(1, "At least one product image is required"),
  mainImage: imagePathSchema,
  price: z.number().finite().nonnegative(),
  originalPrice: z.number().finite().nonnegative().nullable(),
  minPrice: z.number().finite().nonnegative().nullable(),
  maxPrice: z.number().finite().nonnegative().nullable(),
  sizes: z.array(z.string().trim().min(1).max(30)).default([]),
  colours: z.array(z.string().trim().min(1).max(40)).default([]),
  availability: z.enum(["available", "out_of_stock"]),
  isFeatured: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const productInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(140, "Product name is too long"),
    description: z
      .string()
      .trim()
      .min(4, "Please provide a short product description")
      .max(4000, "Description is too long"),
    categoryId: z.string().trim().min(1, "Please select a category"),
    images: z
      .array(imagePathSchema)
      .min(1, "Please upload at least one product image")
      .max(10, "Maximum 10 images allowed per product"),
    mainImage: imagePathSchema,
    price: z.coerce
      .number()
      .finite("Invalid selling price")
      .positive("Selling price must be greater than 0")
      .max(1000000, "Price is too large"),
    originalPrice: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().finite().positive().max(1000000).nullable()
    ),
    minPrice: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().finite().positive().max(1000000).nullable()
    ),
    maxPrice: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().finite().positive().max(1000000).nullable()
    ),
    sizes: z.array(z.string().trim().min(1).max(30)).default([]),
    colours: z.array(z.string().trim().min(1).max(40)).default([]),
    availability: z.enum(["available", "out_of_stock"]).default("available"),
    isFeatured: z.boolean().default(false),
  })
  .refine(
    (data) => {
      if (data.minPrice !== null && data.maxPrice !== null) {
        return data.maxPrice >= data.minPrice;
      }
      return true;
    },
    {
      message: "Maximum price must be greater than or equal to minimum price",
      path: ["maxPrice"],
    }
  );

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(90),
  description: z.string().trim().max(600),
  image: imagePathSchema,
  isActive: z.boolean(),
  createdAt: z.string().min(1),
});

export const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name is too long"),
  description: z
    .string()
    .trim()
    .max(600, "Description is too long")
    .default(""),
  image: imagePathSchema,
  isActive: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  heroTitle: z.string().trim().min(4).max(160),
  heroSubtitle: z.string().trim().min(4).max(260),
  heroImage: imagePathSchema,
  aboutText: z.string().trim().min(10).max(1500),
  contactAddress: z.string().trim().max(240).default(""),
  contactEmail: z
    .string()
    .trim()
    .email("Invalid email")
    .or(z.literal(""))
    .default(""),
  instagramUrl: z
    .string()
    .trim()
    .url("Invalid Instagram URL")
    .or(z.literal(""))
    .default(""),
  facebookUrl: z
    .string()
    .trim()
    .url("Invalid Facebook URL")
    .or(z.literal(""))
    .default(""),
  updatedAt: z.string().min(1),
});

export const productsFileSchema = z.object({
  products: z.array(productSchema),
});

export const categoriesFileSchema = z.object({
  categories: z.array(categorySchema),
});
