import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import {
  CATEGORIES_PATH,
  getFreshCatalogue,
  PRODUCTS_PATH,
  revalidateCatalogue,
} from "@/lib/catalogue";
import { GitHubStorageError, readJsonFile, updateJsonFile } from "@/lib/github";
import {
  categoriesFileSchema,
  ensureUniqueSlug,
  productInputSchema,
  productsFileSchema,
} from "@/lib/validation";
import type { CategoriesFile, Product, ProductsFile } from "@/types/catalogue";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const auth = requireAdminRequest(req, { requireCsrf: false });
  if ("response" in auth) return auth.response;

  try {
    const { products, categories } = await getFreshCatalogue();
    return NextResponse.json({ products, categories });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to fetch products." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid product details." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (!input.images.includes(input.mainImage)) {
    input.images = [input.mainImage, ...input.images];
  }

  try {
    // Verify category exists in GitHub
    const { data: catFile } = await readJsonFile<CategoriesFile>(
      CATEGORIES_PATH,
      categoriesFileSchema
    );
    const category = catFile.categories.find(
      (c) => c.id === input.categoryId || c.slug === input.categoryId
    );
    if (!category) {
      return NextResponse.json(
        { error: "Selected category does not exist. Please select a valid category." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const { result: createdProduct } = await updateJsonFile<ProductsFile, Product>(
      PRODUCTS_PATH,
      productsFileSchema,
      (current) => {
        const duplicateName = current.products.some(
          (p) =>
            p.name.toLowerCase() === input.name.toLowerCase() &&
            p.categoryId === category.id
        );
        if (duplicateName) {
          throw new GitHubStorageError(
            "BAD_REQUEST",
            409,
            "A product with this name already exists in the selected category."
          );
        }

        const slug = ensureUniqueSlug(
          input.name,
          current.products.map((p) => p.slug)
        );
        const id = `prod-${Date.now().toString(36)}-${crypto
          .randomBytes(3)
          .toString("hex")}`;

        const product: Product = {
          id,
          name: input.name,
          slug,
          description: input.description,
          categoryId: category.id,
          images: Array.from(new Set(input.images)),
          mainImage: input.mainImage,
          price: input.price,
          originalPrice: input.originalPrice,
          minPrice: input.minPrice,
          maxPrice: input.maxPrice,
          sizes: input.sizes,
          colours: input.colours,
          availability: input.availability,
          isFeatured: input.isFeatured,
          createdAt: now,
          updatedAt: now,
        };

        return {
          nextData: { products: [product, ...current.products] },
          result: product,
        };
      },
      `feat(product): add ${input.name}`,
      { defaultIfMissing: { products: [] } }
    );

    revalidateCatalogue();
    return NextResponse.json({ ok: true, product: createdProduct }, { status: 201 });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not save product. Please try again." },
      { status: 500 }
    );
  }
}
