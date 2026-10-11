import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "../api.js";
import { useMeta } from "../hooks.js";
import { formatDay, formatMoney } from "../utils.js";
import SearchBar from "../components/SearchBar.jsx";
import Filters from "../components/Filters.jsx";
import ListingCard from "../components/ListingCard.jsx";
import { CardSkeletons, ErrorState, NoResults } from "../components/States.jsx";

const PAGE_SIZE = 12;

// Home page: compact hero + search, filters, then the listings (with "Load more").
// Every search and filter lives in the URL (?q=goa&category=villa&maxPrice=5000&sort=price_asc ...)
// so results can be bookmarked and the back button works.
export default function Home() {
  const [params, setParams] = useSearchParams();
  const meta = useMeta();
  const [showTax, setShowTax] = useState(false);

  const search = {
    q: params.get("q") || "",
    checkIn: params.get("checkIn") || "",
    checkOut: params.get("checkOut") || "",
    guests: params.get("guests") || "",
  };
  const filters = {
    category: params.get("category") || "",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    amenities: (params.get("amenities") || "").split(",").filter(Boolean),
    sort: params.get("sort") || "",
  };
  const hasSearch = Object.values(search).some(Boolean);
  const activeCount = (hasSearch ? 1 : 0) + (filters.category ? 1 : 0) + (filters.minPrice || filters.maxPrice ? 1 : 0) + filters.amenities.length + (filters.sort ? 1 : 0);

  // The API query for page 1; the page number is added when fetching.
  const baseQuery = useMemo(() => {
    const query = new URLSearchParams();
    Object.entries({ ...search, ...filters, amenities: filters.amenities.join(",") }).forEach(([key, value]) => value && query.set(key, value));
    query.set("limit", String(PAGE_SIZE));
    return query.toString();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const [result, setResult] = useState({ listings: [], total: 0, page: 0, hasMore: false });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState("");
  const [tick, setTick] = useState(0);

  // First page: runs whenever the search or filters change. `active` ignores answers that arrive late.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setMoreError("");
    api
      .get(`/listings?${baseQuery}&page=1`)
      .then((data) => active && setResult(data))
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [baseQuery, tick]);

  async function loadMore() {
    setLoadingMore(true);
    setMoreError("");
    try {
      const data = await api.get(`/listings?${baseQuery}&page=${result.page + 1}`);
      // never show the same listing twice if the data changed between pages
      setResult((prev) => {
        const have = new Set(prev.listings.map((l) => l._id));
        return { ...data, listings: [...prev.listings, ...data.listings.filter((l) => !have.has(l._id))] };
      });
    } catch (err) {
      setMoreError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }

  // Merge changes into the URL; empty values are dropped and the list starts again from page 1.
  const update = useCallback(
    (patch) => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        Object.entries(patch).forEach(([key, value]) => {
          const text = Array.isArray(value) ? value.join(",") : value;
          if (text) next.set(key, text);
          else next.delete(key);
        });
        return next;
      });
    },
    [setParams]
  );

  const clearAll = () => setParams({});

  const countText = loading ? "Loading places..." : error ? "" : `Showing ${result.listings.length} of ${result.total} place${result.total === 1 ? "" : "s"}`;
  const empty = !loading && !error && result.listings.length === 0;

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Find your stay anywhere in India</h1>
          <p className="lead">From city studios to hill cabins and beach huts. Pick your dates and book in minutes.</p>
          <SearchBar key={`${search.q}|${search.checkIn}|${search.checkOut}|${search.guests}`} initial={search} onSearch={(values) => update(values)} />
        </div>
      </section>

      <div className="container">
        {hasSearch && (
          <div className="filter-chips" aria-label="Active search">
            {search.q && <span className="chip">{search.q}</span>}
            {search.checkIn && <span className="chip">{formatDay(search.checkIn)} &rarr; {formatDay(search.checkOut)}</span>}
            {search.guests && <span className="chip">{search.guests}+ guests</span>}
          </div>
        )}

        {meta.error ? (
          <div className="alert alert-warning" role="alert" style={{ marginTop: "1rem" }}>
            Filters couldn't be loaded. <button type="button" className="btn btn-ghost btn-sm" onClick={meta.reload}>Try again</button>
          </div>
        ) : (
          <Filters values={filters} meta={meta} activeCount={activeCount} onChange={update} onClearAll={clearAll} countText={countText} />
        )}

        <label className="switch tax-switch">
          <input type="checkbox" checked={showTax} onChange={(e) => setShowTax(e.target.checked)} />
          Show GST note (+18%)
        </label>

        {loading && <CardSkeletons />}
        {error && <ErrorState error={error} onRetry={() => setTick((t) => t + 1)} />}

        {empty && (
          activeCount > 0 ? (
            <NoResults
              title="No places match your search"
              action={<button type="button" className="btn btn-outline" onClick={clearAll}><X size={15} /> Clear all filters</button>}
            >
              Try different dates, a wider price range, fewer amenities or another destination.
              {(filters.minPrice || filters.maxPrice) && <> Price filter: {filters.minPrice ? formatMoney(Number(filters.minPrice)) : "any"} to {filters.maxPrice ? formatMoney(Number(filters.maxPrice)) : "any"}.</>}
            </NoResults>
          ) : (
            <NoResults
              title="No listings yet"
              action={<Link to="/listings/create" className="btn btn-primary">Add the first listing</Link>}
            >
              Be the first to host a place on WanderLust. If you expected sample places here, run <code>node init/index.js</code> in the server folder.
            </NoResults>
          )
        )}

        {!loading && !error && result.listings.length > 0 && (
          <>
            <div className="grid">
              {result.listings.map((listing) => (
                <ListingCard key={listing._id} listing={listing} showTax={showTax} />
              ))}
            </div>
            {result.hasMore && (
              <div className="center load-more">
                <button type="button" className="btn btn-outline" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Loading..." : "Load more places"}
                </button>
                {moreError && <div className="error-text" role="alert">{moreError}</div>}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
