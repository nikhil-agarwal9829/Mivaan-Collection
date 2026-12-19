"use client";

import {
  AlertCircle,
  Check,
  ImagePlus,
  Loader2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { adminFetch, uploadImageWithProgress } from "@/components/admin/adminApi";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  MAX_IMAGE_SIZE_BYTES,
} from "@/lib/validation";
import type { Category, Product, ProductAvailability } from "@/types/catalogue";

interface ProductFormProps {
  categories: Category[];
  initialProduct?: Product | null;
  onSuccess: (product: Product, isEdit: boolean) => void;
  onCancel?: () => void;
}

const PRESET_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2-3Y",
  "4-5Y",
  "6-7Y",
  "8-9Y",
  "Free Size",
];

const PRESET_COLOURS = [
  "Cream",
  "Beige",
  "Pastel Pink",
  "Ivory",
  "Sage",
  "Rose",
  "Maroon",
  "Black",
  "White",
  "Navy",
];

export function ProductForm({
  categories,
  initialProduct = null,
  onSuccess,
  onCancel,
}: ProductFormProps) {
  const isEdit = Boolean(initialProduct);
  const selectableCategories = categories.filter((c) => c.slug !== "new-arrivals");

  const [name, setName] = useState(initialProduct?.name || "");
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId || selectableCategories[0]?.id || categories[0]?.id || ""
  );
  const [images, setImages] = useState<string[]>(initialProduct?.images || []);
  const [newlyUploadedPaths, setNewlyUploadedPaths] = useState<string[]>([]);
  const [mainImage, setMainImage] = useState(initialProduct?.mainImage || "");
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [originalPrice, setOriginalPrice] = useState(
    initialProduct?.originalPrice ? String(initialProduct.originalPrice) : ""
  );
  const [minPrice, setMinPrice] = useState(
    initialProduct?.minPrice ? String(initialProduct.minPrice) : ""
  );
  const [maxPrice, setMaxPrice] = useState(
    initialProduct?.maxPrice ? String(initialProduct.maxPrice) : ""
  );
  const [sizes, setSizes] = useState<string[]>(initialProduct?.sizes || ["S", "M", "L"]);
  const [customSize, setCustomSize] = useState("");
  const [colours, setColours] = useState<string[]>(initialProduct?.colours || []);
  const [customColour, setCustomColour] = useState("");
  const [availability, setAvailability] = useState<ProductAvailability>(
    initialProduct?.availability || "available"
  );
  const [isFeatured, setIsFeatured] = useState<boolean>(
    initialProduct?.isFeatured ?? false
  );

  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadPercent, setUploadPercent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showAdvancedPrice, setShowAdvancedPrice] = useState(
    Boolean(initialProduct?.minPrice || initialProduct?.maxPrice)
  );

  const selectedCategoryObj = categories.find((c) => c.id === categoryId);

  function toggleItem(list: string[], setter: (v: string[]) => void, value: string) {
    if (list.includes(value)) {
      setter(list.filter((i) => i !== value));
    } else {
      setter([...list, value]);
    }
  }

  function addCustomSize() {
    const clean = customSize.trim();
    if (!clean) return;
    if (!sizes.includes(clean)) setSizes([...sizes, clean]);
    setCustomSize("");
  }

  function addCustomColour() {
    const clean = customColour.trim();
    if (!clean) return;
    if (!colours.includes(clean)) setColours([...colours, clean]);
    setCustomColour("");
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = "";
    setError("");

    for (const f of files) {
      const ext = f.name.split(".").pop()?.toLowerCase() || "";
      if (
        !(ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(ext) &&
        !f.type.startsWith("image/")
      ) {
        setError(`"${f.name}" is not a supported image (use JPG, JPEG, PNG, or WebP).`);
        return;
      }
      if (f.size > MAX_IMAGE_SIZE_BYTES) {
        setError(`"${f.name}" exceeds the 5 MB image limit.`);
        return;
      }
    }

    setUploading(true);
    const uploadedPaths: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadStatus(`Uploading photo ${i + 1} of ${files.length}...`);
        setUploadPercent(0);

        const res = await uploadImageWithProgress(file, "products", {
          categorySlug: selectedCategoryObj?.slug || "general",
          nameHint: name || "product",
          onProgress: (pct) => setUploadPercent(pct),
        });
        uploadedPaths.push(res.path);
      }

      const nextImages = [...images, ...uploadedPaths];
      setImages(nextImages);
      setNewlyUploadedPaths((prev) => [...prev, ...uploadedPaths]);
      if (!mainImage && nextImages.length > 0) {
        setMainImage(nextImages[0]);
      }
      setUploadStatus("");
      setUploadPercent(0);
    } catch (err) {
      // Keep any images that succeeded before failure so nothing is lost
      if (uploadedPaths.length > 0) {
        const nextImages = [...images, ...uploadedPaths];
        setImages(nextImages);
        setNewlyUploadedPaths((prev) => [...prev, ...uploadedPaths]);
        if (!mainImage) setMainImage(nextImages[0]);
      }
      setError(err instanceof Error ? err.message : "Failed to upload selected image(s).");
      setUploadStatus("");
      setUploadPercent(0);
    } finally {
      setUploading(false);
    }
  }

  async function removeImage(pathToRemove: string) {
    const next = images.filter((img) => img !== pathToRemove);
    setImages(next);
    if (mainImage === pathToRemove) {
      setMainImage(next[0] || "");
    }

    // If this was freshly uploaded in this session and not yet saved to JSON, clean it up immediately
    if (newlyUploadedPaths.includes(pathToRemove)) {
      setNewlyUploadedPaths((prev) => prev.filter((p) => p !== pathToRemove));
      adminFetch("/api/admin/upload", {
        method: "DELETE",
        body: JSON.stringify({ paths: [pathToRemove] }),
      }).catch(() => undefined);
    }
  }

  async function cleanupOrphanedSessionUploads() {
    if (newlyUploadedPaths.length === 0) return;
    const toClean = [...newlyUploadedPaths];
    setNewlyUploadedPaths([]);
    setImages(initialProduct?.images || []);
    setMainImage(initialProduct?.mainImage || "");
    await adminFetch("/api/admin/upload", {
      method: "DELETE",
      body: JSON.stringify({ paths: toClean }),
    }).catch(() => undefined);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (images.length === 0) {
      setError("Please upload at least one product photo.");
      return;
    }

    const sellingPrice = Number(price);
    if (!sellingPrice || sellingPrice <= 0) {
      setError("Please enter a valid selling price.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        categoryId,
        images,
        mainImage: mainImage && images.includes(mainImage) ? mainImage : images[0],
        price: sellingPrice,
        originalPrice: originalPrice.trim() ? Number(originalPrice) : null,
        minPrice: minPrice.trim() ? Number(minPrice) : null,
        maxPrice: maxPrice.trim() ? Number(maxPrice) : null,
        sizes,
        colours,
        availability,
        isFeatured,
      };

      const endpoint = isEdit
        ? `/api/admin/products/${initialProduct!.id}`
        : "/api/admin/products";
      const method = isEdit ? "PUT" : "POST";

      const res = await adminFetch<{ ok: boolean; product: Product }>(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      setNewlyUploadedPaths([]);
      onSuccess(res.product, isEdit);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save product. Your entered details and uploaded images are preserved."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 space-y-2"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
          {newlyUploadedPaths.length > 0 && (
            <button
              type="button"
              onClick={cleanupOrphanedSessionUploads}
              className="rounded-full border border-red-300 bg-white px-3 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
            >
              Discard &amp; Clean Up Uploaded Photos
            </button>
          )}
        </div>
      )}

      {/* Photo Upload Card */}
      <div className="rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
              Product Photos
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              Tap to choose photos from your phone gallery (JPG, PNG, WebP, max 5 MB)
            </p>
          </div>
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-cream)] px-4 py-6 text-center transition hover:bg-[var(--bg-blush-soft)]/50">
          {uploading ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-brown)]" />
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                {uploadStatus} ({uploadPercent}%)
              </span>
              <div className="h-1.5 w-48 overflow-hidden rounded-full bg-[var(--border-sand)]">
                <div
                  className="h-full bg-[var(--accent-espresso)] transition-all"
                  style={{ width: `${uploadPercent}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <ImagePlus className="h-7 w-7 text-[var(--accent-brown)]" />
              <span className="text-sm font-semibold text-[var(--ink-primary)]">
                Select Photos from Gallery
              </span>
              <span className="text-[11px] text-[var(--ink-muted)]">
                Multiple images supported &bull; Uploaded directly to GitHub
              </span>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            disabled={uploading}
            onChange={handleFileSelect}
            className="hidden"
          />
        </label>

        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {images.map((img) => {
              const isMain = img === mainImage;
              return (
                <div
                  key={img}
                  className={`relative aspect-[3/4] overflow-hidden rounded-2xl border-2 bg-[var(--bg-beige)] ${
                    isMain ? "border-[var(--accent-espresso)]" : "border-[var(--border-sand)]"
                  }`}
                >
                  <img
                    src={img}
                    alt="Uploaded preview"
                    className="h-full w-full object-cover"
                  />

                  <button
                    type="button"
                    onClick={() => setMainImage(img)}
                    className={`absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-xs ${
                      isMain
                        ? "bg-[var(--accent-espresso)] text-white"
                        : "bg-white/90 text-[var(--ink-primary)]"
                    }`}
                  >
                    <Star className="h-2.5 w-2.5" />
                    {isMain ? "Main" : "Set Main"}
                  </button>

                  <button
                    type="button"
                    onClick={() => removeImage(img)}
                    aria-label="Remove photo"
                    className="absolute top-1.5 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Essential Product Details */}
      <div className="rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4 sm:p-6 space-y-4">
        <h3 className="font-display text-xl font-semibold text-[var(--ink-primary)]">
          Product Details
        </h3>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Product Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Pastel Rose Cotton Kurti"
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Category *
          </label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
          >
            {selectableCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name} {!cat.isActive ? "(Hidden)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Description *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe fabric, fit, embroidery, care instructions..."
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Selling Price (&#8377;) *
            </label>
            <input
              type="number"
              required
              min="1"
              inputMode="numeric"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 999"
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Original Price (Optional)
            </label>
            <input
              type="number"
              min="1"
              inputMode="numeric"
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="e.g. 1499"
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowAdvancedPrice((prev) => !prev)}
            className="text-xs font-semibold text-[var(--accent-brown)] underline underline-offset-4"
          >
            {showAdvancedPrice
              ? "Hide optional price range"
              : "+ Set optional price range (Min – Max)"}
          </button>

          {showAdvancedPrice && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Min Price (&#8377;)
                </label>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2.5 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Max Price (&#8377;)
                </label>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2.5 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sizes, Colours & Status */}
      <div className="rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4 sm:p-6 space-y-5">
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Available Sizes
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESET_SIZES.map((s) => {
              const active = sizes.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleItem(sizes, setSizes, s)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-[var(--accent-espresso)] bg-[var(--accent-espresso)] text-white"
                      : "border-[var(--border-sand)] bg-[var(--bg-cream)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {s}
                </button>
              );
            })}
            {sizes
              .filter((s) => !PRESET_SIZES.includes(s))
              .map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleItem(sizes, setSizes, s)}
                  className="rounded-xl border border-[var(--accent-espresso)] bg-[var(--accent-espresso)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {s} &times;
                </button>
              ))}
          </div>

          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={customSize}
              onChange={(e) => setCustomSize(e.target.value)}
              placeholder="Add custom size (e.g. 10-12Y)"
              className="flex-1 rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2 text-xs focus:border-[var(--accent-brown)] focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomSize}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-beige)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
            >
              Add
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Available Colours
          </label>
          <div className="flex flex-wrap gap-2">
            {PRESET_COLOURS.map((c) => {
              const active = colours.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleItem(colours, setColours, c)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "border-[var(--accent-espresso)] bg-[var(--bg-blush-soft)] text-[var(--accent-espresso)]"
                      : "border-[var(--border-sand)] bg-[var(--bg-cream)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {active && <Check className="mr-1 inline h-3 w-3" />}
                  {c}
                </button>
              );
            })}
            {colours
              .filter((c) => !PRESET_COLOURS.includes(c))
              .map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleItem(colours, setColours, c)}
                  className="rounded-full border border-[var(--accent-espresso)] bg-[var(--bg-blush-soft)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-espresso)]"
                >
                  {c} &times;
                </button>
              ))}
          </div>

          <div className="flex gap-2 pt-1">
            <input
              type="text"
              value={customColour}
              onChange={(e) => setCustomColour(e.target.value)}
              placeholder="Add custom colour (e.g. Dusty Lilac)"
              className="flex-1 rounded-xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-3 py-2 text-xs focus:border-[var(--accent-brown)] focus:outline-none"
            />
            <button
              type="button"
              onClick={addCustomColour}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-beige)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
            >
              Add
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Availability
            </label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm focus:border-[var(--accent-brown)] focus:outline-none"
            >
              <option value="available">Available</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3">
              <span className="text-sm font-medium text-[var(--ink-primary)]">
                Featured on Homepage
              </span>
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-5 w-5 accent-[var(--accent-espresso)]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Submit Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-white)] px-6 py-3.5 text-sm font-medium text-[var(--ink-primary)]"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={submitting || uploading}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent-espresso)] px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-brown)] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Saving to GitHub...</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              <span>{isEdit ? "Save Product Changes" : "Publish Product"}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
