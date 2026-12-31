import { useEffect, useMemo, useState } from "react";
import PageTitle from "../../components/PageTitle/PageTitle";
import { lookupCoverUrl } from "../../data/covers";
import {
  fetchReadingLog,
  getBookAuthors,
  getBookYears,
  getFinishedBookCount,
  getFinishedBooksByYear,
  isBookFinished,
  type Book,
} from "../../data/reading";
import "./ReadingPage.css";

type YearFilter = "all" | number;
type StatusFilter = "all" | "finished" | "reading";
type AuthorFilter = "all" | string;
type LoadState = "loading" | "ready" | "error";

const COVER_LOOKUP_CONCURRENCY = 4;

export default function ReadingPage() {
  const currentYear = new Date().getFullYear();
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [year, setYear] = useState<YearFilter>(currentYear);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [author, setAuthor] = useState<AuthorFilter>("all");

  useEffect(() => {
    let cancelled = false;

    async function loadReadingLog() {
      try {
        const books = await fetchReadingLog();
        if (cancelled) return;

        setAllBooks(books);
        setLoadState("ready");

        const years = getBookYears(books);
        setYear((current) => {
          if (current === "all") return current;
          if (years.includes(current)) return current;
          return years[0] ?? "all";
        });

        const pending = books.filter((book) => !book.coverUrl);
        for (let i = 0; i < pending.length; i += COVER_LOOKUP_CONCURRENCY) {
          const batch = pending.slice(i, i + COVER_LOOKUP_CONCURRENCY);
          const results = await Promise.all(
            batch.map(async (book) => ({
              id: book.id,
              coverUrl: await lookupCoverUrl(book.title, book.author).catch(
                () => "",
              ),
            })),
          );

          if (cancelled) return;

          setAllBooks((current) =>
            current.map((book) => {
              const match = results.find((result) => result.id === book.id);
              return match?.coverUrl
                ? { ...book, coverUrl: match.coverUrl }
                : book;
            }),
          );
        }
      } catch (error: unknown) {
        if (cancelled) return;
        setLoadState("error");
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Could not load the reading log.",
        );
      }
    }

    void loadReadingLog();

    return () => {
      cancelled = true;
    };
  }, []);

  const years = useMemo(() => getBookYears(allBooks), [allBooks]);
  const finishedTotal = useMemo(
    () => getFinishedBookCount(allBooks),
    [allBooks],
  );
  const finishedByYear = useMemo(
    () => getFinishedBooksByYear(allBooks),
    [allBooks],
  );

  const scopedBooks = useMemo(() => {
    return allBooks.filter((book) => {
      if (year !== "all" && book.yearRead !== year) return false;
      if (status === "finished" && !isBookFinished(book)) return false;
      if (status === "reading" && isBookFinished(book)) return false;
      return true;
    });
  }, [allBooks, year, status]);

  const authors = useMemo(() => getBookAuthors(scopedBooks), [scopedBooks]);

  useEffect(() => {
    if (author !== "all" && !authors.includes(author)) {
      setAuthor("all");
    }
  }, [author, authors]);

  const books = useMemo(() => {
    if (author === "all") return scopedBooks;
    return scopedBooks.filter((book) => book.author === author);
  }, [scopedBooks, author]);

  const hasActiveFilters =
    year !== "all" || status !== "all" || author !== "all";

  const clearFilters = () => {
    setYear("all");
    setStatus("all");
    setAuthor("all");
  };

  return (
    <article className="reading-page">
      <header className="reading-header">
        <PageTitle title="Reading" />
        <p className="reading-lead">
          From my reading log — filter by year, status, or author.
        </p>
      </header>

      {loadState === "loading" && (
        <p className="reading-status">Loading books from the reading log…</p>
      )}

      {loadState === "error" && (
        <p className="reading-status reading-status--error">
          {errorMessage} Refresh the page to try again.
        </p>
      )}

      {loadState === "ready" && (
        <>
          <section className="reading-stats" aria-label="Books finished">
            <p className="reading-stats-total">
              <span className="reading-stats-number">{finishedTotal}</span>
              {finishedTotal === 1 ? "book read" : "books read"}
            </p>
            <ul className="reading-stats-years">
              {finishedByYear.map(({ year: finishedYear, count }) => (
                <li key={finishedYear} className="reading-stats-year">
                  <span className="reading-stats-year-label">{finishedYear}</span>
                  <span className="reading-stats-year-count">{count}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="reading-filters">
            <div className="reading-filter-group" role="group" aria-label="Year">
              <p className="reading-filter-label">Year</p>
              <div className="reading-filter-pills">
                <button
                  type="button"
                  className={`reading-filter${year === "all" ? " is-active" : ""}`}
                  aria-pressed={year === "all"}
                  onClick={() => setYear("all")}
                >
                  All
                </button>
                {years.map((y) => (
                  <button
                    key={y}
                    type="button"
                    className={`reading-filter${year === y ? " is-active" : ""}`}
                    aria-pressed={year === y}
                    onClick={() => setYear(y)}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="reading-filter-group"
              role="group"
              aria-label="Status"
            >
              <p className="reading-filter-label">Status</p>
              <div className="reading-filter-pills">
                {(
                  [
                    ["all", "All"],
                    ["finished", "Finished"],
                    ["reading", "Reading"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`reading-filter${status === value ? " is-active" : ""}`}
                    aria-pressed={status === value}
                    onClick={() => setStatus(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="reading-filter-group">
              <label className="reading-filter-label" htmlFor="reading-author">
                Author
              </label>
              <select
                id="reading-author"
                className="reading-author-select"
                value={author}
                onChange={(event) =>
                  setAuthor(event.target.value as AuthorFilter)
                }
              >
                <option value="all">All authors</option>
                {authors.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="reading-results-bar">
            <p className="reading-results-count">
              {books.length} {books.length === 1 ? "book" : "books"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="reading-clear-filters"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>

          {books.length === 0 ? (
            <p className="reading-empty">No books match these filters.</p>
          ) : (
            <ul className="reading-grid">
              {books.map((book, index) => {
                const finished = isBookFinished(book);
                const percent = Math.max(
                  0,
                  Math.min(100, book.percentComplete ?? (finished ? 100 : 0)),
                );

                return (
                  <li
                    key={book.id}
                    className="reading-item"
                    style={{
                      animationDelay: `${0.04 * Math.min(index, 20)}s`,
                    }}
                  >
                    <div className="reading-cover-wrap">
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={`Cover of ${book.title}`}
                          className="reading-cover"
                          loading="lazy"
                          width={200}
                          height={300}
                        />
                      ) : (
                        <div
                          className="reading-cover reading-cover--fallback"
                          aria-label={`No cover available for ${book.title}`}
                        >
                          <span>{book.title}</span>
                        </div>
                      )}
                    </div>
                    <div className="reading-meta">
                      <h2 className="reading-title">{book.title}</h2>
                      <p className="reading-author">{book.author}</p>
                      <p className="reading-year">
                        {finished ? `Finished ${book.yearRead}` : `Reading in ${book.yearRead}`}
                      </p>
                      {!finished && (
                        <div className="reading-progress">
                          <div
                            className="reading-progress-bar"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(percent)}
                            aria-label={`${book.title} progress`}
                          >
                            <span style={{ width: `${percent}%` }} />
                          </div>
                          <p className="reading-progress-label">
                            {formatProgress(book, percent)}
                          </p>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </article>
  );
}

function formatProgress(book: Book, percent: number): string {
  const rounded = Math.round(percent);
  if (book.pagesFinished != null && book.totalPages != null) {
    return `${formatPageCount(book.pagesFinished)} / ${formatPageCount(book.totalPages)} pages · ${rounded}%`;
  }
  return `${rounded}%`;
}

function formatPageCount(value: number): string {
  return Math.round(value).toLocaleString();
}
