import { memo, useEffect, useRef } from 'react';
import * as THREE from 'three';

interface StudioCircuitBackgroundProps {
    isDark: boolean;
}

type Point = [number, number];

interface MacroBus {
    id: string;
    points: Point[];
    speed: number;
    phase: number;
    reverse?: boolean;
}

interface CircuitTrace {
    id: string;
    points: Point[];
    speed: number;
    phase: number;
    reverse?: boolean;
    active?: boolean;
}

function offsetPolyline(points: Point[], offset: number): Point[] {
    if (points.length < 2) return points;

    const segments = points.slice(0, -1).map((p0, i) => {
        const p1 = points[i + 1];
        const dx = p1[0] - p0[0];
        const dy = p1[1] - p0[1];
        const len = Math.hypot(dx, dy) || 1;
        const tx = dx / len;
        const ty = dy / len;
        const nx = -ty;
        const ny = tx;
        return {
            q0: [p0[0] + nx * offset, p0[1] + ny * offset] as Point,
            q1: [p1[0] + nx * offset, p1[1] + ny * offset] as Point,
            tx,
            ty,
        };
    });

    const result: Point[] = [segments[0].q0];

    for (let i = 0; i < segments.length - 1; i++) {
        const s1 = segments[i];
        const s2 = segments[i + 1];
        const denom = s1.tx * s2.ty - s1.ty * s2.tx;

        if (Math.abs(denom) < 1e-4) {
            result.push(s1.q1);
        } else {
            const t =
                ((s2.q0[0] - s1.q0[0]) * s2.ty - (s2.q0[1] - s1.q0[1]) * s2.tx) /
                denom;
            result.push([s1.q0[0] + t * s1.tx, s1.q0[1] + t * s1.ty]);
        }
    }

    result.push(segments[segments.length - 1].q1);
    return result;
}

function strokePolyline(ctx: CanvasRenderingContext2D, points: Point[]) {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.stroke();
}

interface RibbonSpec {
    points: Point[];
    halfWidth: number;
    speed: number;
    phase: number;
    direction: number;
    colorType: number; // 0 = bus (gold dark / glowing red light), 1 = single trace (orange dark / yellow-orange light)
}

function buildRibbonGeometry(specs: RibbonSpec[], zDepth: number): THREE.BufferGeometry {
    const positions: number[] = [];
    const lateralAttr: number[] = [];
    const progressAttr: number[] = [];
    const speedAttr: number[] = [];
    const phaseAttr: number[] = [];
    const dirAttr: number[] = [];
    const colorTypeAttr: number[] = [];
    const indices: number[] = [];

    let vertexOffset = 0;

    for (const spec of specs) {
        const pts = spec.points;
        if (pts.length < 2) continue;

        const cumDist: number[] = [0];
        for (let i = 1; i < pts.length; i++) {
            const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            cumDist.push(cumDist[i - 1] + d);
        }
        const totalDist = cumDist[cumDist.length - 1] || 1;

        for (let i = 0; i < pts.length; i++) {
            let nx = 0;
            let ny = 0;

            if (i === 0) {
                const dx = pts[1][0] - pts[0][0];
                const dy = pts[1][1] - pts[0][1];
                const len = Math.hypot(dx, dy) || 1;
                nx = -dy / len;
                ny = dx / len;
            } else if (i === pts.length - 1) {
                const dx = pts[i][0] - pts[i - 1][0];
                const dy = pts[i][1] - pts[i - 1][1];
                const len = Math.hypot(dx, dy) || 1;
                nx = -dy / len;
                ny = dx / len;
            } else {
                const dx1 = pts[i][0] - pts[i - 1][0];
                const dy1 = pts[i][1] - pts[i - 1][1];
                const l1 = Math.hypot(dx1, dy1) || 1;
                const n1x = -dy1 / l1;
                const n1y = dx1 / l1;

                const dx2 = pts[i + 1][0] - pts[i][0];
                const dy2 = pts[i + 1][1] - pts[i][1];
                const l2 = Math.hypot(dx2, dy2) || 1;
                const n2x = -dy2 / l2;
                const n2y = dx2 / l2;

                const bx = n1x + n2x;
                const by = n1y + n2y;
                const bLen = Math.hypot(bx, by) || 1;
                const mx = bx / bLen;
                const my = by / bLen;
                const dot = Math.max(mx * n1x + my * n1y, 0.5);
                const miterScale = Math.min(1 / dot, 1.85);
                nx = mx * miterScale;
                ny = my * miterScale;
            }

            const progress = cumDist[i] / totalDist;
            const x = pts[i][0];
            const y = 900 - pts[i][1];

            positions.push(x + nx * spec.halfWidth, y - ny * spec.halfWidth, zDepth);
            positions.push(x - nx * spec.halfWidth, y + ny * spec.halfWidth, zDepth);

            lateralAttr.push(-1, 1);
            progressAttr.push(progress, progress);
            speedAttr.push(spec.speed, spec.speed);
            phaseAttr.push(spec.phase, spec.phase);
            dirAttr.push(spec.direction, spec.direction);
            colorTypeAttr.push(spec.colorType, spec.colorType);

            if (i < pts.length - 1) {
                const a = vertexOffset + i * 2;
                const b = a + 1;
                const c = a + 2;
                const d = a + 3;
                indices.push(a, c, b, b, c, d);
            }
        }

        vertexOffset += pts.length * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aLateral', new THREE.Float32BufferAttribute(lateralAttr, 1));
    geometry.setAttribute('aProgress', new THREE.Float32BufferAttribute(progressAttr, 1));
    geometry.setAttribute('aSpeed', new THREE.Float32BufferAttribute(speedAttr, 1));
    geometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(phaseAttr, 1));
    geometry.setAttribute('aDirection', new THREE.Float32BufferAttribute(dirAttr, 1));
    geometry.setAttribute('aColorType', new THREE.Float32BufferAttribute(colorTypeAttr, 1));
    geometry.setIndex(indices);
    return geometry;
}

const MACRO_BUSES: MacroBus[] = [
    {
        id: 'bus-tl',
        points: [
            [-60, 175],
            [175, 175],
            [350, 0],
            [350, -60],
        ],
        speed: 0.115,
        phase: 0.18,
    },
    {
        id: 'bus-tr',
        points: [
            [1230, -60],
            [1230, 95],
            [1035, 290],
            [880, 290],
        ],
        speed: 0.105,
        phase: 0.54,
        reverse: true,
    },
    {
        id: 'bus-bl',
        points: [
            [150, 960],
            [150, 765],
            [365, 550],
            [530, 550],
        ],
        speed: 0.1,
        phase: 0.72,
    },
    {
        id: 'bus-br',
        points: [
            [1660, 645],
            [1415, 645],
            [1200, 860],
            [1200, 960],
        ],
        speed: 0.098,
        phase: 0.36,
        reverse: true,
    },
    {
        id: 'bus-t',
        points: [
            [710, -60],
            [710, 55],
            [615, 150],
            [545, 150],
        ],
        speed: 0.128,
        phase: 0.41,
    },
    {
        id: 'bus-b',
        points: [
            [950, 960],
            [950, 835],
            [1065, 720],
            [1140, 720],
        ],
        speed: 0.122,
        phase: 0.85,
        reverse: true,
    },
];

// 4 jalur kabel mikro sejajar di dalam pita jalur besar
const LANE_OFFSETS = [-15.2, -5.1, 5.1, 15.2];

const CIRCUIT_TRACES: CircuitTrace[] = [
    // 1. Kiri Atas
    { id: 'tl-1', points: [[-20, 95], [140, 95], [255, -20]], speed: 0.11, phase: 0.15, active: true },
    { id: 'tl-2', points: [[-20, 125], [160, 125], [305, -20]], speed: 0.08, phase: 0.5, reverse: true },
    { id: 'tl-3', points: [[45, -20], [45, 55], [195, 205], [325, 205]], speed: 0.092, phase: 0.62, active: true },

    // 2. Atas
    { id: 't-1', points: [[490, -20], [490, 95], [405, 180], [405, 260]], speed: 0.075, phase: 0.28, active: true },
    { id: 't-2', points: [[525, -20], [525, 80], [455, 150]], speed: 0.1, phase: 0.7, reverse: true },
    { id: 't-3', points: [[835, -20], [835, 75], [930, 170], [1035, 170]], speed: 0.086, phase: 0.81, active: true },

    // 3. Kanan Atas
    { id: 'tr-1', points: [[1345, -20], [1345, 110], [1165, 290], [1055, 290]], speed: 0.102, phase: 0.48, active: true },
    { id: 'tr-2', points: [[1380, -20], [1380, 125], [1225, 280]], speed: 0.07, phase: 0.2, reverse: true },
    { id: 'tr-3', points: [[1620, 140], [1450, 140], [1310, 280], [1310, 385]], speed: 0.094, phase: 0.11, active: true },

    // 4. Kanan
    { id: 'r-1', points: [[1620, 415], [1480, 415], [1385, 510], [1265, 510]], speed: 0.106, phase: 0.67, active: true },
    { id: 'r-2', points: [[1620, 450], [1495, 450], [1425, 520]], speed: 0.08, phase: 0.3, reverse: true },
    { id: 'r-3', points: [[1620, 335], [1395, 335], [1275, 455], [1015, 455]], speed: 0.095, phase: 0.42, active: true },
    { id: 'r-4', points: [[1620, 365], [1410, 365], [1335, 440], [1175, 440]], speed: 0.078, phase: 0.76, reverse: true },
    { id: 'r-5', points: [[1620, 535], [1355, 535], [1265, 625], [1065, 625]], speed: 0.091, phase: 0.19, active: true },
    { id: 'r-6', points: [[1225, 565], [1095, 565], [1015, 645], [955, 645]], speed: 0.084, phase: 0.58, active: true, reverse: true },

    // 5. Kanan Bawah
    { id: 'br-1', points: [[1620, 565], [1385, 565], [1175, 775], [1065, 775]], speed: 0.082, phase: 0.22, active: true },
    { id: 'br-2', points: [[1490, 920], [1490, 785], [1370, 665], [1255, 665]], speed: 0.096, phase: 0.74, active: true, reverse: true },
    { id: 'br-3', points: [[1525, 920], [1525, 770], [1420, 665]], speed: 0.07, phase: 0.4 },

    // 6. Bawah
    { id: 'b-1', points: [[1015, 920], [1015, 805], [915, 705], [815, 705]], speed: 0.088, phase: 0.51, active: true },
    { id: 'b-2', points: [[635, 920], [635, 825], [725, 735], [725, 645]], speed: 0.076, phase: 0.14, active: true, reverse: true },
    { id: 'b-3', points: [[600, 920], [600, 810], [675, 735]], speed: 0.1, phase: 0.8 },

    // 7. Kiri Bawah
    { id: 'bl-1', points: [[245, 920], [245, 775], [415, 605], [550, 605]], speed: 0.093, phase: 0.37, active: true },
    { id: 'bl-2', points: [[-20, 735], [115, 735], [265, 585], [265, 490]], speed: 0.084, phase: 0.69, active: true, reverse: true },

    // 8. Kiri
    { id: 'l-1', points: [[-20, 355], [130, 355], [225, 450], [345, 450]], speed: 0.104, phase: 0.25, active: true },
    { id: 'l-2', points: [[-20, 390], [115, 390], [190, 465]], speed: 0.072, phase: 0.55, reverse: true },

    // 9. Tengah ke Luar (Kiri & Bawah-Kiri)
    { id: 'c-1', points: [[780, 340], [620, 340], [520, 440], [410, 440]], speed: 0.092, phase: 0.12, active: true },
    { id: 'c-2', points: [[735, 375], [635, 375], [535, 475], [390, 475], [280, 585], [-20, 585]], speed: 0.088, phase: 0.46, active: true },
    { id: 'c-3', points: [[815, 485], [675, 485], [585, 575], [585, 720], [475, 830], [475, 920]], speed: 0.096, phase: 0.78, active: true },
    { id: 'c-4', points: [[655, 285], [555, 285], [475, 365], [475, 410]], speed: 0.082, phase: 0.31, active: true },
    { id: 'c-5', points: [[445, 240], [320, 240], [235, 325], [145, 325]], speed: 0.088, phase: 0.22, active: true },
    { id: 'c-6', points: [[395, 280], [335, 280], [265, 350], [185, 350]], speed: 0.076, phase: 0.64, active: true, reverse: true },
];

const SOLDER_NODES: Array<[number, number, boolean?]> = [
    [325, 205, true],
    [405, 260, true],
    [455, 150, false],
    [1035, 170, true],
    [1055, 290, true],
    [1225, 280, false],
    [1310, 385, true],
    [1015, 455, true],
    [1175, 440, false],
    [1065, 625, true],
    [1225, 565, false],
    [955, 645, true],
    [1265, 510, true],
    [1425, 520, false],
    [1065, 775, true],
    [1255, 665, true],
    [1420, 665, false],
    [815, 705, true],
    [725, 645, true],
    [675, 735, false],
    [550, 605, true],
    [265, 490, true],
    [345, 450, true],
    [190, 465, false],
    [780, 340, true],
    [410, 440, false],
    [735, 375, true],
    [815, 485, true],
    [655, 285, true],
    [475, 410, false],
    [445, 240, true],
    [145, 325, false],
    [395, 280, true],
    [185, 350, false],
];

const VERTEX_SHADER = `
    precision highp float;

    attribute float aLateral;
    attribute float aProgress;
    attribute float aSpeed;
    attribute float aPhase;
    attribute float aDirection;
    attribute float aColorType;

    varying float vLateral;
    varying float vProgress;
    varying float vSpeed;
    varying float vPhase;
    varying float vDirection;
    varying float vColorType;

    void main() {
        vLateral = aLateral;
        vProgress = aProgress;
        vSpeed = aSpeed;
        vPhase = aPhase;
        vDirection = aDirection;
        vColorType = aColorType;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const FRAGMENT_SHADER = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
    #else
        precision mediump float;
    #endif

    uniform float uTime;
    uniform float uIsDark;

    varying float vLateral;
    varying float vProgress;
    varying float vSpeed;
    varying float vPhase;
    varying float vDirection;
    varying float vColorType;

    void main() {
        float cycle = fract(uTime * vSpeed + vPhase);
        float headPos = vDirection > 0.0
            ? mix(-0.26, 1.30, cycle)
            : mix(1.26, -0.30, cycle);

        float d = (headPos - vProgress) * vDirection;
        if (d < -0.03 || d > 0.36) discard;

        float frontEntry = smoothstep(-0.03, 0.008, d);
        float backFade = smoothstep(0.36, 0.25, d);

        // Ekor cahaya utuh menyatu + 3 gelombang pantulan Echo Keyframe di belakangnya
        float continuousWake = exp(-max(d, 0.0) * 10.5);
        float echo1 = exp(-pow((d - 0.048) * 33.0, 2.0)) * 0.78;
        float echo2 = exp(-pow((d - 0.104) * 29.0, 2.0)) * 0.50;
        float echo3 = exp(-pow((d - 0.166) * 25.0, 2.0)) * 0.28;

        float along = clamp(continuousWake + echo1 + echo2 + echo3, 0.0, 1.45) * frontEntry * backFade;
        if (along < 0.006) discard;

        float lat = abs(vLateral);

        if (uIsDark > 0.5) {
            // MODE GELAP: Additive Glow emas cerah & oranye menyala
            float ambientGlow = exp(-lat * 2.1) * 0.68;
            float wireCore = exp(-pow(lat * 4.6, 2.0)) * 1.25;
            float hotCenter = exp(-pow(lat * 9.5, 2.0)) * smoothstep(0.32, 1.15, along);

            vec3 outerColor = vColorType < 0.5
                ? vec3(1.0, 0.62, 0.04)
                : vec3(0.98, 0.28, 0.01);

            vec3 bodyColor = vColorType < 0.5
                ? vec3(1.0, 0.88, 0.16)
                : vec3(1.0, 0.44, 0.04);

            vec3 coreTipColor = vColorType < 0.5
                ? vec3(1.0, 0.99, 0.88)
                : vec3(1.0, 0.92, 0.80);

            vec3 col = clamp(outerColor * ambientGlow + bodyColor * wireCore + coreTipColor * hotCenter, 0.0, 1.0);
            float alpha = clamp((ambientGlow * 0.85 + wireCore * 0.95) * along, 0.0, 1.0);
            gl_FragColor = vec4(col, alpha);
        } else {
            // MODE TERANG: Merah Bercahaya (Jalur Gede) + Kuning-Oranye Menyala (Jalur Satuan)
            // Warna RGB selalu murni & cerah tanpa bayangan hitam di tepinya
            vec3 auraColor = vColorType < 0.5
                ? vec3(0.96, 0.14, 0.18)   // Radiant Crimson Red aura
                : vec3(1.0, 0.54, 0.02);   // Luminous Golden-Orange aura

            vec3 midColor = vColorType < 0.5
                ? vec3(1.0, 0.36, 0.32)    // Bright Glowing Red
                : vec3(1.0, 0.78, 0.08);   // Bright Golden-Yellow

            vec3 hotWhiteCore = vColorType < 0.5
                ? vec3(1.0, 0.94, 0.94)    // Inti cahaya putih-merah menyala
                : vec3(1.0, 0.98, 0.84);   // Inti cahaya putih-kuning menyala

            float midMask = smoothstep(0.55, 0.16, lat);
            float coreMask = smoothstep(0.24, 0.02, lat) * smoothstep(0.22, 1.05, along);

            vec3 lightCol = mix(auraColor, midColor, midMask);
            lightCol = mix(lightCol, hotWhiteCore, coreMask);

            float wireProfile = exp(-pow(lat * 4.2, 2.0)) * 0.98 + exp(-pow(lat * 2.4, 2.0)) * 0.24;
            float alpha = clamp(wireProfile * along, 0.0, 1.0);
            if (alpha < 0.015) discard;

            gl_FragColor = vec4(lightCol, alpha);
        }
    }
`;

function paintStaticLayers(
    backCtx: CanvasRenderingContext2D,
    frontCtx: CanvasRenderingContext2D,
    isDark: boolean
) {
    const w = 1600;
    const h = 900;

    // 1. Layer Belakang: Latar dasar + kabel satuan + solder nodes
    backCtx.clearRect(0, 0, w, h);
    backCtx.fillStyle = isDark ? '#0c0a09' : '#fafaf9';
    backCtx.fillRect(0, 0, w, h);

    backCtx.lineCap = 'round';
    backCtx.lineJoin = 'round';
    backCtx.strokeStyle = isDark ? '#2e2824' : '#e4e0dc';
    backCtx.lineWidth = 1.9;
    for (const trace of CIRCUIT_TRACES) {
        strokePolyline(backCtx, trace.points);
    }

    const accentStroke = isDark ? '#f97316' : '#ea580c';
    const normalNodeStroke = isDark ? '#463e39' : '#d6d3d1';
    const bgFill = isDark ? '#0c0a09' : '#fafaf9';

    for (const [cx, cy, isAccent] of SOLDER_NODES) {
        backCtx.beginPath();
        backCtx.arc(cx, cy, 4.8, 0, Math.PI * 2);
        backCtx.fillStyle = bgFill;
        backCtx.fill();
        backCtx.lineWidth = 1.65;
        backCtx.strokeStyle = isAccent ? accentStroke : normalNodeStroke;
        backCtx.stroke();

        if (isAccent) {
            backCtx.beginPath();
            backCtx.arc(cx, cy, 1.85, 0, Math.PI * 2);
            backCtx.fillStyle = accentStroke;
            backCtx.fill();
        }
    }

    // 2. Layer Depan: Jalur bus abu-abu tipis dominan putih (mode terang) + 4 kabel mikro
    frontCtx.clearRect(0, 0, w, h);
    frontCtx.lineCap = 'square';
    frontCtx.lineJoin = 'miter';

    frontCtx.strokeStyle = isDark ? '#3a332e' : '#e7e5e4';
    frontCtx.lineWidth = 56;
    for (const bus of MACRO_BUSES) {
        strokePolyline(frontCtx, bus.points);
    }

    frontCtx.strokeStyle = isDark ? '#26211e' : '#f5f5f4';
    frontCtx.lineWidth = 53;
    for (const bus of MACRO_BUSES) {
        strokePolyline(frontCtx, bus.points);
    }

    frontCtx.lineCap = 'round';
    frontCtx.lineJoin = 'round';
    frontCtx.strokeStyle = isDark ? 'rgba(217, 161, 46, 0.24)' : 'rgba(225, 29, 72, 0.18)';
    frontCtx.lineWidth = 1.7;

    for (const bus of MACRO_BUSES) {
        for (const offset of LANE_OFFSETS) {
            const lanePts = offsetPolyline(bus.points, offset);
            strokePolyline(frontCtx, lanePts);
        }
    }
}

function StudioCircuitBackground({ isDark }: StudioCircuitBackgroundProps) {
    const outerRef = useRef<HTMLDivElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const isDarkRef = useRef<boolean>(isDark);
    const updateThemeRef = useRef<((dark: boolean) => void) | null>(null);

    useEffect(() => {
        isDarkRef.current = isDark;
        if (updateThemeRef.current) {
            updateThemeRef.current(isDark);
        }
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const backCanvas = document.createElement('canvas');
        backCanvas.width = 1600;
        backCanvas.height = 900;
        const backCtx = backCanvas.getContext('2d');

        const frontCanvas = document.createElement('canvas');
        frontCanvas.width = 1600;
        frontCanvas.height = 900;
        const frontCtx = frontCanvas.getContext('2d');

        if (!backCtx || !frontCtx) return;

        paintStaticLayers(backCtx, frontCtx, isDarkRef.current);

        const backTexture = new THREE.CanvasTexture(backCanvas);
        backTexture.minFilter = THREE.LinearFilter;
        backTexture.magFilter = THREE.LinearFilter;
        backTexture.colorSpace = THREE.SRGBColorSpace;

        const frontTexture = new THREE.CanvasTexture(frontCanvas);
        frontTexture.minFilter = THREE.LinearFilter;
        frontTexture.magFilter = THREE.LinearFilter;
        frontTexture.colorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, 1600, 900, 0, 0.1, 10);
        camera.position.z = 5;

        const renderer = new THREE.WebGLRenderer({
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
        });
        renderer.setClearColor(isDarkRef.current ? 0x0c0a09 : 0xfafaf9, 1);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(
            container.clientWidth || window.innerWidth,
            container.clientHeight || window.innerHeight,
            false
        );
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.className = 'block h-full w-full';
        container.appendChild(renderer.domElement);

        // Quad 1 (Z = 0.0): Latar + Kabel Satuan
        const planeGeo = new THREE.PlaneGeometry(1600, 900);
        const backMat = new THREE.MeshBasicMaterial({ map: backTexture });
        const backMesh = new THREE.Mesh(planeGeo, backMat);
        backMesh.position.set(800, 450, 0.0);
        scene.add(backMesh);

        // Mesh Group 1 (Z = 0.1): Cahaya Kabel Satuan (Orange Dark / Yellow-Orange Light)
        const traceSpecs: RibbonSpec[] = CIRCUIT_TRACES.map((t) => ({
            points: t.points,
            halfWidth: 18,
            speed: t.speed,
            phase: t.phase,
            direction: t.reverse ? -1 : 1,
            colorType: 1,
        }));
        const traceGeo = buildRibbonGeometry(traceSpecs, 0.1);

        // Quad 2 (Z = 0.2): Jalur Bus + 4 Kabel Mikro Diam
        const frontMat = new THREE.MeshBasicMaterial({
            map: frontTexture,
            transparent: true,
        });
        const frontMesh = new THREE.Mesh(planeGeo, frontMat);
        frontMesh.position.set(800, 450, 0.2);
        scene.add(frontMesh);

        // Mesh Group 2 (Z = 0.3): Cahaya Serempak di Ke-4 Kabel Bus (Gold Dark / Glowing Red Light)
        const busSpecs: RibbonSpec[] = [];
        for (const bus of MACRO_BUSES) {
            for (const offset of LANE_OFFSETS) {
                busSpecs.push({
                    points: offsetPolyline(bus.points, offset),
                    halfWidth: 14,
                    speed: bus.speed,
                    phase: bus.phase,
                    direction: bus.reverse ? -1 : 1,
                    colorType: 0,
                });
            }
        }
        const busGeo = buildRibbonGeometry(busSpecs, 0.3);

        const sharedUniforms = {
            uTime: { value: 0 },
            uIsDark: { value: isDarkRef.current ? 1.0 : 0.0 },
        };

        const beamMaterial = new THREE.ShaderMaterial({
            vertexShader: VERTEX_SHADER,
            fragmentShader: FRAGMENT_SHADER,
            uniforms: sharedUniforms,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: isDarkRef.current ? THREE.AdditiveBlending : THREE.NormalBlending,
        });

        const traceBeams = new THREE.Mesh(traceGeo, beamMaterial);
        const busBeams = new THREE.Mesh(busGeo, beamMaterial);
        scene.add(traceBeams);
        scene.add(busBeams);

        updateThemeRef.current = (dark: boolean) => {
            paintStaticLayers(backCtx, frontCtx, dark);
            backTexture.needsUpdate = true;
            frontTexture.needsUpdate = true;
            renderer.setClearColor(dark ? 0x0c0a09 : 0xfafaf9, 1);
            sharedUniforms.uIsDark.value = dark ? 1.0 : 0.0;
            beamMaterial.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
            beamMaterial.needsUpdate = true;
        };

        let lastWidth = 0;
        let wasLandscape: boolean | null = null;
        let currentCanvasH = window.innerHeight;
        let lastAppliedTop = Number.NaN;

        const syncScrollPosition = () => {
            const outer = outerRef.current;
            if (!outer) return;

            if (!wasLandscape) {
                if (lastAppliedTop !== 0) {
                    lastAppliedTop = 0;
                    outer.style.top = '0px';
                }
                return;
            }

            const visibleH =
                window.innerHeight || document.documentElement.clientHeight;
            const maxScroll = Math.max(0, currentCanvasH - visibleH);
            const clampedTop = Math.max(0, window.scrollY - maxScroll);

            if (clampedTop !== lastAppliedTop) {
                lastAppliedTop = clampedTop;
                outer.style.top = `${clampedTop}px`;
            }
        };

        const handleResize = (force = false) => {
            const outer = outerRef.current;
            const width = outer?.clientWidth || window.innerWidth;
            const outerH = outer?.clientHeight || 0;
            const viewportH = Math.max(
                outerH,
                window.innerHeight,
                document.documentElement.clientHeight
            );
            if (!width || !viewportH) return;

            const isLandscape = width > viewportH;
            const designAspect = 1600 / 900;

            if (isLandscape) {
                if (!force && width === lastWidth && wasLandscape === true) {
                    syncScrollPosition();
                    return;
                }
                lastWidth = width;
                wasLandscape = true;

                const proportionalHeight = Math.round(width / designAspect);
                currentCanvasH = Math.max(viewportH, proportionalHeight);

                if (outer) {
                    outer.style.position = 'absolute';
                    outer.style.top = '0px';
                    outer.style.left = '0px';
                    outer.style.right = '0px';
                    outer.style.bottom = 'auto';
                    outer.style.height = `${currentCanvasH}px`;
                }

                const viewH = 1600 * (currentCanvasH / width);
                renderer.setSize(width, currentCanvasH, false);
                camera.left = 0;
                camera.right = 1600;
                camera.top = 450 + viewH / 2;
                camera.bottom = 450 - viewH / 2;
                camera.updateProjectionMatrix();

                document.documentElement.style.setProperty(
                    '--studio-circuit-height',
                    `${currentCanvasH}px`
                );
                document.documentElement.dataset.studioCircuitHeight =
                    String(currentCanvasH);
                window.dispatchEvent(new Event('camhub:circuit-resize'));
                lastAppliedTop = Number.NaN;
                syncScrollPosition();
                return;
            }

            // Mode Potret: penuh 1 layar mengikuti tinggi aktual fixed inset-0 (100lvh)
            if (
                !force &&
                width === lastWidth &&
                wasLandscape === false &&
                viewportH <= currentCanvasH
            ) {
                return;
            }
            lastWidth = width;
            wasLandscape = false;
            currentCanvasH = viewportH;

            if (outer) {
                outer.style.position = 'fixed';
                outer.style.top = '0px';
                outer.style.left = '0px';
                outer.style.right = '0px';
                outer.style.bottom = '0px';
                outer.style.height = '';
            }

            const viewW = 900 * (width / currentCanvasH);
            renderer.setSize(width, currentCanvasH, false);
            camera.left = 800 - viewW / 2;
            camera.right = 800 + viewW / 2;
            camera.top = 900;
            camera.bottom = 0;
            camera.updateProjectionMatrix();

            document.documentElement.style.setProperty(
                '--studio-circuit-height',
                `${currentCanvasH}px`
            );
            document.documentElement.dataset.studioCircuitHeight =
                String(currentCanvasH);
            window.dispatchEvent(new Event('camhub:circuit-resize'));
            lastAppliedTop = Number.NaN;
            syncScrollPosition();
        };

        const onWindowResize = () => handleResize(false);
        const onOrientationChange = () => {
            window.setTimeout(() => handleResize(true), 60);
        };

        const outerEl = outerRef.current;
        const outerObserver =
            typeof ResizeObserver !== 'undefined' && outerEl
                ? new ResizeObserver(() => handleResize(false))
                : null;
        if (outerObserver && outerEl) {
            outerObserver.observe(outerEl);
        }

        handleResize(true);
        window.addEventListener('resize', onWindowResize);
        window.addEventListener('orientationchange', onOrientationChange);
        window.addEventListener('scroll', syncScrollPosition, { passive: true });

        let rafId = 0;
        let startTime = performance.now();
        let pausedAt: number | null = null;

        const animate = (now: number) => {
            rafId = requestAnimationFrame(animate);
            syncScrollPosition();
            if (document.hidden) return;

            if (document.body.dataset.studioModalOpen === 'true') {
                if (pausedAt === null) pausedAt = now;
                return;
            }

            if (pausedAt !== null) {
                startTime += now - pausedAt;
                pausedAt = null;
            }

            sharedUniforms.uTime.value = ((now - startTime) * 0.00112) % 10000;
            renderer.render(scene, camera);
        };

        rafId = requestAnimationFrame(animate);

        return () => {
            cancelAnimationFrame(rafId);
            outerObserver?.disconnect();
            window.removeEventListener('resize', onWindowResize);
            window.removeEventListener('orientationchange', onOrientationChange);
            window.removeEventListener('scroll', syncScrollPosition);
            document.documentElement.style.removeProperty('--studio-circuit-height');
            delete document.documentElement.dataset.studioCircuitHeight;
            updateThemeRef.current = null;

            planeGeo.dispose();
            traceGeo.dispose();
            busGeo.dispose();
            backMat.dispose();
            frontMat.dispose();
            beamMaterial.dispose();
            backTexture.dispose();
            frontTexture.dispose();
            renderer.dispose();

            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
    }, []);

    return (
        <div
            ref={outerRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
            style={{ backgroundColor: isDark ? '#080707' : '#fafaf9' }}
        >
            <div ref={containerRef} className="h-full w-full" />

            {/* Vignette halus agar teks dan angka di kartu tetap tajam */}
            <div
                className="absolute inset-0 transition-opacity duration-300"
                style={{
                    background: isDark
                        ? 'radial-gradient(circle at 50% 48%, rgba(8, 7, 7, 0.24) 0%, rgba(8, 7, 7, 0.04) 68%, rgba(8, 7, 7, 0) 100%)'
                        : 'radial-gradient(circle at 50% 48%, rgba(250, 250, 249, 0.45) 0%, rgba(250, 250, 249, 0.08) 68%, rgba(250, 250, 249, 0) 100%)',
                }}
            />
        </div>
    );
}

export default memo(StudioCircuitBackground);
