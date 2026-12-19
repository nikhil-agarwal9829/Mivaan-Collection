"use client";

import {
  AlertTriangle,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { adminFetch, uploadImageWithProgress } from "@/components/admin/adminApi";
import { MAX_IMAGE_SIZE_BYTES } from "@/lib/validation";
import type { Category, Product } from "@/types/catalogue";

interface CategoriesManagerProps {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
}

export function CategoriesManager({
  categories,
  products,
  onRefresh,
}: CategoriesManagerProps) {
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Safe delete modal state
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [reassignTo, setReassignTo] = useState("");
  const [deleting, setDeleting] = useState(false);

  const productCountByCat = new Map<string, number>();
  for (const p of products) {
    productCountByCat.set(p.categoryId, (productCountByCat.get(p.categoryId) || 0) + 1);
  }

  function openCreate() {
    setEditing(null);
    setCreating(true);
    setName("");
    setDescription("");
    setImage("");
    setIsActive(true);
    setError("");
  }

  function openEdit(cat: Category) {
    setCreating(false);
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setImage(cat.image);
    setIsActive(cat.isActive);
    setError("");
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setError("");
  }

  async function handleImagePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Category image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const res = await uploadImageWithProgress(file, "categories", {
        nameHint: name || "category",
      });
      setImage(res.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!image) {
      setError("Please upload a category image.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await adminFetch(`/api/admin/categories/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({ name, description, image, isActive }),
        });
      } else {
        await adminFetch("/api/admin/categories", {
          method: "POST",
          body: JSON.stringify({ name, description, image, isActive }),
        });
      }
      await onRefresh();
      closeForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(cat: Category) {
    setError("");
    try {
      await adminFetch(`/api/admin/categories/${cat.id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: cat.name,
          description: cat.description,
          image: cat.image,
          isActive: !cat.isActive,
        }),
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  function startDelete(cat: Category) {
    setError("");
    const otherCats = categories.filter((c) => c.id !== cat.id && c.slug !== "new-arrivals");
    setReassignTo(otherCats[0]?.id || "");
    setDeleteTarget(cat);
  }

  async function executeDelete(mode: "normal" | "reassign" | "cascade") {
    if (!deleteTarget) return;
    setDeleting(true);
    setError("");
    try {
      const payload =
        mode === "reassign"
          ? { reassignTo }
          : mode === "cascade"
            ? { cascadeDelete: true }
            : {};

      await adminFetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
        body: JSON.stringify(payload),
      });
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete category.");
    } finally {
      setDeleting(false);
    }
  }

  const assignedToDeleteTarget = deleteTarget
    ? productCountByCat.get(deleteTarget.id) || 0
    : 0;
  const reassignOptions = deleteTarget
    ? categories.filter((c) => c.id !== deleteTarget.id && c.slug !== "new-arrivals")
    : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
            Categories ({categories.length})
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Add, rename, activate/deactivate, or safely remove categories
          </p>
        </div>
        {!creating && !editing && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent-espresso)] px-4 py-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}

      {(creating || editing) && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-white)] p-5 space-y-4"
        >
          <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
            {editing ? `Edit: ${editing.name}` : "Create New Category"}
          </h3>

          <div className="flex items-center gap-4">
            <label className="relative flex h-24 w-20 shrink-0 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-cream)]">
              {uploading ? (
                <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-brown)]" />
              ) : image ? (
                <img
                  src={image}
                  alt="Category preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImagePlus className="h-5 w-5 text-[var(--accent-brown)]" />
              )}
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleImagePick}
                disabled={uploading}
                className="hidden"
              />
            </label>
            <div className="space-y-1 text-xs text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">
                Category Cover Image *
              </p>
              <p>Tap the box to pick a photo from your phone.</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Festive Kurtis"
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short collection summary..."
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>

          <label className="flex items-center justify-between rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3">
            <span className="text-sm font-medium text-[var(--ink-primary)]">
              Active (visible to customers)
            </span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-5 w-5 accent-[var(--accent-espresso)]"
            />
          </label>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={closeForm}
              className="flex-1 rounded-full border border-[var(--border-strong)] py-3 text-xs font-semibold text-[var(--ink-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="flex-1 rounded-full bg-[var(--accent-espresso)] py-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Save Category" : "Create Category"}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {categories.map((cat) => {
          const count = productCountByCat.get(cat.id) || 0;
          return (
            <div
              key={cat.id}
              className="flex items-center gap-3 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-3"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="h-16 w-14 shrink-0 rounded-xl bg-[var(--bg-beige)] object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-display text-lg font-semibold text-[var(--ink-primary)]">
                    {cat.name}
                  </p>
                  {!cat.isActive && (
                    <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-700">
                      Hidden
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  {count} {count === 1 ? "product" : "products"} &bull; /{cat.slug}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => toggleActive(cat)}
                  title={cat.isActive ? "Deactivate" : "Activate"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] text-[var(--ink-secondary)]"
                >
                  {cat.isActive ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  aria-label={`Edit ${cat.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] text-[var(--ink-primary)]"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => startDelete(cat)}
                  aria-label={`Delete ${cat.name}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Safe Category Deletion Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-3xl bg-[var(--bg-white)] p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
                  Delete {deleteTarget.name}?
                </h3>
                {assignedToDeleteTarget > 0 ? (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    <strong>{assignedToDeleteTarget}</strong> product(s) are
                    currently assigned to this category. Choose how to handle them
                    before deleting:
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    No products are assigned to this category. It can be deleted
                    safely.
                  </p>
                )}
              </div>
            </div>

            {assignedToDeleteTarget > 0 && reassignOptions.length > 0 && (
              <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] p-4 space-y-2.5">
                <label className="block text-xs font-semibold text-[var(--ink-primary)]">
                  Move products to another category:
                </label>
                <select
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-sand)] bg-white px-3 py-2.5 text-sm"
                >
                  {reassignOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={deleting || !reassignTo}
                  onClick={() => executeDelete("reassign")}
                  className="w-full rounded-full bg-[var(--accent-espresso)] py-2.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {deleting ? "Moving & Deleting..." : "Reassign Products & Delete Category"}
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              {assignedToDeleteTarget > 0 ? (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => executeDelete("cascade")}
                  className="w-full rounded-full border border-red-300 bg-red-50 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                >
                  {deleting
                    ? "Deleting..."
                    : `Delete Category & All ${assignedToDeleteTarget} Product(s)`}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => executeDelete("normal")}
                  className="w-full rounded-full bg-red-600 py-2.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deleting ? "Deleting..." : "Confirm Delete Category"}
                </button>
              )}

              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="w-full rounded-full border border-[var(--border-strong)] py-2.5 text-xs font-semibold text-[var(--ink-primary)]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
