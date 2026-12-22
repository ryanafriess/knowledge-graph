import { useEffect, useId, useState } from "react";
import type { KeyboardEvent } from "react";

import { Search, X, FileText } from "lucide-react";

import { searchArticles } from "../api/client";
import type { Article } from "../types/graph";

import "./ArticleSearch.css";

interface ArticleSearchProps {
    label: string;
    value: Article | null;
    onChange: (article: Article | null) => void;
    placeholder?: string;
}

export default function ArticleSearch({
    label,
    value,
    onChange,
    placeholder = "Search for an article..."
}: ArticleSearchProps) {

    const inputId = useId();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState<Article[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    useEffect(() => {
        if (!query.trim() || value) return;

        let cancelled = false;

        const timer = setTimeout(async () => {
            try {
                const articles = await searchArticles(query);

                if (!cancelled) {
                    setResults(articles);
                }
            } catch {
                if (!cancelled) {
                    setError("Unable to search articles.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query, value]);

    function handleInput(text: string) {
        setQuery(text);
        onChange(null);
        setResults([]);
        setError("");
        setActiveIndex(-1);
        setLoading(Boolean(text.trim()));
        setOpen(true);
    }

    function selectArticle(article: Article) {
        onChange(article);
        setQuery("");
        setResults([]);
        setLoading(false);
        setError("");
        setOpen(false);
        setActiveIndex(-1);
    }

    function clearSelection() {
        handleInput("");
        setOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
        if (e.key === "Escape") {
            setOpen(false);
            return;
        }

        if (results.length === 0 || value) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActiveIndex(
                index => Math.min(index + 1, results.length - 1)
            );
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            setActiveIndex(
                index => Math.max(index - 1, 0)
            );
        }

        if (e.key === "Enter" && open && activeIndex >= 0) {
            e.preventDefault();
            selectArticle(results[activeIndex]);
        }
    }

    const showDropdown =
        open && !value && Boolean(query.trim());

    return (
        <div className="article-search">
            <label htmlFor={inputId}>{label}</label>

            <div className="article-search-input">
                <Search size={19} />

                <input
                    id={inputId}
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={showDropdown}
                    aria-controls={
                        showDropdown && results.length > 0
                            ? `${inputId}-results`
                            : undefined
                    }
                    aria-activedescendant={
                        showDropdown && activeIndex >= 0
                            ? `${inputId}-option-${activeIndex}`
                            : undefined
                    }
                    value={value ? value.title : query}
                    placeholder={placeholder}
                    onChange={e => handleInput(e.target.value)}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onKeyDown={handleKeyDown}
                />

                {(query || value) && (
                    <button
                        type="button"
                        aria-label="Clear search"
                        onClick={clearSelection}
                    >
                        <X size={18} />
                    </button>
                )}
            </div>

            {showDropdown && (
                <div className="article-dropdown">
                    {loading && (
                        <p className="search-status">Searching...</p>
                    )}

                    {error && (
                        <p className="search-status">{error}</p>
                    )}

                    {!loading && !error && results.length === 0 && (
                        <p className="search-status">
                            No matching articles
                        </p>
                    )}

                    {results.length > 0 && (
                        <ul
                            id={`${inputId}-results`}
                            role="listbox"
                        >
                            {results.map((article, index) => (
                                <li
                                    key={article.id}
                                    id={`${inputId}-option-${index}`}
                                    role="option"
                                    aria-selected={index === activeIndex}
                                    className={`article-option ${
                                        index === activeIndex
                                            ? "active"
                                            : ""
                                    }`}
                                    onMouseDown={e => e.preventDefault()}
                                    onClick={() => selectArticle(article)}
                                    onMouseEnter={() => setActiveIndex(index)}
                                >
                                    <FileText size={16} />
                                    <span>{article.title}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}