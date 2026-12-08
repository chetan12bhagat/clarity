function normalizeSiteUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit && explicit.trim().length > 0) {
    const normalized = normalizeSiteUrl(explicit);
    if (process.env.NODE_ENV === "production" && !normalized.startsWith("https://")) {
      console.error(
        `[Clarity] NEXT_PUBLIC_SITE_URL ("${normalized}") must use https:// in production. Update it in Vercel > Settings > Environment Variables.`
      );
    }
    return normalized;
  }

  if (process.env.NODE_ENV === "production") {
    console.error(
      "[Clarity] NEXT_PUBLIC_SITE_URL is missing in production. Set NEXT_PUBLIC_SITE_URL (e.g. https://clarity-aiher.vercel.app) in Vercel > Settings > Environment Variables."
    );
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd && vercelProd.trim().length > 0) {
    return `https://${normalizeSiteUrl(vercelProd)}`;
  }

  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

export function absoluteUrl(path = "/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

export function getAllowedAuthOrigins(): string[] {
  const origins = new Set<string>([
    new URL(SITE_URL).origin,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
  ]);

  const extra = process.env.ADDITIONAL_REDIRECT_URLS ?? "";
  for (const item of extra.split(",")) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    try {
      origins.add(new URL(trimmed).origin);
    } catch {
      // Ignore malformed entry
    }
  }

  return Array.from(origins);
}

export function isAllowedAuthRedirect(targetUrl: string): boolean {
  if (targetUrl.startsWith("/") && !targetUrl.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(targetUrl);
    return getAllowedAuthOrigins().includes(parsed.origin);
  } catch {
    return false;
  }
}

export function getOldHostRedirect(
  requestUrl: string,
  hostHeader: string | null
): string | null {
  if (!hostHeader) return null;
  const host = hostHeader.split(":")[0].toLowerCase();

  // Never redirect Vercel preview deployments unless explicitly listed
  const oldHosts = (process.env.OLD_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (!oldHosts.includes(host)) return null;

  const url = new URL(requestUrl);
  return `${SITE_URL}${url.pathname}${url.search}`;
}
