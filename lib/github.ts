import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ZodType, ZodTypeDef } from "zod";

export type GitHubErrorCode =
  | "MISSING_CONFIG"
  | "UNAUTHORIZED"
  | "RATE_LIMITED"
  | "NOT_FOUND"
  | "SHA_CONFLICT"
  | "PARSE_ERROR"
  | "UNAVAILABLE"
  | "BAD_REQUEST";

export class GitHubStorageError extends Error {
  public readonly code: GitHubErrorCode;
  public readonly status: number;
  public readonly userMessage: string;

  constructor(
    code: GitHubErrorCode,
    status: number,
    userMessage: string,
    internalMessage?: string
  ) {
    super(internalMessage || userMessage);
    this.name = "GitHubStorageError";
    this.code = code;
    this.status = status;
    this.userMessage = userMessage;
  }
}

export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

export function getGitHubConfig(): GitHubConfig | null {
  const token = process.env.GITHUB_TOKEN?.trim() || "";
  const owner = process.env.GITHUB_OWNER?.trim() || "";
  const repo = process.env.GITHUB_REPO?.trim() || "";
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";

  if (!token || !owner || !repo) {
    return null;
  }

  return { token, owner, repo, branch };
}

export function isGitHubConfigured(): boolean {
  return getGitHubConfig() !== null;
}

function requireGitHubConfig(): GitHubConfig {
  const cfg = getGitHubConfig();
  if (!cfg) {
    throw new GitHubStorageError(
      "MISSING_CONFIG",
      503,
      "GitHub storage is not configured. Please set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in environment variables."
    );
  }
  return cfg;
}

function encodeRepoPath(repoPath: string): string {
  return repoPath
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function buildContentsUrl(cfg: GitHubConfig, repoPath: string, withRef = false): string {
  const cleanPath = encodeRepoPath(repoPath);
  const base = `https://api.github.com/repos/${encodeURIComponent(
    cfg.owner
  )}/${encodeURIComponent(cfg.repo)}/contents/${cleanPath}`;
  return withRef ? `${base}?ref=${encodeURIComponent(cfg.branch)}` : base;
}

function buildHeaders(cfg: GitHubConfig, accept = "application/vnd.github+json"): HeadersInit {
  return {
    Authorization: `Bearer ${cfg.token}`,
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "mivaan-collection-app",
  };
}

function mapGitHubHttpError(status: number, headers: Headers, context: string): GitHubStorageError {
  const remaining = headers.get("x-ratelimit-remaining");
  if (status === 429 || (status === 403 && remaining === "0")) {
    return new GitHubStorageError(
      "RATE_LIMITED",
      429,
      "GitHub API rate limit reached. Please wait a minute and try again.",
      `${context}: rate limited (${status})`
    );
  }
  if (status === 401) {
    return new GitHubStorageError(
      "UNAUTHORIZED",
      502,
      "GitHub token is invalid or expired. Please generate a new GitHub token and update GITHUB_TOKEN.",
      `${context}: auth error (${status})`
    );
  }
  if (status === 403) {
    return new GitHubStorageError(
      "UNAUTHORIZED",
      502,
      "GitHub rejected write access (403). Please edit your Fine-Grained GitHub token and set Repository permissions -> Contents to 'Read and write'.",
      `${context}: permission error (${status})`
    );
  }
  if (status === 404) {
    return new GitHubStorageError(
      "NOT_FOUND",
      404,
      "Requested file was not found in the GitHub repository.",
      `${context}: not found (404)`
    );
  }
  if (status === 409 || status === 422) {
    return new GitHubStorageError(
      "SHA_CONFLICT",
      409,
      "The file was modified concurrently. Please try again.",
      `${context}: conflict (${status})`
    );
  }
  return new GitHubStorageError(
    "UNAVAILABLE",
    502,
    "GitHub storage is temporarily unavailable. Please try again shortly.",
    `${context}: HTTP ${status}`
  );
}

interface GitHubContentsResponse {
  sha: string;
  content?: string;
  encoding?: string;
  size?: number;
}

// Per-file promise queue to serialize concurrent writes inside the same instance
const fileWriteQueue = new Map<string, Promise<unknown>>();

function enqueueFileWrite<T>(filePath: string, task: () => Promise<T>): Promise<T> {
  const prev = fileWriteQueue.get(filePath) ?? Promise.resolve();
  const next = prev.then(task, task);
  fileWriteQueue.set(
    filePath,
    next.catch(() => undefined)
  );
  return next;
}

async function readLocalSeedFile(repoPath: string): Promise<string | null> {
  try {
    const clean = repoPath.replace(/^\/+/, "");
    if (clean.includes("..")) return null;
    const diskPath = path.join(process.cwd(), clean);
    return await readFile(diskPath, "utf-8");
  } catch {
    return null;
  }
}

export async function readLocalSeedBinary(repoPath: string): Promise<Buffer | null> {
  try {
    const clean = repoPath.replace(/^\/+/, "");
    if (clean.includes("..")) return null;
    const diskPath = path.join(process.cwd(), clean);
    return await readFile(diskPath);
  } catch {
    return null;
  }
}

export async function readJsonFile<T>(
  repoPath: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  options: { allowLocalSeedFallback?: boolean } = {}
): Promise<{ data: T; sha: string | null; source: "github" | "local-seed" }> {
  const cfg = getGitHubConfig();

  if (!cfg) {
    if (options.allowLocalSeedFallback) {
      const raw = await readLocalSeedFile(repoPath);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        const validated = schema.parse(parsed);
        return { data: validated, sha: null, source: "local-seed" };
      }
    }
    throw new GitHubStorageError(
      "MISSING_CONFIG",
      503,
      "GitHub storage is not configured. Please set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO."
    );
  }

  let res: Response;
  try {
    res = await fetch(buildContentsUrl(cfg, repoPath, true), {
      method: "GET",
      headers: buildHeaders(cfg),
      cache: "no-store",
    });
  } catch (err) {
    throw new GitHubStorageError(
      "UNAVAILABLE",
      503,
      "Unable to connect to GitHub API. Please check your network and try again.",
      err instanceof Error ? err.message : "Network failure"
    );
  }

  if (!res.ok) {
    throw mapGitHubHttpError(res.status, res.headers, `readJsonFile(${repoPath})`);
  }

  const payload = (await res.json()) as GitHubContentsResponse;
  if (!payload.content || payload.encoding !== "base64") {
    throw new GitHubStorageError(
      "PARSE_ERROR",
      500,
      `Unexpected file encoding received for ${repoPath}.`
    );
  }

  try {
    const decoded = Buffer.from(payload.content, "base64").toString("utf-8");
    const parsedJson = JSON.parse(decoded);
    const validated = schema.parse(parsedJson);
    return { data: validated, sha: payload.sha, source: "github" };
  } catch (err) {
    throw new GitHubStorageError(
      "PARSE_ERROR",
      500,
      `Stored data in ${repoPath} is invalid or corrupted.`,
      err instanceof Error ? err.message : "JSON parse/validation error"
    );
  }
}

export async function updateJsonFile<T, R = void>(
  repoPath: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  updater: (current: T) => { nextData: T; result: R } | Promise<{ nextData: T; result: R }>,
  commitMessage: string,
  options: { defaultIfMissing?: T; maxRetries?: number } = {}
): Promise<{ data: T; result: R; sha: string }> {
  const cfg = requireGitHubConfig();
  const maxRetries = options.maxRetries ?? 3;

  return enqueueFileWrite(repoPath, async () => {
    let lastError: GitHubStorageError | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      let currentData: T;
      let currentSha: string | null = null;

      try {
        const existing = await readJsonFile(repoPath, schema);
        currentData = existing.data;
        currentSha = existing.sha;
      } catch (err) {
        if (
          err instanceof GitHubStorageError &&
          err.code === "NOT_FOUND" &&
          options.defaultIfMissing !== undefined
        ) {
          currentData = schema.parse(options.defaultIfMissing);
          currentSha = null;
        } else {
          throw err;
        }
      }

      const { nextData, result } = await updater(currentData);
      const validatedNext = schema.parse(nextData);
      const serialized = JSON.stringify(validatedNext, null, 2) + "\n";
      const encodedContent = Buffer.from(serialized, "utf-8").toString("base64");

      let putRes: Response;
      try {
        putRes = await fetch(buildContentsUrl(cfg, repoPath, false), {
          method: "PUT",
          headers: {
            ...buildHeaders(cfg),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: commitMessage,
            content: encodedContent,
            branch: cfg.branch,
            ...(currentSha ? { sha: currentSha } : {}),
          }),
          cache: "no-store",
        });
      } catch (err) {
        throw new GitHubStorageError(
          "UNAVAILABLE",
          503,
          "Failed to save changes to GitHub. Please check your connection and try again.",
          err instanceof Error ? err.message : "Network error"
        );
      }

      if (putRes.ok) {
        const putJson = (await putRes.json()) as { content?: { sha?: string } };
        return {
          data: validatedNext,
          result,
          sha: putJson.content?.sha || "",
        };
      }

      const mapped = mapGitHubHttpError(putRes.status, putRes.headers, `updateJsonFile(${repoPath})`);
      if (mapped.code === "SHA_CONFLICT" && attempt < maxRetries) {
        lastError = mapped;
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
        continue;
      }

      throw mapped;
    }

    throw (
      lastError ??
      new GitHubStorageError(
        "SHA_CONFLICT",
        409,
        "Concurrent update conflict occurred. Please refresh and try again."
      )
    );
  });
}

export async function uploadBinaryFile(
  repoPath: string,
  buffer: Buffer,
  commitMessage: string
): Promise<{ path: string; sha: string }> {
  const cfg = requireGitHubConfig();
  const cleanPath = repoPath.replace(/^\/+/, "");

  // Check if file already exists to obtain SHA if overwriting
  let existingSha: string | undefined;
  try {
    const checkRes = await fetch(buildContentsUrl(cfg, cleanPath, true), {
      method: "GET",
      headers: buildHeaders(cfg),
      cache: "no-store",
    });
    if (checkRes.ok) {
      const existing = (await checkRes.json()) as { sha?: string };
      existingSha = existing.sha;
    }
  } catch {
    // Ignore pre-check error; PUT will surface real connectivity issues
  }

  let putRes: Response;
  try {
    putRes = await fetch(buildContentsUrl(cfg, cleanPath, false), {
      method: "PUT",
      headers: {
        ...buildHeaders(cfg),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: commitMessage,
        content: buffer.toString("base64"),
        branch: cfg.branch,
        ...(existingSha ? { sha: existingSha } : {}),
      }),
      cache: "no-store",
    });
  } catch (err) {
    throw new GitHubStorageError(
      "UNAVAILABLE",
      503,
      "Unable to upload image to GitHub. Please try again.",
      err instanceof Error ? err.message : "Network error"
    );
  }

  if (!putRes.ok) {
    throw mapGitHubHttpError(putRes.status, putRes.headers, `uploadBinaryFile(${cleanPath})`);
  }

  const data = (await putRes.json()) as { content?: { sha?: string } };
  return {
    path: `/${cleanPath.replace(/^public\//, "")}`,
    sha: data.content?.sha || "",
  };
}

export async function deleteRepoFileIfExists(
  repoPath: string,
  commitMessage: string
): Promise<boolean> {
  const cfg = requireGitHubConfig();
  const cleanPath = repoPath.replace(/^\/+/, "");

  let getRes: Response;
  try {
    getRes = await fetch(buildContentsUrl(cfg, cleanPath, true), {
      method: "GET",
      headers: buildHeaders(cfg),
      cache: "no-store",
    });
  } catch {
    return false;
  }

  if (getRes.status === 404) {
    return false;
  }
  if (!getRes.ok) {
    throw mapGitHubHttpError(getRes.status, getRes.headers, `deleteRepoFile(${cleanPath})`);
  }

  const fileMeta = (await getRes.json()) as { sha?: string };
  if (!fileMeta.sha) return false;

  const delRes = await fetch(buildContentsUrl(cfg, cleanPath, false), {
    method: "DELETE",
    headers: {
      ...buildHeaders(cfg),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: commitMessage,
      sha: fileMeta.sha,
      branch: cfg.branch,
    }),
    cache: "no-store",
  });

  if (delRes.status === 404) return false;
  if (!delRes.ok) {
    throw mapGitHubHttpError(delRes.status, delRes.headers, `deleteRepoFile(${cleanPath})`);
  }
  return true;
}

export async function readGitHubRawFile(repoPath: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const cfg = getGitHubConfig();
  const cleanPath = repoPath.replace(/^\/+/, "");

  const ext = path.extname(cleanPath).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";

  if (!cfg) {
    const localBuf = await readLocalSeedBinary(cleanPath);
    if (!localBuf) return null;
    return { buffer: localBuf, contentType };
  }

  let res: Response;
  try {
    res = await fetch(buildContentsUrl(cfg, cleanPath, true), {
      method: "GET",
      headers: buildHeaders(cfg, "application/vnd.github.raw+json"),
      next: { revalidate: 3600 },
    });
  } catch {
    const localBuf = await readLocalSeedBinary(cleanPath);
    if (!localBuf) return null;
    return { buffer: localBuf, contentType };
  }

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw mapGitHubHttpError(res.status, res.headers, `readGitHubRawFile(${cleanPath})`);
  }

  const arrayBuffer = await res.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
  };
}
