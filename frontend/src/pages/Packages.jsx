// ============================================================
//  WanderHub — Packages Page (Airbnb-style)
//  File    : src/pages/Packages.jsx
//  Layout  : sticky category icon bar (Airbnb-style) + filters
//            popover + responsive card grid + pagination.
//  Note    : categories match the backend Package enum exactly.
// ============================================================

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api.js";
import PackageCard, { PackageCardSkeleton } from "../components/cards/PackageCard.jsx";
import Icon from "../components/ui/Icons.jsx";

// ── Categories (= backend enum) with icons ────────────────────
const CATEGORIES = [
    { label: "Beach", icon: Icon.Globe },
    { label: "Adventure", icon: Icon.Compass },
    { label: "Luxury", icon: Icon.Sparkle },
    { label: "Family", icon: Icon.Users },
    { label: "International", icon: Icon.Plane },
    { label: "Domestic", icon: Icon.MapPin },
    { label: "Hill Station", icon: Icon.Package },
    { label: "Wildlife", icon: Icon.Eye },
    { label: "Cultural", icon: Icon.Hotel },
];

const SORT_OPTIONS = [
    { label: "Newest First", value: "-createdAt" },
    { label: "Price: Low → High", value: "price" },
    { label: "Price: High → Low", value: "-price" },
    { label: "Top Rated", value: "-rating" },
    { label: "Duration: Short", value: "duration" },
    { label: "Duration: Long", value: "-duration" },
];
const LIMIT = 12;
const MAX_PRICE = 200000;

// ── Pagination ────────────────────────────────────────────────
const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1);
    const withDots = [];
    pages.forEach((p, i) => {
        if (i > 0 && p - pages[i - 1] > 1) withDots.push("…");
        withDots.push(p);
    });

    return (
        <div className="flex items-center justify-center gap-2 mt-12 flex-wrap">
            <button
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
                aria-label="Previous page"
                className="w-10 h-10 rounded-full border border-line flex items-center justify-center
                   text-ink disabled:opacity-30 hover:border-ink transition-colors cursor-pointer"
            >
                <Icon.ChevronLeft className="w-4 h-4" />
            </button>
            {withDots.map((p, i) =>
                p === "…" ? (
                    <span key={`dots-${i}`} className="text-ink-faint px-1">…</span>
                ) : (
                    <button
                        key={p}
                        onClick={() => onPageChange(p)}
                        aria-current={p === currentPage ? "page" : undefined}
                        className={`w-10 h-10 rounded-full text-sm font-bold transition-all cursor-pointer
              ${p === currentPage
                                ? "bg-ink text-white"
                                : "text-ink hover:bg-surface-soft"}`}
                    >
                        {p}
                    </button>
                )
            )}
            <button
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                aria-label="Next page"
                className="w-10 h-10 rounded-full border border-line flex items-center justify-center
                   text-ink disabled:opacity-30 hover:border-ink transition-colors cursor-pointer"
            >
                <Icon.ChevronRight className="w-4 h-4" />
            </button>
        </div>
    );
};

// ── Filters panel (desktop popover + mobile sheet) ────────────
const FiltersPanel = ({ filters, onFilterChange, onReset, onClose }) => (
    <div className="flex flex-col gap-6 text-sm">
        {/* Keyword */}
        <div>
            <label htmlFor="flt-search" className="text-ink font-bold block mb-2">Keyword</label>
            <div className="relative">
                <Icon.Search className="w-4 h-4 text-ink-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                    id="flt-search"
                    type="text" name="search"
                    value={filters.search} onChange={onFilterChange}
                    placeholder="Try 'Bali', 'safari', 'snow'…"
                    className="w-full border border-line rounded-xl pl-10 pr-3 py-2.5 text-sm text-ink
                     outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 placeholder:text-ink-faint"
                />
            </div>
        </div>

        {/* Price range */}
        <div>
            <label htmlFor="flt-price" className="text-ink font-bold block mb-1">
                Max budget
            </label>
            <p className="text-brand-600 font-extrabold text-lg mb-2">
                ₹{Number(filters.maxPrice).toLocaleString("en-IN")}
                {Number(filters.maxPrice) >= MAX_PRICE && "+"}
            </p>
            <input
                id="flt-price"
                type="range" name="maxPrice"
                value={filters.maxPrice} min={5000} max={MAX_PRICE} step={1000}
                onChange={onFilterChange}
                className="w-full accent-brand-500 cursor-pointer"
            />
            <div className="flex justify-between text-xs text-ink-faint mt-1">
                <span>₹5,000</span><span>₹2,00,000+</span>
            </div>
        </div>

        {/* Min rating */}
        <div>
            <span className="text-ink font-bold block mb-2">Minimum rating</span>
            <div className="flex gap-2 flex-wrap">
                {[0, 3, 3.5, 4, 4.5].map((r) => (
                    <button
                        key={r}
                        type="button"
                        onClick={() => onFilterChange({ target: { name: "minRating", value: r } })}
                        className={`flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold border
                        transition-all cursor-pointer
              ${Number(filters.minRating) === r
                                ? "bg-ink border-ink text-white"
                                : "border-line text-ink-soft hover:border-ink"}`}
                    >
                        {r === 0 ? "Any" : (<><Icon.Star className="w-3 h-3" />{r}+</>)}
                    </button>
                ))}
            </div>
        </div>

        {/* Duration */}
        <div>
            <span className="text-ink font-bold block mb-2">Trip length (days)</span>
            <div className="flex items-center gap-3">
                <input type="number" name="minDuration" value={filters.minDuration}
                    min={1} max={30} onChange={onFilterChange} placeholder="Min" aria-label="Minimum days"
                    className="w-full border border-line rounded-xl px-3 py-2.5 text-sm text-ink
                     outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
                />
                <span className="text-ink-faint">–</span>
                <input type="number" name="maxDuration" value={filters.maxDuration}
                    min={1} max={30} onChange={onFilterChange} placeholder="Max" aria-label="Maximum days"
                    className="w-full border border-line rounded-xl px-3 py-2.5 text-sm text-ink
                     outline-none focus:border-ink focus:ring-2 focus:ring-ink/10"
                />
            </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-line-soft">
            <button onClick={onReset} type="button"
                className="text-sm font-bold text-ink underline hover:text-brand-600 cursor-pointer">
                Clear all
            </button>
            {onClose && (
                <button onClick={onClose} type="button"
                    className="px-6 py-2.5 bg-ink text-white text-sm font-bold rounded-xl
                     hover:bg-black transition-colors cursor-pointer">
                    Show results
                </button>
            )}
        </div>
    </div>
);

// ============================================================
//  Packages Page
// ============================================================
const Packages = () => {
    const [searchParams] = useSearchParams();

    const [filters, setFilters] = useState({
        search: searchParams.get("search") || "",
        category: searchParams.get("category") || "",
        maxPrice: searchParams.get("maxPrice") || MAX_PRICE,
        minRating: searchParams.get("minRating") || 0,
        minDuration: searchParams.get("minDuration") || "",
        maxDuration: searchParams.get("maxDuration") || "",
    });
    const [sort, setSort] = useState(searchParams.get("sort") || "-createdAt");
    const [page, setPage] = useState(1);
    const [packages, setPackages] = useState([]);
    const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    // Re-sync from URL (e.g. arriving from the home search)
    useEffect(() => {
        setFilters({
            search: searchParams.get("search") || "",
            category: searchParams.get("category") || "",
            maxPrice: searchParams.get("maxPrice") || MAX_PRICE,
            minRating: searchParams.get("minRating") || 0,
            minDuration: searchParams.get("minDuration") || "",
            maxDuration: searchParams.get("maxDuration") || "",
        });
        setPage(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchParams.toString()]);

    const buildQuery = useCallback(() => {
        const params = new URLSearchParams();
        params.set("page", page); params.set("limit", LIMIT); params.set("sort", sort);
        if (filters.search) params.set("search", filters.search.trim());
        if (filters.category) params.set("category", filters.category);
        if (Number(filters.maxPrice) < MAX_PRICE) params.set("maxPrice", filters.maxPrice);
        if (Number(filters.minRating) > 0) params.set("minRating", filters.minRating);
        if (filters.minDuration) params.set("minDuration", filters.minDuration);
        if (filters.maxDuration) params.set("maxDuration", filters.maxDuration);
        return params.toString();
    }, [filters, sort, page]);

    useEffect(() => {
        setLoading(true); setError(null);
        api.get(`/packages?${buildQuery()}`)
            .then(({ data }) => {
                setPackages(data.data || []);
                setMeta({ total: data.total || 0, totalPages: data.totalPages || 1 });
            })
            .catch((err) => {
                setError(err.response?.data?.message || "Failed to load packages.");
                setPackages([]);
            })
            .finally(() => setLoading(false));
    }, [buildQuery]);

    const handleFilterChange = ({ target: { name, value } }) => {
        setFilters((f) => ({ ...f, [name]: value }));
        setPage(1);
    };
    const handleReset = () => {
        setFilters({
            search: "", category: "",
            maxPrice: MAX_PRICE, minRating: 0, minDuration: "", maxDuration: "",
        });
        setSort("-createdAt"); setPage(1);
    };
    const handlePageChange = (p) => {
        setPage(p);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const pickCategory = (cat) => {
        setFilters((f) => ({ ...f, category: f.category === cat ? "" : cat }));
        setPage(1);
    };

    const extraFilterCount =
        (filters.search ? 1 : 0) +
        (Number(filters.maxPrice) < MAX_PRICE ? 1 : 0) +
        (Number(filters.minRating) > 0 ? 1 : 0) +
        (filters.minDuration || filters.maxDuration ? 1 : 0);

    return (
        <div className="min-h-screen bg-white text-ink">

            {/* ══ Category bar (sticky, Airbnb-style) ═══════════════ */}
            <div className="sticky top-16 sm:top-[72px] z-40 bg-white border-b border-line-soft shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-3 py-1">

                    {/* Scrollable category icons */}
                    <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar py-2">
                        {CATEGORIES.map(({ label, icon: CatIcon }) => {
                            const active = filters.category === label;
                            return (
                                <button
                                    key={label}
                                    onClick={() => pickCategory(label)}
                                    aria-pressed={active}
                                    className={`flex flex-col items-center gap-1.5 px-4 py-2 min-w-fit border-b-2
                              transition-all cursor-pointer group
                    ${active
                                            ? "border-ink text-ink"
                                            : "border-transparent text-ink-soft hover:text-ink hover:border-line"}`}
                                >
                                    <CatIcon className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform group-hover:scale-110
                                       ${active ? "" : "opacity-70"}`} />
                                    <span className="text-xs font-semibold whitespace-nowrap">{label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Filters button */}
                    <button
                        onClick={() => setDrawerOpen(true)}
                        className="flex items-center gap-2 px-4 py-2.5 border border-line rounded-xl text-sm
                       font-semibold text-ink hover:border-ink transition-colors cursor-pointer flex-shrink-0"
                    >
                        <Icon.Filter className="w-4 h-4" />
                        <span className="hidden sm:inline">Filters</span>
                        {extraFilterCount > 0 && (
                            <span className="w-5 h-5 rounded-full bg-ink text-white text-[10px] font-bold
                               flex items-center justify-center">
                                {extraFilterCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {/* ══ Content ═══════════════════════════════════════════ */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

                {/* Toolbar */}
                <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
                    <p className="text-ink-soft text-sm" aria-live="polite">
                        {loading
                            ? "Searching amazing trips…"
                            : `${meta.total} trip${meta.total !== 1 ? "s" : ""} found`}
                        {filters.category && (
                            <span className="ml-1.5 font-bold text-ink">in {filters.category}</span>
                        )}
                    </p>

                    <div className="flex items-center gap-2 ml-auto">
                        <label htmlFor="sort" className="text-ink-faint text-xs font-semibold">Sort</label>
                        <select
                            id="sort"
                            value={sort}
                            onChange={(e) => { setSort(e.target.value); setPage(1); }}
                            className="bg-white text-ink border border-line rounded-xl px-3 py-2 text-sm
                         outline-none focus:border-ink cursor-pointer"
                        >
                            {SORT_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Grid / states */}
                {error ? (
                    <div className="flex flex-col items-center py-24 gap-4 text-center">
                        <Icon.Alert className="w-12 h-12 text-brand-500" />
                        <p className="text-ink font-bold text-lg">{error}</p>
                        <p className="text-ink-soft text-sm">Is the backend running on port 5000?</p>
                        <button onClick={() => setPage(1)}
                            className="px-6 py-2.5 bg-ink text-white rounded-full text-sm font-bold cursor-pointer">
                            Try again
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-8">
                            {loading
                                ? Array.from({ length: 8 }, (_, i) => <PackageCardSkeleton key={i} />)
                                : packages.length === 0 ? (
                                    <div className="col-span-full flex flex-col items-center py-24 gap-4 text-center">
                                        <Icon.Search className="w-12 h-12 text-ink-faint" />
                                        <h3 className="text-ink text-xl font-extrabold">No exact matches</h3>
                                        <p className="text-ink-soft text-sm max-w-xs">
                                            Try changing or removing some filters, or broaden your search area.
                                        </p>
                                        <button onClick={handleReset}
                                            className="mt-2 px-6 py-3 border border-ink text-ink rounded-full text-sm
                                 font-bold hover:bg-surface-soft transition-colors cursor-pointer">
                                            Remove all filters
                                        </button>
                                    </div>
                                ) : packages.map((pkg) => <PackageCard key={pkg._id} pkg={pkg} />)}
                        </div>

                        {!loading && packages.length > 0 && (
                            <Pagination currentPage={page} totalPages={meta.totalPages} onPageChange={handlePageChange} />
                        )}
                    </>
                )}
            </div>

            {/* ══ Filters modal/sheet ═══════════════════════════════ */}
            {drawerOpen && (
                <>
                    <div
                        className="fixed inset-0 bg-black/50 z-50 animate-fade-in"
                        onClick={() => setDrawerOpen(false)}
                        aria-hidden
                    />
                    <div
                        role="dialog" aria-modal="true" aria-label="Filters"
                        className="fixed z-50 bg-white shadow-card flex flex-col animate-zoom-in
                       inset-x-0 bottom-0 rounded-t-3xl max-h-[85vh]
                       sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2
                       sm:w-[480px] sm:rounded-3xl sm:max-h-[80vh]"
                    >
                        <div className="flex items-center justify-between px-6 py-4 border-b border-line-soft">
                            <button onClick={() => setDrawerOpen(false)} aria-label="Close filters"
                                className="p-1.5 hover:bg-surface-soft rounded-full transition-colors cursor-pointer">
                                <Icon.Close className="w-5 h-5 text-ink" />
                            </button>
                            <h2 className="font-extrabold text-ink">Filters</h2>
                            <span className="w-8" />
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <FiltersPanel
                                filters={filters}
                                onFilterChange={handleFilterChange}
                                onReset={handleReset}
                                onClose={() => setDrawerOpen(false)}
                            />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Packages;
