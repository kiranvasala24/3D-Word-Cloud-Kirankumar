import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import WordSphere from "./WordSphere";
const PALETTE = [
    "#6c63ff", "#3ecfcf", "#ff6b9d", "#ffd166",
    "#06d6a0", "#ef476f", "#a8dadc", "#f4a261",
    "#e9c46a", "#9b5de5", "#f15bb5", "#00bbf9",
];
function fibonacciSphere(count, radius) {
    const positions = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const r = Math.sqrt(1 - y * y);
        const theta = goldenAngle * i;
        positions.push([
            Math.cos(theta) * r * radius,
            y * radius,
            Math.sin(theta) * r * radius,
        ]);
    }
    return positions;
}
export default function WordCloud({ words }) {
    const groupRef = useRef(null);
    const radius = useMemo(() => {
        const base = 3.5;
        const scale = Math.sqrt(words.length / 30);
        return base + scale * 1.2;
    }, [words.length]);
    const positions = useMemo(() => fibonacciSphere(words.length, radius), [words.length, radius]);
    const colors = useMemo(() => words.map((_, i) => PALETTE[i % PALETTE.length]), [words]);
    useFrame((_state, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.08;
        }
    });
    return (_jsxs(_Fragment, { children: [_jsx(OrbitControls, { enableZoom: true, enablePan: false, autoRotate: false }), _jsx("ambientLight", { intensity: 0.6 }), _jsx("pointLight", { position: [10, 10, 10], intensity: 1 }), _jsx("group", { ref: groupRef, children: words.map((w, i) => (_jsx(WordSphere, { word: w, position: positions[i], color: colors[i] }, w.word))) })] }));
}
