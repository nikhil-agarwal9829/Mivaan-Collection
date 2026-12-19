# Mivaan Collection — Mobile-First Clothing Catalogue

A curated, mobile-first boutique clothing catalogue built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Framer Motion**, and **Lucide React**, using **GitHub as the single persistent storage system** for all product JSON data, categories, settings, and product/category/banner photography.

Customers browse collections on mobile or desktop and enquire/order directly via **WhatsApp** (no shopping cart, checkout, or customer login). The boutique owner manages the entire website from a smartphone through the secret, password-protected admin dashboard at `/mivaan-control`.

---

## Key Features

- **Mobile-First Boutique Design**: Soft beige, cream, pastel pink, crisp white, and espresso brown aesthetic with `Cormorant Garamond` display typography and `Plus Jakarta Sans` UI copy.
- **Dynamic Storefront**:
  - Sticky mobile header, expandable search, mobile drawer, hero banner, dynamic category grid, featured products, and automatic New Arrivals.
  - Dynamic category pages (`/category/[slug]`), full search/filter browser (`/products`), and dedicated product pages (`/product/[slug]`) with multi-image galleries, size/colour pills, and WhatsApp enquiry links.
  - Floating WhatsApp concierge button on all customer pages.
- **Secret Mobile Admin Dashboard (`/mivaan-control`)**:
  - Protected by server-side bcrypt password verification, HMAC-SHA256 signed HTTP-only cookies, 12-hour session expiry, login rate limiting (5 attempts / 15 min), and CSRF + same-origin validation.
  - Mobile bottom navigation (`Dashboard`, `Products`, `Add`, `Categories`, `Settings`) + phone gallery photo upload with live previews, upload progress, size/type validation, main image selection, and safe orphan cleanup.
  - Safe category deletion checks if products are assigned and lets you reassign products or cascade-delete safely.
- **GitHub-Only Persistent Storage**:
  - Reads and writes `data/products.json`, `data/categories.json`, `data/settings.json`, and `public/images/...` via the GitHub Contents REST API.
  - Serialized per-file write queue + automatic SHA conflict retry logic.
  - Works with **private GitHub repositories** via the server-side media delivery route (`/api/media/images/...`) without ever exposing `GITHUB_TOKEN` to the browser.

---

## Repository Structure

```text
mivaan-collection/
├── app/
│   ├── api/
│   │   ├── admin/
│   │   │   ├── categories/         # Protected Category CRUD & safe reassignment
│   │   │   ├── login/              # Rate-limited bcrypt login + HTTP-only cookies
│   │   │   ├── logout/             # Clear session cookies
│   │   │   ├── overview/           # Dashboard stats & settings
│   │   │   ├── products/           # Protected Product CRUD + unused image cleanup
│   │   │   ├── session/            # Session check
│   │   │   ├── settings/           # Boutique settings & hero banner updates
│   │   │   └── upload/             # Multipart image upload to GitHub (JPG/PNG/WebP)
│   │   ├── categories/             # Public active categories API
│   │   ├── media/[...path]/        # Server-side private-repo image delivery
│   │   └── products/               # Public search/filter products API
│   ├── category/[slug]/            # Dynamic category product listing
│   ├── mivaan-control/             # Secret password-protected admin portal
│   ├── product/[slug]/             # Dedicated product detail + WhatsApp CTA
│   ├── products/                   # Complete searchable catalogue
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                    # Customer-facing homepage
│   ├── robots.ts
│   └── sitemap.ts
├── components/
│   ├── admin/                      # Mobile-first admin UI components
│   └── ...                         # Storefront components
├── data/
│   ├── categories.json
│   ├── products.json
│   └── settings.json
├── lib/
│   ├── auth.ts                     # Bcrypt verification, signed cookies, CSRF checks
│   ├── catalogue.ts                # Cached storefront reads + tag revalidation
│   ├── format.ts                   # INR currency & discount helpers
│   ├── github.ts                   # GitHub Contents API client + SHA retry queue
│   ├── rate-limit.ts               # Login rate limiter
│   ├── validation.ts               # Zod schemas & slug utilities
│   └── whatsapp.ts                 # Click-to-chat URL builders
├── public/images/
│   ├── banners/
│   ├── categories/
│   └── products/
├── scripts/
│   └── hash-password.mjs           # CLI helper to generate bcrypt hash & session secret
├── types/
│   └── catalogue.ts
├── .env.example
└── next.config.ts
```

---

## 1. Local Installation

Prerequisites: **Node.js 20+** and **npm**.

```bash
git clone <your-repo-url>
cd mivaan-collection
npm install
cp .env.example .env.local
```

Start the local dev server:

```bash
npm run dev
```

Visit `http://localhost:3000` for the storefront and `http://localhost:3000/mivaan-control` for the admin dashboard.

---

## 2. GitHub Repository Setup

1. Create a **GitHub repository** (can be **Private** or Public) and push this codebase to its `main` branch.
2. Ensure `data/categories.json`, `data/products.json`, `data/settings.json`, and `public/images/` are committed to the repository.
3. All future edits made in `/mivaan-control` will commit directly to this repository.

---

## 3. GitHub Token Setup (Fine-Grained PAT)

1. Open **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens**.
2. Click **Generate new token**.
3. Set **Repository access** to **Only select repositories** and choose your `mivaan-collection` repository.
4. Under **Repository permissions**, grant:
   - **Contents**: `Read and write`
   - **Metadata**: `Read-only` (automatically selected)
5. Copy the generated token (keep it strictly server-side; never commit it).

---

## 4. Admin Password Configuration

Generate a secure bcrypt password hash and a 64-character random session secret using the included script:

```bash
npm run hash-password -- "ChooseYourStrongPassword"
```

Copy the printed `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` values into `.env.local` (for local development) and Vercel Environment Variables (for production).

---

## 5. Environment Variables

Configure the following variables in `.env.local` and Vercel:

| Variable | Description |
| :--- | :--- |
| `GITHUB_TOKEN` | Fine-grained GitHub token with Contents Read & Write |
| `GITHUB_OWNER` | GitHub username or organization name |
| `GITHUB_REPO` | GitHub repository name (e.g. `mivaan-collection`) |
| `GITHUB_BRANCH` | Target branch (default: `main`) |
| `ADMIN_USERNAME` | Owner login username for `/mivaan-control` |
| `ADMIN_PASSWORD_HASH` | Bcrypt hash generated via `npm run hash-password` |
| `SESSION_SECRET` | Random 32+ char secret for signing HTTP-only cookies |
| `WHATSAPP_NUMBER` | Owner WhatsApp number with country code, digits only (e.g. `919876543210`) |
| `NEXT_PUBLIC_SITE_URL` | Deployed canonical URL (e.g. `https://mivaancollection.vercel.app`) |

> **Note for `.env.local` / Vercel:** Next.js expands `$` variables inside `.env.local`, so escape `$` as `\$` (for example `ADMIN_PASSWORD_HASH=\$2b\$12\$...`) in `.env.local`, or use `ADMIN_PASSWORD_HASH_B64` printed by `npm run hash-password`. In the Vercel dashboard, paste the raw `$2b$12$...` hash directly.

---

## 6. Vercel Deployment

1. Import your GitHub repository in **Vercel → Add New Project**.
2. Add all environment variables from Section 5 under **Project Settings → Environment Variables**.
3. Deploy.
4. Once live, open `https://your-domain.vercel.app/mivaan-control` on your phone to sign in and manage your catalogue.

---

## 7. Managing Products from Your Phone

1. Open `/mivaan-control` on your mobile browser and sign in.
2. Tap **Add** (or **Add New Product**).
3. Tap **Select Photos from Gallery** to upload one or multiple photos directly from your phone (`JPG`, `JPEG`, `PNG`, `WebP`, up to 5 MB each).
4. Choose your **Main** photo, enter **Product Name**, **Category**, **Selling Price**, optional **Original Price** / **Price Range**, **Sizes**, and **Colours**.
5. Tap **Publish Product** — the images and updated `data/products.json` are saved straight to GitHub, and the storefront updates immediately.
