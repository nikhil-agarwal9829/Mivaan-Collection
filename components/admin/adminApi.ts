"use client";

export function getCsrfTokenFromCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("mivaan_admin_csrf="));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : "";
}

export async function adminFetch<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  const method = (options.method || "GET").toUpperCase();

  if (method !== "GET" && method !== "HEAD") {
    const csrf = getCsrfTokenFromCookie();
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
    if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
  });

  const data = (await res.json().catch(() => ({}))) as T & {
    error?: string;
    code?: string;
    productCount?: number;
  };

  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
      productCount?: number;
    };
    err.status = res.status;
    err.code = data?.code;
    err.productCount = data?.productCount;
    throw err;
  }

  return data;
}

export function uploadImageWithProgress(
  file: File,
  folder: "products" | "categories" | "banners",
  options: {
    categorySlug?: string;
    nameHint?: string;
    onProgress?: (percent: number) => void;
  } = {}
): Promise<{ path: string; sha: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload", true);
    xhr.withCredentials = true;

    const csrf = getCsrfTokenFromCookie();
    if (csrf) {
      xhr.setRequestHeader("X-CSRF-Token", csrf);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}") as {
          path?: string;
          sha?: string;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.path) {
          resolve({ path: parsed.path, sha: parsed.sha || "" });
        } else {
          reject(new Error(parsed.error || "Image upload failed."));
        }
      } catch {
        reject(new Error("Unexpected server response during image upload."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading image."));
    };

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);
    if (options.categorySlug) formData.append("categorySlug", options.categorySlug);
    if (options.nameHint) formData.append("nameHint", options.nameHint);

    xhr.send(formData);
  });
}
