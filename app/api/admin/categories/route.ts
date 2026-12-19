import { NextRequest, NextResponse } from "next/server";
import { requireAdminRequest } from "@/lib/auth";
import {
  CATEGORIES_PATH,
  getFreshCatalogue,
  revalidateCatalogue,
} from "@/lib/catalogue";
import { GitHubStorageError, updateJsonFile } from "@/lib/github";
import {
  categoriesFileSchema,
  categoryInputSchema,
  ensureUniqueSlug,
} from "@/lib/validation";
import type { CategoriesFile, Category } from "@/types/catalogue";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const auth = requireAdminRequest(req, { requireCsrf: false });
  if ("response" in auth) return auth.response;

  try {
    const { categories, products } = await getFreshCatalogue();
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
    }

    return NextResponse.json({
      categories: categories.map((c) => ({
        ...c,
        productCount: counts.get(c.id) || 0,
      })),
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to load categories." },
      { status: 500 }
    );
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

  const parsed = categoryInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category details." },
      { status: 400 }
    );
  }

  const input = parsed.data;

  try {
    const now = new Date().toISOString();
    const { result: created } = await updateJsonFile<CategoriesFile, Category>(
      CATEGORIES_PATH,
      categoriesFileSchema,
      (current) => {
        const duplicate = current.categories.some(
          (c) => c.name.toLowerCase() === input.name.toLowerCase()
        );
        if (duplicate) {
          throw new GitHubStorageError(
            "BAD_REQUEST",
            409,
            "A category with this name already exists."
          );
        }

        const slug = ensureUniqueSlug(
          input.name,
          current.categories.map((c) => c.slug)
        );
        const id = ensureUniqueSlug(
          input.name,
          current.categories.map((c) => c.id)
        );

        const category: Category = {
          id,
          name: input.name,
          slug,
          description: input.description,
          image: input.image,
          isActive: input.isActive,
          createdAt: now,
        };

        return {
          nextData: { categories: [...current.categories, category] },
          result: category,
        };
      },
      `feat(category): add ${input.name}`,
      { defaultIfMissing: { categories: [] } }
    );

    revalidateCatalogue();
    return NextResponse.json({ ok: true, category: created }, { status: 201 });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}
