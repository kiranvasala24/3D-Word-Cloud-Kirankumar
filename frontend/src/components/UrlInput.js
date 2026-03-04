import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
const SAMPLE_URLS = [
    { label: "Modern History", url: "https://en.wikipedia.org/wiki/Artificial_intelligence" },
    { label: "Climate Data", url: "https://en.wikipedia.org/wiki/Climate_change" },
    { label: "Tech Trends", url: "https://en.wikipedia.org/wiki/Large_language_model" },
];
export default function UrlInput({ onSubmit, isLoading }) {
    const [url, setUrl] = useState("");
    const handleSubmit = (e) => {
        e.preventDefault();
        const trimmed = url.trim();
        if (trimmed)
            onSubmit(trimmed);
    };
    return (_jsx("header", { className: "nav-header", children: _jsxs("div", { className: "nav-content", children: [_jsxs("div", { className: "brand-section", children: [_jsx("h1", { className: "brand-title", children: "3D Word Cloud" }), _jsx("p", { className: "brand-subtitle", children: "Visualize the central topics of any article" })] }), _jsxs("form", { onSubmit: handleSubmit, className: "input-group", children: [_jsx("input", { id: "article-url-input", type: "url", value: url, onChange: (e) => setUrl(e.target.value), placeholder: "Paste an article link here...", required: true, className: "main-input", disabled: isLoading, "aria-label": "Article URL" }), _jsx("button", { id: "analyze-submit-button", type: "submit", disabled: isLoading || !url.trim(), className: "analyze-button", children: isLoading ? "Processing..." : "Analyze" })] }), _jsxs("div", { className: "samples-row", children: [_jsx("span", { className: "sample-tag", children: "Try a sample:" }), SAMPLE_URLS.map((sample, i) => (_jsx("button", { id: `sample-chip-${i}`, type: "button", onClick: () => setUrl(sample.url), className: "sample-chip", disabled: isLoading, children: sample.label }, i)))] })] }) }));
}
