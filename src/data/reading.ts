import completeGuideDeseretAlphabetCover from "../assets/images/books/complete-guide-deseret-alphabet.jpg";

export const READING_SHEET_ID =
  "1mIonj-Eo4SsevBKBiwUxBoN0c9JoufcUCGEP6mMPJS8";

const SHEET_HTMLVIEW_URL = `https://docs.google.com/spreadsheets/d/${READING_SHEET_ID}/htmlview`;
const YEAR_TAB_PATTERN = /^\d{4}$/;
const LOCAL_COVERS: Record<string, string> = {
  "a complete guide to reading and writing the deseret alphabet":
    completeGuideDeseretAlphabetCover,
};

export type Book = {
  id: string;
  title: string;
  author: string;
  yearRead: number;
  totalPages?: number;
  pagesFinished?: number;
  pagesLeft?: number;
  percentComplete?: number;
  coverUrl: string;
};

type YearTab = {
  year: number;
  gid: string;
};

export function isBookFinished(book: Book): boolean {
  if (book.percentComplete != null) return book.percentComplete >= 100;
  if (book.pagesLeft != null) return book.pagesLeft <= 0;
  return false;
}

export function getBookYears(books: Book[]): number[] {
  return [...new Set(books.map((book) => book.yearRead))].sort((a, b) => b - a);
}

export function getFinishedBookCount(books: Book[]): number {
  return books.filter(isBookFinished).length;
}

export function getFinishedBooksByYear(
  books: Book[],
): Array<{ year: number; count: number }> {
  return getChartYears(books).map((year) => ({
    year,
    count: getFinishedBookCount(books.filter((book) => book.yearRead === year)),
  }));
}

export function getReadingBookCount(books: Book[]): number {
  return books.filter((book) => !isBookFinished(book)).length;
}

export function getPagesReadCount(books: Book[]): number {
  return books.reduce((total, book) => total + (book.pagesFinished ?? 0), 0);
}

function getChartYears(books: Book[]): number[] {
  return [...new Set(books.map((book) => book.yearRead))].sort((a, b) => a - b);
}

export function getBookAuthors(books: Book[]): string[] {
  return [...new Set(books.map((book) => book.author).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }),
  );
}

export function localCoverForTitle(title: string): string {
  return LOCAL_COVERS[title.trim().toLowerCase()] ?? "";
}

export async function fetchReadingLog(): Promise<Book[]> {
  const tabs = await listYearTabs();
  const yearBooks = await Promise.all(
    tabs.map(async (tab) => {
      try {
        const csv = await fetchSheetCsv(tab);
        return parseYearSheet(csv, tab.year);
      } catch {
        return [];
      }
    }),
  );

  const books = yearBooks.flat();
  if (books.length === 0) {
    throw new Error("The reading sheet did not return any books.");
  }
  return books;
}

async function listYearTabs(): Promise<YearTab[]> {
  try {
    const response = await fetch(SHEET_HTMLVIEW_URL);
    if (response.ok) {
      const html = await response.text();
      const tabs = parseYearTabs(html);
      if (tabs.length > 0) return tabs;
    }
  } catch {
    // Fall through to probing year-named tabs.
  }

  return probeYearTabs();
}

function parseYearTabs(html: string): YearTab[] {
  const tabs: YearTab[] = [];
  const pattern =
    /items\.push\(\{name:\s*"([^"]+)",\s*pageUrl:\s*"[^"]*",\s*gid:\s*"(\d+)"/g;

  for (const match of html.matchAll(pattern)) {
    const name = match[1];
    const gid = match[2];
    if (!YEAR_TAB_PATTERN.test(name)) continue;
    tabs.push({ year: Number(name), gid });
  }

  return tabs.sort((a, b) => b.year - a.year);
}

async function probeYearTabs(): Promise<YearTab[]> {
  const currentYear = new Date().getFullYear();
  const years: number[] = [];
  for (let year = currentYear + 1; year >= 2020; year -= 1) {
    years.push(year);
  }

  const tabs = await Promise.all(
    years.map(async (year) => {
      const csv = await fetchYearCsvByName(year);
      return csv.trim() ? { year, gid: "" } : null;
    }),
  );

  return tabs.filter((tab): tab is YearTab => tab != null);
}

async function fetchSheetCsv(tab: YearTab): Promise<string> {
  if (tab.gid) {
    const url = `https://docs.google.com/spreadsheets/d/${READING_SHEET_ID}/export?format=csv&gid=${tab.gid}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Could not load the ${tab.year} reading tab.`);
    }
    return response.text();
  }

  return fetchYearCsvByName(tab.year);
}

async function fetchYearCsvByName(year: number): Promise<string> {
  const url = `https://docs.google.com/spreadsheets/d/${READING_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${year}`;
  const response = await fetch(url);
  if (!response.ok) return "";
  return response.text();
}

export function parseYearSheet(csv: string, year: number): Book[] {
  const rows = parseCsv(csv);
  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => cell.trim() === "Book Name"),
  );
  if (headerIndex < 0) return [];

  const headers = rows[headerIndex].map((cell) => cell.trim());
  const titleIndex = headers.indexOf("Book Name");
  const authorIndex = headers.indexOf("Author");
  const totalIndex = headers.indexOf("Total Pages");
  const finishedIndex = headers.indexOf("Pages Finished");
  const leftIndex = headers.indexOf("Pages Left");
  const percentIndex = headers.indexOf("% Complete");

  if (titleIndex < 0) return [];

  const books: Book[] = [];

  rows.slice(headerIndex + 1).forEach((row, index) => {
    const title = cellAt(row, titleIndex);
    if (!title) return;

    const author = cellAt(row, authorIndex);
    const totalPages = parseNumber(cellAt(row, totalIndex));
    const pagesFinished = parseNumber(cellAt(row, finishedIndex));
    const pagesLeft = parseNumber(cellAt(row, leftIndex));
    const percentComplete =
      parsePercent(cellAt(row, percentIndex)) ??
      computePercent(pagesFinished, totalPages);

    books.push({
      id: `${year}-${index}-${slugify(title)}`,
      title,
      author,
      yearRead: year,
      totalPages,
      pagesFinished,
      pagesLeft,
      percentComplete,
      coverUrl: localCoverForTitle(title),
    });
  });

  return books;
}

function cellAt(row: string[], index: number): string {
  if (index < 0 || index >= row.length) return "";
  return row[index].trim();
}

function parseNumber(value: string): number | undefined {
  if (!value) return undefined;
  const normalized = value.replace(/,/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parsePercent(value: string): number | undefined {
  if (!value) return undefined;
  const normalized = value.replace(/%/g, "").replace(/,/g, "").trim();
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function computePercent(
  finished: number | undefined,
  total: number | undefined,
): number | undefined {
  if (finished == null || total == null || total <= 0) return undefined;
  return (finished / total) * 100;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}
