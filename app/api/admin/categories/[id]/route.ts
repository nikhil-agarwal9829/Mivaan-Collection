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
  categoryInputSchema,
  ensureUniqueSlug,
  productsFileSchema,
} from "@/lib/validation";
import type { CategoriesFile, Category, ProductsFile } from "@/types/catalogue";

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

  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category details." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    const { result } = await updateJsonFile<
      CategoriesFile,
      { updated: Category; oldImage: string | null }
    >(
      CATEGORIES_PATH,
      categoriesFileSchema,
      (current) => {
        const index = current.categories.findIndex((c) => c.id === id);
        if (index === -1) {
          throw new GitHubStorageError("NOT_FOUND", 404, "Category not found.");
        }

        const existing = current.categories[index];
        const duplicate = current.categories.some(
          (c) => c.id !== id && c.name.toLowerCase() === input.name.toLowerCase()
        );
        if (duplicate) {
          throw new GitHubStorageError(
            "BAD_REQUEST",
            409,
            "Another category already uses this name."
          );
        }

        const slug =
          existing.name === input.name
            ? existing.slug
            : ensureUniqueSlug(
                input.name,
                current.categories.filter((c) => c.id !== id).map((c) => c.slug)
              );

        const oldImage = existing.image !== input.image ? existing.image : null;
        const updated: Category = {
          ...existing,
          name: input.name,
          slug,
          description: input.description,
          image: input.image,
          isActive: input.isActive,
        };

        const next = [...current.categories];
        next[index] = updated;
        return {
          nextData: { categories: next },
          result: { updated, oldImage },
        };
      },
      `feat(category): update ${input.name}`
    );

    if (result.oldImage) {
      await cleanupUnusedImages([result.oldImage]);
    }

    revalidateCatalogue();
    return NextResponse.json({ ok: true, category: result.updated });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to update category." },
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
  let reassignTo = "";
  let cascadeDelete = false;

  try {
    const body = (await req.json()) as {
      reassignTo?: string;
      cascadeDelete?: boolean;
    };
    reassignTo = body?.reassignTo?.trim() || "";
    cascadeDelete = Boolean(body?.cascadeDelete);
  } catch {
    // Optional JSON body
  }

  try {
    const [{ data: catData }, { data: prodData }] = await Promise.all([
      readJsonFile<CategoriesFile>(CATEGORIES_PATH, categoriesFileSchema),
      readJsonFile<ProductsFile>(PRODUCTS_PATH, productsFileSchema),
    ]);

    const targetCategory = catData.categories.find((c) => c.id === id);
    if (!targetCategory) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    const assignedProducts = prodData.products.filter((p) => p.categoryId === id);

    if (assignedProducts.length > 0) {
      if (!reassignTo && !cascadeDelete) {
        return NextResponse.json(
          {
            code: "CATEGORY_HAS_PRODUCTS",
            productCount: assignedProducts.length,
            error: `This category has ${assignedProducts.length} product(s). Please reassign them to another category or choose to delete them together.`,
          },
          { status: 409 }
        );
      }

      if (reassignTo) {
        if (reassignTo === id) {
          return NextResponse.json(
            { error: "Cannot reassign products to the category being deleted." },
            { status: 400 }
          );
        }
        const destination = catData.categories.find((c) => c.id === reassignTo);
        if (!destination) {
          return NextResponse.json(
            { error: "Selected destination category does not exist." },
            { status: 400 }
          );
        }

        await updateJsonFile<ProductsFile, void>(
          PRODUCTS_PATH,
          productsFileSchema,
          (current) => ({
            nextData: {
              products: current.products.map((p) =>
                p.categoryId === id
                  ? { ...p, categoryId: destination.id, updatedAt: new Date().toISOString() }
                  : p
              ),
            },
            result: undefined,
          }),
          `chore(product): reassign products from ${targetCategory.name} to ${destination.name}`
        );
      } else if (cascadeDelete) {
        const orphanImages: string[] = [];
        await updateJsonFile<ProductsFile, void>(
          PRODUCTS_PATH,
          productsFileSchema,
          (current) => {
            const remaining = current.products.filter((p) => {
              if (p.categoryId === id) {
                orphanImages.push(p.mainImage, ...p.images);
                return false;
              }
              return true;
            });
            return { nextData: { products: remaining }, result: undefined };
          },
          `chore(product): remove products from deleted category ${targetCategory.name}`
        );
        await cleanupUnusedImages(orphanImages);
      }
    }

    await updateJsonFile<CategoriesFile, void>(
      CATEGORIES_PATH,
      categoriesFileSchema,
      (current) => ({
        nextData: {
          categories: current.categories.filter((c) => c.id !== id),
        },
        result: undefined,
      }),
      `chore(category): delete ${targetCategory.name}`
    );

    await cleanupUnusedImages([targetCategory.image]);
    revalidateCatalogue();

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to delete category." },
      { status: 500 }
    );
  }
}
