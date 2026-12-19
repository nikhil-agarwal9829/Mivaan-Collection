import { NextResponse } from "next/server";
import { getCachedCategories } from "@/lib/catalogue";
import { GitHubStorageError } from "@/lib/github";

export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await getCachedCategories();
    return NextResponse.json({
      categories: categories.filter((c) => c.isActive),
    });
  } catch (err) {
    if (err instanceof GitHubStorageError) {
      return NextResponse.json({ error: err.userMessage }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load categories." }, { status: 500 });
  }
}
