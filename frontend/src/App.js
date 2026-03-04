import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useState, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import UrlInput from "./components/UrlInput";
import WordCloud from "./components/WordCloud";
const API_BASE = "http://localhost:8000";
export default function App() {
    const [state, setState] = useState("idle");
    const [words, setWords] = useState([]);
    const [error, setError] = useState("");
    const [articleTitle, setArticleTitle] = useState("");
    const cursorRef = useRef(null);
    const followerRef = useRef(null);
    useEffect(() => {
        const moveCursor = (e) => {
            if (cursorRef.current && followerRef.current) {
                cursorRef.current.style.left = `${e.clientX}px`;
                cursorRef.current.style.top = `${e.clientY}px`;
                followerRef.current.style.left = `${e.clientX}px`;
                followerRef.current.style.top = `${e.clientY}px`;
            }
        };
        window.addEventListener("mousemove", moveCursor);
        return () => window.removeEventListener("mousemove", moveCursor);
    }, []);
    const handleAnalyze = useCallback(async (url) => {
        setState("loading");
        setError("");
        setArticleTitle("");
        try {
            const res = await fetch(`${API_BASE}/analyze`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data?.detail ?? `Analysis failed`);
            }
            const data = await res.json();
            setWords(data.words);
            setArticleTitle(data.title);
            setState("success");
        }
        catch (err) {
            setError(err instanceof Error ? err.message : "Something really went wrong.");
            setState("error");
        }
    }, []);
    return (_jsxs("main", { className: "app-container", id: "main-explorer", children: [_jsx("div", { ref: cursorRef, className: "custom-cursor" }), _jsx("div", { ref: followerRef, className: "custom-cursor-follower" }), _jsx(UrlInput, { onSubmit: handleAnalyze, isLoading: state === "loading" }), state === "success" && articleTitle && (_jsxs("div", { className: "title-overlay-container", children: [_jsx("p", { className: "title-tag-text", children: "CURRENT SEARCH" }), _jsx("h2", { id: "article-title-display", className: "title-main-text", children: articleTitle })] })), state === "error" && (_jsxs("div", { className: "error-container", id: "error-message", children: [_jsx("span", { style: { fontSize: "2rem", marginBottom: 16 }, children: "\uD83D\uDEF0\uFE0F" }), _jsx("p", { children: error }), _jsx("button", { id: "reset-state-button", onClick: () => setState("idle"), className: "analyze-button", style: { marginTop: 24, padding: "10px 32px" }, children: "Try Again" })] })), state === "loading" && (_jsxs("div", { className: "overlay", id: "loading-overlay", children: [_jsx("div", { className: "spinner" }), _jsx("p", { className: "brand-subtitle", style: { marginTop: 24, fontSize: '1rem' }, children: "Processing your article..." })] })), state === "success" && words.length > 0 ? (_jsx("div", { style: { width: '100%', height: '100%' }, id: "canvas-wrapper", children: _jsx(Canvas, { camera: { position: [0, 0, 12], fov: 60 }, style: { background: "transparent" }, children: _jsx(WordCloud, { words: words }) }) })) : state === "idle" ? (_jsx("div", { className: "overlay", id: "hero-overlay", children: _jsxs("div", { className: "hero-container", children: [_jsx("h2", { className: "hero-title", children: "Step into the News" }), _jsx("p", { className: "hero-subtitle", children: "Visualize any article in a dynamic 3D landscape." })] }) })) : null, _jsxs("footer", { className: "footer", id: "main-footer", children: ["3D Word Cloud \u2022 ", articleTitle ? `Exploring: ${articleTitle.substring(0, 30)}...` : `Interactive Visualization`] })] }));
}
