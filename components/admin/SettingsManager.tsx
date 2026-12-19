"use client";

import { CheckCircle2, ImagePlus, Loader2, ShieldCheck } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { adminFetch, uploadImageWithProgress } from "@/components/admin/adminApi";
import { MAX_IMAGE_SIZE_BYTES } from "@/lib/validation";
import type { SiteSettings } from "@/types/catalogue";

interface SettingsManagerProps {
  initialSettings: SiteSettings;
  githubConfigured: boolean;
  whatsappConfigured: boolean;
  onSaved: (next: SiteSettings) => void;
}

export function SettingsManager({
  initialSettings,
  githubConfigured,
  whatsappConfigured,
  onSaved,
}: SettingsManagerProps) {
  const [form, setForm] = useState<SiteSettings>(initialSettings);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleBannerUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setError("");
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Banner image must be under 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const res = await uploadImageWithProgress(file, "banners", {
        nameHint: "hero-banner",
      });
      setForm((prev) => ({ ...prev, heroImage: res.path }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload banner.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await adminFetch<{ ok: boolean; settings: SiteSettings }>(
        "/api/admin/settings",
        {
          method: "PUT",
          body: JSON.stringify(form),
        }
      );
      onSaved(res.settings);
      setSuccess("Boutique settings saved to GitHub.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[var(--ink-primary)]">
          Boutique Settings
        </h2>
        <p className="text-xs text-[var(--ink-muted)]">
          Manage homepage banner, story, contact info, and system status
        </p>
      </div>

      {/* System Health Status */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <ShieldCheck
              className={`h-4 w-4 ${
                githubConfigured ? "text-[#1E8E4E]" : "text-amber-600"
              }`}
            />
            <span>GitHub Storage</span>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {githubConfigured
              ? "Connected — reading and writing directly to GitHub."
              : "Not configured — set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO to publish."}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <ShieldCheck
              className={`h-4 w-4 ${
                whatsappConfigured ? "text-[#1E8E4E]" : "text-amber-600"
              }`}
            />
            <span>WhatsApp Integration</span>
          </div>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            {whatsappConfigured
              ? "Configured via WHATSAPP_NUMBER environment variable."
              : "WHATSAPP_NUMBER is not set yet; buttons open generic WhatsApp share."}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
          {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-[var(--border-sand)] bg-[var(--bg-white)] p-5 space-y-4"
      >
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Hero Banner Image
          </label>
          <div className="flex items-center gap-4">
            <img
              src={form.heroImage}
              alt="Hero banner"
              className="h-24 w-20 rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-beige)] object-cover"
            />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream)] px-4 py-2.5 text-xs font-semibold text-[var(--ink-primary)]">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImagePlus className="h-4 w-4" />
              )}
              <span>{uploading ? "Uploading..." : "Change Banner"}</span>
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleBannerUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Hero Headline
          </label>
          <input
            type="text"
            required
            value={form.heroTitle}
            onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            Hero Subtitle
          </label>
          <input
            type="text"
            required
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
            About Us (Footer)
          </label>
          <textarea
            rows={3}
            required
            value={form.aboutText}
            onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
            className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Studio Address / Location
            </label>
            <input
              type="text"
              value={form.contactAddress}
              onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Contact Email
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Instagram URL (Optional)
            </label>
            <input
              type="url"
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              placeholder="https://instagram.com/..."
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-[var(--ink-secondary)]">
              Facebook URL (Optional)
            </label>
            <input
              type="url"
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              placeholder="https://facebook.com/..."
              className="w-full rounded-2xl border border-[var(--border-sand)] bg-[var(--bg-cream)] px-4 py-3 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full rounded-full bg-[var(--accent-espresso)] py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-brown)] disabled:opacity-60 sm:w-auto sm:px-8"
        >
          {saving ? "Saving Settings..." : "Save Boutique Settings"}
        </button>
      </form>
    </div>
  );
}
