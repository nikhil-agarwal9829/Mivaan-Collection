import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import {
  CATEGORIES_PATH,
  cleanupUnusedImages,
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

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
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
    const { data: catFile } = await readJsonFile<CategoriesFile>(
      CATEGORIES_PATH,
      categoriesFileSchema
    );
    const category = catFile.categories.find(
      (c) => c.id === input.categoryId || c.slug === input.categoryId
    );
    if (!category) {
      return NextResponse.json(
        { error: "Selected category does not exist." },
        { status: 400 }
      );
    }

    const { result } = await updateJsonFile<
      ProductsFile,
      { updated: Product; removedImages: string[] }
    >(
      PRODUCTS_PATH,
      productsFileSchema,
      (current) => {
        const index = current.products.findIndex((p) => p.id === id);
        if (index === -1) {
          throw new GitHubStorageError("NOT_FOUND", 404, "Product not found.");
        }

        const existing = current.products[index];
        const duplicateName = current.products.some(
          (p) =>
            p.id !== id &&
            p.name.toLowerCase() === input.name.toLowerCase() &&
            p.categoryId === category.id
        );
        if (duplicateName) {
          throw new GitHubStorageError(
            "BAD_REQUEST",
            409,
            "Another product with this name already exists in the selected category."
          );
        }

        const slug =
          existing.name === input.name
            ? existing.slug
            : ensureUniqueSlug(
                input.name,
                current.products.filter((p) => p.id !== id).map((p) => p.slug)
              );

        const nextImages = Array.from(new Set(input.images));
        const removedImages = existing.images.filter(
          (img) => !nextImages.includes(img)
        );

        const updated: Product = {
          ...existing,
          name: input.name,
          slug,
          description: input.description,
          categoryId: category.id,
          images: nextImages,
          mainImage: input.mainImage,
          price: input.price,
          originalPrice: input.originalPrice,
          minPrice: input.minPrice,
          maxPrice: input.maxPrice,
          sizes: input.sizes,
          colours: input.colours,
          availability: input.availability,
          isFeatured: input.isFeatured,
          updatedAt: new Date().toISOString(),
        };

        const nextProducts = [...current.products];
        nextProducts[index] = updated;
        return {
          nextData: { products: nextProducts },
          result: { updated, removedImages },
        };
      },
      `feat(product): update ${input.name}`
    );

    if (result.removedImages.length > 0) {
      await cleanupUnusedImages(result.removedImages);
    }

    revalidateCatalogue();
    return NextResponse.json({ ok: true, product: result.updated });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminRequest(req);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;

  try {
    const { result: deletedProduct } = await updateJsonFile<ProductsFile, Product>(
      PRODUCTS_PATH,
      productsFileSchema,
      (current) => {
        const target = current.products.find((p) => p.id === id);
        if (!target) {
          throw new GitHubStorageError("NOT_FOUND", 404, "Product not found.");
        }
        return {
          nextData: { products: current.products.filter((p) => p.id !== id) },
          result: target,
        };
      },
      `chore(product): delete ${id}`
    );

    const removedImages = await cleanupUnusedImages([
      deletedProduct.mainImage,
      ...deletedProduct.images,
    ]);

    revalidateCatalogue();
    return NextResponse.json({
      ok: true,
      deletedId: id,
      removedImages,
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete product." },
      { status: 500 }
    );
  }
}
