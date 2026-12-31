const COVER_CACHE_PREFIX = "reading-cover:v2:";
const SEARCH_FIELDS = "cover_i,title,author_name";
const LOOKUP_TIMEOUT_MS = 8000;

type CoverCacheValue = {
  url: string;
};

type OpenLibraryDoc = {
  cover_i?: number;
  title?: string;
};

export async function lookupCoverUrl(
  title: string,
  author: string,
): Promise<string> {
  const cacheKey = coverCacheKey(title, author);
  const cached = readCachedCover(cacheKey);
  if (cached != null) return cached;

  const url =
    (await searchOpenLibraryCover(title, author, true)) ||
    (await searchOpenLibraryCover(title, author, false));
  writeCachedCover(cacheKey, url);
  return url;
}

function coverCacheKey(title: string, author: string): string {
  return `${COVER_CACHE_PREFIX}${title.trim().toLowerCase()}|${author.trim().toLowerCase()}`;
}

function readCachedCover(cacheKey: string): string | null {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CoverCacheValue;
    return typeof parsed.url === "string" ? parsed.url : null;
  } catch {
    return null;
  }
}

function writeCachedCover(cacheKey: string, url: string): void {
  try {
    localStorage.setItem(
      cacheKey,
      JSON.stringify({ url } satisfies CoverCacheValue),
    );
  } catch {
    // Ignore quota or private-mode storage failures.
  }
}

async function searchOpenLibraryCover(
  title: string,
  author: string,
  includeAuthor: boolean,
): Promise<string> {
  const params = new URLSearchParams({
    title,
    limit: "5",
    fields: SEARCH_FIELDS,
  });
  if (includeAuthor && author && author.toLowerCase() !== "na") {
    params.set("author", author);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(
    () => controller.abort(),
    LOOKUP_TIMEOUT_MS,
  );

  try {
    const response = await fetch(
      `https://openlibrary.org/search.json?${params.toString()}`,
      { signal: controller.signal },
    );
    if (!response.ok) return "";

    const data = (await response.json()) as { docs?: OpenLibraryDoc[] };
    const match = (data.docs ?? []).find((doc) => {
      if (!doc.cover_i) return false;
      if (includeAuthor) return true;
      return titlesClose(title, doc.title ?? "");
    });

    return match?.cover_i
      ? `https://covers.openlibrary.org/b/id/${match.cover_i}-L.jpg`
      : "";
  } catch {
    return "";
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function titlesClose(expected: string, actual: string): boolean {
  const left = normalizeTitle(expected);
  const right = normalizeTitle(actual);
  if (!left || !right) return false;
  if (left === right) return true;

  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;
  return shorter.length >= 12 && longer.startsWith(shorter);
}

function normalizeTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
