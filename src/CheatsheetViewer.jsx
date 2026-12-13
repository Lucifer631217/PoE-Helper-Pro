import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Map,
    X,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    Plus,
    Trash2,
    MapPin,
    EyeOff,
    Eye,
    ClipboardPaste,
    ImagePlus,
    Pencil,
    Eraser,
    Undo2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function normalizeImages(raw) {
    const arr = Array.isArray(raw) ? raw : (raw ? [raw] : []);
    return arr
        .map((item, idx) => {
            if (typeof item === 'string') {
                return item ? { id: `${item}_${idx}`, src: item, name: `圖片 ${idx + 1}` } : null;
            }
            if (item && typeof item === 'object' && item.src) {
                return {
                    id: item.id || `${item.src}_${idx}`,
                    src: item.src,
                    name: item.name || `圖片 ${idx + 1}`
                };
            }
            return null;
        })
        .filter(Boolean);
}

const DEFAULT_VIEW = { scale: 1, x: 0, y: 0 };
const clamp = (val, min, max) => Math.min(max, Math.max(min, val));

const DRAW_COLORS = [
    { id: 'red', label: '紅色', value: '#ef4444' },
    { id: 'gold', label: '金色', value: '#facc15' },
    { id: 'cyan', label: '青色', value: '#22d3ee' },
    { id: 'green', label: '綠色', value: '#4ade80' },
    { id: 'white', label: '白色', value: '#f8fafc' }
];

const BRUSH_SIZES = [
    { id: 'sm', label: '細', width: 3 },
    { id: 'md', label: '中', width: 6 },
    { id: 'lg', label: '粗', width: 12 }
];

const roundCoord = (n) => Math.round(n * 10000) / 10000;

function distToSegmentSq(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const lenSq = abx * abx + aby * aby;
    if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
    const cx = ax + t * abx;
    const cy = ay + t * aby;
    return (px - cx) ** 2 + (py - cy) ** 2;
}

function strokeHitsPoint(stroke, px, py, radius, aspect) {
    const rSq = radius * radius;
    const pts = stroke.points;
    if (!pts || pts.length === 0) return false;
    if (pts.length === 1) {
        const dx = (pts[0].x - px) * aspect;
        const dy = pts[0].y - py;
        return dx * dx + dy * dy <= rSq;
    }
    for (let i = 1; i < pts.length; i++) {
        if (distToSegmentSq(px * aspect, py, pts[i - 1].x * aspect, pts[i - 1].y, pts[i].x * aspect, pts[i].y) <= rSq) {
            return true;
        }
    }
    return false;
}

function buildSmoothSvgPath(points, vbW, vbH) {
    if (!points || points.length === 0) return '';
    if (points.length === 1) {
        const x = points[0].x * vbW;
        const y = points[0].y * vbH;
        return `M ${x.toFixed(2)} ${y.toFixed(2)} L ${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    let d = `M ${(points[0].x * vbW).toFixed(2)} ${(points[0].y * vbH).toFixed(2)}`;
    for (let i = 1; i < points.length - 1; i++) {
        const xc = ((points[i].x + points[i + 1].x) / 2) * vbW;
        const yc = ((points[i].y + points[i + 1].y) / 2) * vbH;
        d += ` Q ${(points[i].x * vbW).toFixed(2)} ${(points[i].y * vbH).toFixed(2)}, ${xc.toFixed(2)} ${yc.toFixed(2)}`;
    }
    const last = points[points.length - 1];
    d += ` L ${(last.x * vbW).toFixed(2)} ${(last.y * vbH).toFixed(2)}`;
    return d;
}

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
});

const safeJsonParse = (raw, fallback) => {
    try {
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
};

export const CheatsheetViewer = ({ viewerId: propViewerId, images, onImagesChange, onClose, hotkeyLabel }) => {
    const viewerId = propViewerId || (window.location.hash ? new URLSearchParams(window.location.hash.split('?')[1]).get('id') : null) || 'local';
    const isElectron = !!(window.electronAPI && window.electronAPI.isElectron);

    const items = useMemo(() => normalizeImages(images), [images]);

    const [currentIdx, setCurrentIdx] = useState(() => {
        const saved = parseInt(localStorage.getItem(`poe_viewer_idx_${viewerId}`) || '0', 10);
        return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    });
    const [mapReveal, setMapReveal] = useState(() => localStorage.getItem(`poe_viewer_map_reveal_${viewerId}`) === '1');
    const [autoHide, setAutoHide] = useState(() => localStorage.getItem(`poe_viewer_autohide_${viewerId}`) === '1');
    const [isTopHovered, setIsTopHovered] = useState(false);

    // 獨立視窗透明度 (0.3 ~ 1.0)
    const [viewerOpacity, setViewerOpacity] = useState(() => {
        const saved = parseFloat(localStorage.getItem(`poe_viewer_opacity_${viewerId}`) || '1');
        return Number.isFinite(saved) ? clamp(saved, 0.3, 1) : 1;
    });

    // 每張圖獨立的縮放與位移: { [src]: { scale, x, y } }
    const [viewsBySrc, setViewsBySrc] = useState(() => safeJsonParse(localStorage.getItem(`poe_viewer_views_${viewerId}`), {}));
    // 每張圖獨立的進度釘選點: { [src]: { xPct, yPct } }
    const [pinsBySrc, setPinsBySrc] = useState(() => safeJsonParse(localStorage.getItem(`poe_viewer_pins_${viewerId}`), {}));
    // 每張圖獨立的塗鴉筆畫: { [src]: Array<{ id, color, width, points: Array<{ x, y }> }> }
    const [strokesBySrc, setStrokesBySrc] = useState(() => safeJsonParse(localStorage.getItem(`poe_viewer_strokes_${viewerId}`), {}));

    const [pinMode, setPinMode] = useState(false);
    const [drawMode, setDrawMode] = useState(false);
    const [drawTool, setDrawTool] = useState('pen'); // 'pen' | 'eraser'
    const [drawColor, setDrawColor] = useState(DRAW_COLORS[0].value);
    const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1].width);
    const [activeStroke, setActiveStroke] = useState(null);
    const [imgAspect, setImgAspect] = useState(1);

    const [isDraggingOver, setIsDraggingOver] = useState(false);
    const [renamingIdx, setRenamingIdx] = useState(null);
    const [renameDraft, setRenameDraft] = useState('');
    const [statusMsg, setStatusMsg] = useState('');

    const stageRef = useRef(null);
    const imgRef = useRef(null);
    const fileInputRef = useRef(null);
    const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: 0 });
    const drawRef = useRef({ active: false, erasedAny: false });
    const activeStrokeRef = useRef(null);
    const undoHistoryRef = useRef({}); // { [src]: Array<Stroke[]> }
    const toastTimerRef = useRef(null);

    const safeIdx = items.length > 0 ? Math.min(currentIdx, items.length - 1) : 0;
    const currentItem = items[safeIdx] || null;
    const currentSrc = currentItem?.src || '';
    const view = (currentSrc && viewsBySrc[currentSrc]) || DEFAULT_VIEW;
    const currentPin = (currentSrc && pinsBySrc[currentSrc]) || null;
    const currentStrokes = (currentSrc && strokesBySrc[currentSrc]) || [];

    const showStatus = useCallback((msg) => {
        setStatusMsg(msg);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setStatusMsg(''), 2000);
    }, []);

    // Electron 初始載入獨立透明度
    useEffect(() => {
        if (!isElectron || !window.electronAPI.getViewerOpacity) return;
        window.electronAPI.getViewerOpacity(viewerId).then((op) => {
            if (typeof op === 'number') setViewerOpacity(clamp(op, 0.3, 1));
        });
    }, [isElectron, viewerId]);

    // 儲存每張圖的視角與釘選點
    useEffect(() => {
        localStorage.setItem(`poe_viewer_views_${viewerId}`, JSON.stringify(viewsBySrc));
    }, [viewerId, viewsBySrc]);

    useEffect(() => {
        localStorage.setItem(`poe_viewer_pins_${viewerId}`, JSON.stringify(pinsBySrc));
    }, [viewerId, pinsBySrc]);

    useEffect(() => {
        try {
            localStorage.setItem(`poe_viewer_strokes_${viewerId}`, JSON.stringify(strokesBySrc));
        } catch {
            // 忽略儲存空間上限錯誤
        }
    }, [viewerId, strokesBySrc]);

    // 切換圖片時更新圖片比例
    useEffect(() => {
        if (imgRef.current && imgRef.current.complete && imgRef.current.naturalHeight > 0) {
            setImgAspect(imgRef.current.naturalWidth / imgRef.current.naturalHeight);
        } else {
            setImgAspect(1);
        }
        setActiveStroke(null);
        activeStrokeRef.current = null;
        drawRef.current.active = false;
    }, [currentSrc]);

    const saveIdx = useCallback((newIdx) => {
        setCurrentIdx(newIdx);
        localStorage.setItem(`poe_viewer_idx_${viewerId}`, String(newIdx));
    }, [viewerId]);

    const updateCurrentView = useCallback((updater) => {
        if (!currentSrc) return;
        setViewsBySrc((prev) => {
            const cur = prev[currentSrc] || DEFAULT_VIEW;
            const next = typeof updater === 'function' ? updater(cur) : updater;
            return { ...prev, [currentSrc]: next };
        });
    }, [currentSrc]);

    const resetView = useCallback(() => {
        updateCurrentView(DEFAULT_VIEW);
    }, [updateCurrentView]);

    const prevImg = useCallback(() => {
        if (items.length <= 1) return;
        saveIdx((safeIdx - 1 + items.length) % items.length);
    }, [safeIdx, items.length, saveIdx]);

    const nextImg = useCallback(() => {
        if (items.length <= 1) return;
        saveIdx((safeIdx + 1) % items.length);
    }, [safeIdx, items.length, saveIdx]);

    // 以指定視窗座標 (clientX, clientY) 為中心縮放
    const zoomAtPoint = useCallback((factor, clientX, clientY) => {
        if (!stageRef.current || !currentSrc) return;
        const rect = stageRef.current.getBoundingClientRect();
        const cx = clientX ?? rect.left + rect.width / 2;
        const cy = clientY ?? rect.top + rect.height / 2;
        const mx = cx - (rect.left + rect.width / 2);
        const my = cy - (rect.top + rect.height / 2);

        updateCurrentView((cur) => {
            const nextScale = clamp(Number((cur.scale * factor).toFixed(3)), 0.2, 8);
            const ratio = nextScale / cur.scale;
            return {
                scale: nextScale,
                x: mx - (mx - cur.x) * ratio,
                y: my - (my - cur.y) * ratio
            };
        });
    }, [currentSrc, updateCurrentView]);

    const zoomIn = useCallback(() => zoomAtPoint(1.25), [zoomAtPoint]);
    const zoomOut = useCallback(() => zoomAtPoint(1 / 1.25), [zoomAtPoint]);

    const toggleMapReveal = useCallback(() => {
        setMapReveal((enabled) => {
            const next = !enabled;
            localStorage.setItem(`poe_viewer_map_reveal_${viewerId}`, next ? '1' : '0');
            return next;
        });
    }, [viewerId]);

    const toggleAutoHide = useCallback(() => {
        setAutoHide((enabled) => {
            const next = !enabled;
            localStorage.setItem(`poe_viewer_autohide_${viewerId}`, next ? '1' : '0');
            return next;
        });
    }, [viewerId]);

    const handleOpacityChange = (val) => {
        const next = clamp(val, 0.3, 1);
        setViewerOpacity(next);
        localStorage.setItem(`poe_viewer_opacity_${viewerId}`, String(next));
        if (isElectron && window.electronAPI.setViewerOpacity) {
            window.electronAPI.setViewerOpacity(viewerId, next);
        }
    };

    // 新增圖片（支援 File 陣列或已存路徑字串）
    const appendImageFiles = useCallback(async (files, fallbackPrefix = '截圖') => {
        if (!onImagesChange || !files || files.length === 0) return;
        const newItems = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (!file.type?.startsWith('image/')) continue;
            const dataUrl = await readFileAsDataUrl(file);
            let finalSrc = dataUrl;
            if (isElectron && window.electronAPI.saveImageDataUrl) {
                const saved = await window.electronAPI.saveImageDataUrl(dataUrl);
                if (saved) finalSrc = saved;
            }
            const baseName = file.name ? file.name.replace(/\.[^.]+$/, '') : `${fallbackPrefix} ${items.length + newItems.length + 1}`;
            newItems.push({
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                src: finalSrc,
                name: baseName || `${fallbackPrefix} ${items.length + newItems.length + 1}`
            });
        }
        if (newItems.length > 0) {
            const nextList = [...items, ...newItems];
            onImagesChange(nextList);
            saveIdx(nextList.length - 1);
            showStatus(`已新增 ${newItems.length} 張圖片`);
        }
    }, [onImagesChange, isElectron, items, saveIdx, showStatus]);

    const handleAddClick = async () => {
        if (!onImagesChange) return;
        if (isElectron) {
            const paths = await window.electronAPI.selectImages();
            if (paths && paths.length > 0) {
                const newItems = paths.map((p, i) => ({
                    id: `${Date.now()}_${i}`,
                    src: p,
                    name: `天賦圖 ${items.length + i + 1}`
                }));
                const nextList = [...items, ...newItems];
                onImagesChange(nextList);
                saveIdx(nextList.length - 1);
                showStatus(`已新增 ${newItems.length} 張圖片`);
            }
        } else {
            fileInputRef.current?.click();
        }
    };

    const handleDeleteTab = (idx, e) => {
        e?.stopPropagation();
        if (!onImagesChange) return;
        const removed = items[idx];
        const nextList = items.filter((_, i) => i !== idx);
        onImagesChange(nextList);
        if (removed?.src) {
            setViewsBySrc((prev) => { const n = { ...prev }; delete n[removed.src]; return n; });
            setPinsBySrc((prev) => { const n = { ...prev }; delete n[removed.src]; return n; });
            setStrokesBySrc((prev) => { const n = { ...prev }; delete n[removed.src]; return n; });
            delete undoHistoryRef.current[removed.src];
        }
        if (safeIdx >= nextList.length) saveIdx(Math.max(0, nextList.length - 1));
        showStatus('已刪除圖片');
    };

    const handleMoveTab = (idx, delta, e) => {
        e?.stopPropagation();
        if (!onImagesChange) return;
        const target = idx + delta;
        if (target < 0 || target >= items.length) return;
        const nextList = [...items];
        const [moved] = nextList.splice(idx, 1);
        nextList.splice(target, 0, moved);
        onImagesChange(nextList);
        if (safeIdx === idx) saveIdx(target);
        else if (safeIdx === target) saveIdx(idx);
    };

    const commitRename = () => {
        if (renamingIdx === null || !onImagesChange) {
            setRenamingIdx(null);
            return;
        }
        const trimmed = renameDraft.trim();
        if (trimmed) {
            const nextList = items.map((item, i) => (i === renamingIdx ? { ...item, name: trimmed } : item));
            onImagesChange(nextList);
        }
        setRenamingIdx(null);
    };

    // Ctrl+V 貼上剪貼簿圖片
    useEffect(() => {
        const onPaste = async (e) => {
            if (!onImagesChange) return;
            const clipItems = Array.from(e.clipboardData?.items || []);
            const imgFiles = clipItems
                .filter((it) => it.type.startsWith('image/'))
                .map((it) => it.getAsFile())
                .filter(Boolean);
            if (imgFiles.length > 0) {
                e.preventDefault();
                await appendImageFiles(imgFiles, '貼上截圖');
            }
        };
        window.addEventListener('paste', onPaste);
        return () => window.removeEventListener('paste', onPaste);
    }, [onImagesChange, appendImageFiles]);

    const toggleDrawMode = useCallback(() => {
        setDrawMode((prev) => {
            const next = !prev;
            if (next) setPinMode(false);
            return next;
        });
    }, []);

    const pushUndoSnapshot = useCallback((src, snapshot) => {
        if (!src) return;
        const list = undoHistoryRef.current[src] || [];
        list.push(snapshot);
        if (list.length > 30) list.shift();
        undoHistoryRef.current[src] = list;
    }, []);

    const undoStroke = useCallback(() => {
        if (!currentSrc) return;
        const history = undoHistoryRef.current[currentSrc];
        if (history && history.length > 0) {
            const previous = history.pop();
            setStrokesBySrc((prev) => ({ ...prev, [currentSrc]: previous }));
            showStatus('已復原塗鴉');
            return;
        }
        setStrokesBySrc((prev) => {
            const cur = prev[currentSrc] || [];
            if (cur.length === 0) return prev;
            return { ...prev, [currentSrc]: cur.slice(0, -1) };
        });
        showStatus('已復原塗鴉');
    }, [currentSrc, showStatus]);

    const clearCurrentStrokes = useCallback((e) => {
        e?.preventDefault();
        e?.stopPropagation();
        if (!currentSrc) return;
        setStrokesBySrc((prev) => {
            const cur = prev[currentSrc] || [];
            if (cur.length === 0) return prev;
            pushUndoSnapshot(currentSrc, cur);
            const next = { ...prev };
            delete next[currentSrc];
            return next;
        });
        showStatus('已清除本張圖的塗鴉');
    }, [currentSrc, pushUndoSnapshot, showStatus]);

    // 鍵盤快捷操作
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
                if (e.key === 'Escape') setRenamingIdx(null);
                return;
            }
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
                if (items.length > 0) {
                    e.preventDefault();
                    undoStroke();
                }
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                if (drawMode) setDrawMode(false);
                else if (pinMode) setPinMode(false);
                else onClose?.();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                prevImg();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                nextImg();
            } else if (e.key === '+' || e.key === '=') {
                e.preventDefault();
                zoomIn();
            } else if (e.key === '-') {
                e.preventDefault();
                zoomOut();
            } else if (e.key === '0') {
                e.preventDefault();
                resetView();
            } else if (e.key === 'm' || e.key === 'M') {
                e.preventDefault();
                toggleMapReveal();
            } else if (e.key === 'p' || e.key === 'P') {
                e.preventDefault();
                setPinMode((v) => {
                    const next = !v;
                    if (next) setDrawMode(false);
                    return next;
                });
            } else if (e.key === 'd' || e.key === 'D') {
                e.preventDefault();
                toggleDrawMode();
            } else if (e.key === 'e' || e.key === 'E') {
                e.preventDefault();
                setPinMode(false);
                setDrawMode(true);
                setDrawTool((t) => (drawMode && t === 'eraser' ? 'pen' : 'eraser'));
            } else if (e.key === 'h' || e.key === 'H') {
                e.preventDefault();
                toggleAutoHide();
            } else if (/^[1-9]$/.test(e.key)) {
                const idx = parseInt(e.key, 10) - 1;
                if (idx < items.length) {
                    e.preventDefault();
                    saveIdx(idx);
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [drawMode, pinMode, onClose, prevImg, nextImg, zoomIn, zoomOut, resetView, toggleMapReveal, toggleAutoHide, toggleDrawMode, undoStroke, items.length, saveIdx]);

    // 滾輪縮放（游標中心）或 Ctrl+滾輪換圖
    const handleWheel = (e) => {
        if (items.length === 0) return;
        e.preventDefault();
        if (e.ctrlKey) {
            if (e.deltaY > 0) nextImg();
            else prevImg();
        } else {
            const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
            zoomAtPoint(factor, e.clientX, e.clientY);
        }
    };

    // 指標拖曳與釘選放置
    const placePinAtEvent = (e) => {
        if (!imgRef.current || !currentSrc) return;
        const rect = imgRef.current.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const xPct = clamp((e.clientX - rect.left) / rect.width, 0, 1);
        const yPct = clamp((e.clientY - rect.top) / rect.height, 0, 1);
        setPinsBySrc((prev) => ({ ...prev, [currentSrc]: { xPct, yPct } }));
        setPinMode(false);
        showStatus('已標記天賦進度點（右鍵可移除）');
    };

    const getNormalizedImgPoint = (e) => {
        if (!imgRef.current) return null;
        const rect = imgRef.current.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return null;
        return {
            x: roundCoord(clamp((e.clientX - rect.left) / rect.width, 0, 1)),
            y: roundCoord(clamp((e.clientY - rect.top) / rect.height, 0, 1))
        };
    };

    const eraseAtPoint = useCallback((pt) => {
        if (!currentSrc || !pt) return;
        const radius = clamp(0.022 / view.scale, 0.008, 0.045);
        setStrokesBySrc((prev) => {
            const cur = prev[currentSrc] || [];
            if (cur.length === 0) return prev;
            const remaining = cur.filter((s) => !strokeHitsPoint(s, pt.x, pt.y, radius, imgAspect));
            if (remaining.length === cur.length) return prev;
            if (!drawRef.current.erasedAny) {
                pushUndoSnapshot(currentSrc, cur);
                drawRef.current.erasedAny = true;
            }
            if (remaining.length === 0) {
                const next = { ...prev };
                delete next[currentSrc];
                return next;
            }
            return { ...prev, [currentSrc]: remaining };
        });
    }, [currentSrc, view.scale, imgAspect, pushUndoSnapshot]);

    const handlePointerDown = (e) => {
        if (items.length === 0) return;
        // 中鍵拖曳移動視角（塗鴉模式時也方便平移）
        if (e.button === 1) {
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            dragRef.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                originX: view.x,
                originY: view.y,
                moved: 0
            };
            return;
        }
        if (e.button !== 0) return;
        if (drawMode && !e.shiftKey) {
            const pt = getNormalizedImgPoint(e);
            if (!pt) return;
            e.preventDefault();
            e.currentTarget.setPointerCapture?.(e.pointerId);
            drawRef.current = { active: true, erasedAny: false };
            if (drawTool === 'eraser') {
                eraseAtPoint(pt);
            } else {
                const stroke = {
                    id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    color: drawColor,
                    width: brushSize,
                    points: [pt]
                };
                activeStrokeRef.current = stroke;
                setActiveStroke(stroke);
            }
            return;
        }
        if (e.shiftKey || pinMode) {
            e.preventDefault();
            placePinAtEvent(e);
            return;
        }
        e.currentTarget.setPointerCapture?.(e.pointerId);
        dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            originX: view.x,
            originY: view.y,
            moved: 0
        };
    };

    const handlePointerMove = (e) => {
        if (drawRef.current.active) {
            const pt = getNormalizedImgPoint(e);
            if (!pt) return;
            if (drawTool === 'eraser') {
                eraseAtPoint(pt);
            } else {
                const prev = activeStrokeRef.current;
                if (!prev) return;
                const last = prev.points[prev.points.length - 1];
                const dx = (pt.x - last.x) * imgAspect;
                const dy = pt.y - last.y;
                if (dx * dx + dy * dy < 0.000004) return;
                const next = { ...prev, points: [...prev.points, pt] };
                activeStrokeRef.current = next;
                setActiveStroke(next);
            }
            return;
        }
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        dragRef.current.moved = Math.hypot(dx, dy);
        updateCurrentView((cur) => ({
            ...cur,
            x: dragRef.current.originX + dx,
            y: dragRef.current.originY + dy
        }));
    };

    const handlePointerUp = () => {
        if (drawRef.current.active) {
            drawRef.current.active = false;
            drawRef.current.erasedAny = false;
            const finalized = activeStrokeRef.current;
            if (finalized && currentSrc) {
                activeStrokeRef.current = null;
                setActiveStroke(null);
                setStrokesBySrc((prev) => {
                    const cur = prev[currentSrc] || [];
                    pushUndoSnapshot(currentSrc, cur);
                    return { ...prev, [currentSrc]: [...cur, finalized] };
                });
            }
            return;
        }
        dragRef.current.active = false;
    };

    const handleDoubleClick = (e) => {
        if (items.length === 0 || pinMode || drawMode || e.shiftKey) return;
        if (Math.abs(view.scale - 1) < 0.08) {
            zoomAtPoint(2.5 / view.scale, e.clientX, e.clientY);
        } else {
            resetView();
        }
    };

    const clearCurrentPin = (e) => {
        e?.preventDefault();
        e?.stopPropagation();
        if (!currentSrc) return;
        setPinsBySrc((prev) => {
            const next = { ...prev };
            delete next[currentSrc];
            return next;
        });
        showStatus('已清除進度釘選');
    };

    const handleDragOver = (e) => {
        if (!onImagesChange) return;
        e.preventDefault();
        setIsDraggingOver(true);
    };

    const handleDragLeave = (e) => {
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setIsDraggingOver(false);
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        const files = Array.from(e.dataTransfer?.files || []);
        if (files.length > 0) await appendImageFiles(files, '天賦圖');
    };

    const hideChrome = autoHide && !isTopHovered && renamingIdx === null && items.length > 0;

    return (
        <motion.div
            initial={{ opacity: isElectron ? 1 : viewerOpacity }}
            animate={{ opacity: isElectron ? 1 : viewerOpacity }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="poe-viewer fixed inset-0 z-[100] flex flex-col overflow-hidden select-none"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
        >
            {/* 自動隱藏時的頂部感應條 */}
            {autoHide && (
                <div
                    className="fixed top-0 left-0 right-0 h-3.5 z-40"
                    onMouseEnter={() => setIsTopHovered(true)}
                />
            )}

            {/* 頂部工具列 + 分頁列 */}
            <div
                onMouseEnter={() => setIsTopHovered(true)}
                onMouseLeave={() => setIsTopHovered(false)}
                className={`z-30 shrink-0 transition-all duration-200 ${hideChrome ? '-translate-y-full opacity-0 pointer-events-none absolute top-0 left-0 right-0' : 'translate-y-0 opacity-100 relative'}`}
            >
                {/* 主工具列 */}
                <div className="poe-viewer-toolbar h-9 flex items-center justify-between px-2.5 gap-2 border-b" style={{ WebkitAppRegion: 'drag' }}>
                    <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar" style={{ WebkitAppRegion: 'no-drag' }}>
                        <div className="poe-viewer-chip flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold shrink-0">
                            <kbd>{hotkeyLabel || 'F9'}</kbd>
                        </div>

                        {items.length > 0 && (
                            <>
                                <div className="flex items-center gap-1 shrink-0">
                                    <button onClick={zoomOut} className="poe-viewer-btn p-1" title="縮小 (-)">
                                        <ZoomOut size={12} />
                                    </button>
                                    <button onClick={resetView} className="poe-viewer-btn text-[10px] font-mono px-1.5 py-0.5 min-w-[40px] text-center tabular-nums" title="重置視角 (0)">
                                        {Math.round(view.scale * 100)}%
                                    </button>
                                    <button onClick={zoomIn} className="poe-viewer-btn p-1" title="放大 (+)">
                                        <ZoomIn size={12} />
                                    </button>
                                    {(Math.abs(view.scale - 1) > 0.02 || view.x !== 0 || view.y !== 0) && (
                                        <button onClick={resetView} className="poe-viewer-btn p-1" title="歸零位置 (0)">
                                            <RotateCcw size={11} />
                                        </button>
                                    )}
                                </div>

                                <button
                                    onClick={() => {
                                        setPinMode((v) => {
                                            const next = !v;
                                            if (next) setDrawMode(false);
                                            return next;
                                        });
                                    }}
                                    className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 shrink-0 ${pinMode ? 'poe-viewer-btn-active' : ''}`}
                                    title="點擊天賦樹標記目前點到的位置（亦可 Shift+左鍵直接標記，快捷鍵 P）"
                                    aria-pressed={pinMode}
                                >
                                    <MapPin size={11} />
                                    <span>{pinMode ? '請點圖標記' : '進度釘選'}</span>
                                </button>

                                {currentPin && (
                                    <button
                                        onClick={clearCurrentPin}
                                        className="poe-viewer-btn text-[10px] px-1.5 py-0.5 shrink-0"
                                        title="清除本張圖的進度釘選"
                                    >
                                        清釘選
                                    </button>
                                )}

                                <button
                                    onClick={toggleDrawMode}
                                    className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 shrink-0 ${drawMode ? 'poe-viewer-btn-active' : ''}`}
                                    title="在圖片上自由塗鴉標記（快捷鍵 D）"
                                    aria-pressed={drawMode}
                                >
                                    <Pencil size={11} />
                                    <span>{drawMode ? '塗鴉中' : '塗鴉'}</span>
                                </button>

                                {currentStrokes.length > 0 && !drawMode && (
                                    <button
                                        onClick={clearCurrentStrokes}
                                        className="poe-viewer-btn text-[10px] px-1.5 py-0.5 shrink-0"
                                        title="清除本張圖的塗鴉"
                                    >
                                        清塗鴉
                                    </button>
                                )}

                                <button
                                    onClick={toggleMapReveal}
                                    className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 shrink-0 ${mapReveal ? 'poe-viewer-btn-active' : ''}`}
                                    title="強化暗部與路線對比 (M)"
                                    aria-pressed={mapReveal}
                                >
                                    <Map size={11} />
                                    <span>地圖全開</span>
                                </button>

                                <button
                                    onClick={toggleAutoHide}
                                    className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 shrink-0 ${autoHide ? 'poe-viewer-btn-active' : ''}`}
                                    title="滑鼠移開時自動隱藏工具列（純淨視圖，快捷鍵 H）"
                                    aria-pressed={autoHide}
                                >
                                    {autoHide ? <EyeOff size={11} /> : <Eye size={11} />}
                                    <span>純淨</span>
                                </button>
                            </>
                        )}

                        {/* 獨立透明度 */}
                        <div className="flex items-center gap-1.5 pl-1 shrink-0" title={`視窗透明度 ${Math.round(viewerOpacity * 100)}%`}>
                            <span className="poe-viewer-hint text-[9px] font-mono tabular-nums">{Math.round(viewerOpacity * 100)}%</span>
                            <input
                                type="range"
                                min="0.3"
                                max="1"
                                step="0.05"
                                value={viewerOpacity}
                                onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                                className="poe-viewer-opacity w-14 cursor-pointer appearance-none"
                            />
                        </div>
                    </div>

                    <button onClick={onClose} style={{ WebkitAppRegion: 'no-drag' }} className="poe-viewer-close p-1.5 rounded-[4px] transition-colors shrink-0" title="關閉 (Esc)">
                        <X size={14} />
                    </button>
                </div>

                {/* 分頁標籤列 */}
                {(items.length > 0 || onImagesChange) && (
                    <div className="poe-viewer-tabs flex items-center gap-1 px-2 py-1 border-b overflow-x-auto no-scrollbar">
                        {items.map((item, idx) => {
                            const isActive = idx === safeIdx;
                            const isRenaming = idx === renamingIdx;
                            return (
                                <div
                                    key={item.id}
                                    onClick={() => { if (!isRenaming) saveIdx(idx); }}
                                    onDoubleClick={() => { setRenamingIdx(idx); setRenameDraft(item.name); }}
                                    className={`poe-viewer-tab flex items-center gap-1 px-2 py-0.5 text-[10px] cursor-pointer shrink-0 transition-colors ${isActive ? 'poe-viewer-tab-active font-bold' : ''}`}
                                    title="點擊切換 · 雙擊可重新命名"
                                >
                                    <span className="opacity-55 font-mono">{idx + 1}.</span>
                                    {isRenaming ? (
                                        <input
                                            autoFocus
                                            value={renameDraft}
                                            onChange={(e) => setRenameDraft(e.target.value)}
                                            onBlur={commitRename}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') commitRename();
                                                else if (e.key === 'Escape') setRenamingIdx(null);
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                            className="poe-viewer-tab-input text-[10px] px-1 w-24"
                                        />
                                    ) : (
                                        <span className="max-w-[110px] truncate">{item.name}</span>
                                    )}
                                    {isActive && items.length > 1 && !isRenaming && (
                                        <span className="flex items-center gap-0.5 ml-0.5">
                                            <button
                                                onClick={(e) => handleMoveTab(idx, -1, e)}
                                                disabled={idx === 0}
                                                className="opacity-60 hover:opacity-100 disabled:opacity-20"
                                                title="左移"
                                            >
                                                <ChevronLeft size={10} />
                                            </button>
                                            <button
                                                onClick={(e) => handleMoveTab(idx, 1, e)}
                                                disabled={idx === items.length - 1}
                                                className="opacity-60 hover:opacity-100 disabled:opacity-20"
                                                title="右移"
                                            >
                                                <ChevronRight size={10} />
                                            </button>
                                        </span>
                                    )}
                                    {onImagesChange && !isRenaming && (
                                        <button
                                            onClick={(e) => handleDeleteTab(idx, e)}
                                            className="opacity-50 hover:opacity-100 hover:text-red-400 ml-0.5"
                                            title="刪除此張圖片"
                                        >
                                            <Trash2 size={10} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}

                        {onImagesChange && (
                            <button
                                onClick={handleAddClick}
                                className="poe-viewer-btn flex items-center gap-1 px-2 py-0.5 text-[10px] shrink-0"
                                title="新增圖片檔案（或直接 Ctrl+V 貼上截圖）"
                            >
                                <Plus size={11} />
                                <span>新增</span>
                            </button>
                        )}
                        <span className="poe-viewer-hint text-[9px] ml-auto pl-2 hidden sm:inline shrink-0">
                            Ctrl+V 貼上截圖 · D 塗鴉 · Shift+點擊釘選 · 雙擊放大
                        </span>
                    </div>
                )}

                {/* 塗鴉工具列 */}
                {drawMode && items.length > 0 && (
                    <div className="poe-viewer-tabs flex items-center gap-2 px-2.5 py-1 border-b overflow-x-auto no-scrollbar">
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={() => setDrawTool('pen')}
                                className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 ${drawTool === 'pen' ? 'poe-viewer-btn-active' : ''}`}
                                title="畫筆"
                            >
                                <Pencil size={11} />
                                <span>畫筆</span>
                            </button>
                            <button
                                onClick={() => setDrawTool('eraser')}
                                className={`poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 ${drawTool === 'eraser' ? 'poe-viewer-btn-active' : ''}`}
                                title="橡皮擦（滑過筆畫即可擦除，快捷鍵 E）"
                            >
                                <Eraser size={11} />
                                <span>橡皮擦</span>
                            </button>
                        </div>

                        <div className="h-3.5 w-px bg-white/15 shrink-0" />

                        {/* 畫筆顏色 */}
                        <div className="flex items-center gap-1.5 shrink-0">
                            {DRAW_COLORS.map((c) => {
                                const selected = drawTool === 'pen' && drawColor === c.value;
                                return (
                                    <button
                                        key={c.id}
                                        onClick={() => {
                                            setDrawTool('pen');
                                            setDrawColor(c.value);
                                        }}
                                        className={`w-3.5 h-3.5 rounded-full transition-transform ${selected ? 'scale-125 ring-2 ring-white/90' : 'opacity-80 hover:opacity-100'}`}
                                        style={{ backgroundColor: c.value }}
                                        title={c.label}
                                        aria-label={c.label}
                                    />
                                );
                            })}
                        </div>

                        <div className="h-3.5 w-px bg-white/15 shrink-0" />

                        {/* 筆畫粗細 */}
                        <div className="flex items-center gap-1 shrink-0">
                            {BRUSH_SIZES.map((s) => (
                                <button
                                    key={s.id}
                                    onClick={() => {
                                        setDrawTool('pen');
                                        setBrushSize(s.width);
                                    }}
                                    className={`poe-viewer-btn text-[10px] px-1.5 py-0.5 ${drawTool === 'pen' && brushSize === s.width ? 'poe-viewer-btn-active' : ''}`}
                                    title={`筆畫粗細：${s.label}`}
                                >
                                    {s.label}
                                </button>
                            ))}
                        </div>

                        <div className="h-3.5 w-px bg-white/15 shrink-0" />

                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={undoStroke}
                                disabled={currentStrokes.length === 0 && !(undoHistoryRef.current[currentSrc]?.length > 0)}
                                className="poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 disabled:opacity-35"
                                title="復原上一步 (Ctrl+Z)"
                            >
                                <Undo2 size={11} />
                                <span>復原</span>
                            </button>
                            <button
                                onClick={clearCurrentStrokes}
                                disabled={currentStrokes.length === 0}
                                className="poe-viewer-btn flex items-center gap-1 text-[10px] px-1.5 py-0.5 disabled:opacity-35"
                                title="清除本張圖的所有塗鴉"
                            >
                                <Trash2 size={11} />
                                <span>清除</span>
                            </button>
                        </div>

                        <span className="poe-viewer-hint text-[9px] ml-auto pl-2 hidden sm:inline shrink-0">
                            中鍵拖曳移動 · Esc 完成塗鴉
                        </span>
                    </div>
                )}
            </div>

            {/* 圖片主舞台 */}
            <div
                ref={stageRef}
                onWheel={handleWheel}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onDoubleClick={handleDoubleClick}
                className={`poe-viewer-stage flex-1 relative overflow-hidden flex items-center justify-center ${(pinMode || drawMode) ? 'cursor-crosshair' : items.length > 0 ? 'cursor-grab active:cursor-grabbing' : ''}`}
                style={{ WebkitAppRegion: 'no-drag' }}
            >
                {items.length === 0 ? (
                    <div className="poe-viewer-dropzone p-6 max-w-sm mx-4 text-center space-y-3">
                        <div className="flex justify-center">
                            <ClipboardPaste size={28} className="opacity-85" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-bold">尚未載入天賦圖</p>
                            <p className="poe-viewer-hint text-xs leading-relaxed">
                                從 PoB 或網頁截圖後，直接在此視窗按 <kbd className="poe-modal-kbd px-1.5 py-0.5">Ctrl+V</kbd> 貼上，或拖曳圖片檔案進來。
                            </p>
                        </div>
                        {onImagesChange && (
                            <button
                                onClick={handleAddClick}
                                className="poe-primary-btn inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-[4px]"
                            >
                                <ImagePlus size={14} />
                                <span>選擇圖片檔案</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <div
                        style={{
                            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
                            transformOrigin: 'center center'
                        }}
                        className="relative inline-flex items-center justify-center will-change-transform"
                    >
                        <img
                            ref={imgRef}
                            src={currentSrc}
                            alt={currentItem?.name || 'PoE Helper'}
                            draggable={false}
                            onLoad={(e) => {
                                const img = e.currentTarget;
                                if (img.naturalHeight > 0) {
                                    setImgAspect(img.naturalWidth / img.naturalHeight);
                                }
                            }}
                            className={`max-w-[96vw] max-h-[86vh] object-contain pointer-events-none select-none ${mapReveal ? 'poe-map-reveal' : ''}`}
                        />
                        {(currentStrokes.length > 0 || activeStroke) && (
                            <svg
                                viewBox={`0 0 ${(1000 * imgAspect).toFixed(2)} 1000`}
                                preserveAspectRatio="none"
                                className="absolute inset-0 w-full h-full pointer-events-none"
                            >
                                {[...currentStrokes, ...(activeStroke ? [activeStroke] : [])].map((stroke) => {
                                    const vbW = 1000 * imgAspect;
                                    const vbH = 1000;
                                    if (!stroke.points || stroke.points.length === 0) return null;
                                    if (stroke.points.length === 1) {
                                        return (
                                            <circle
                                                key={stroke.id}
                                                cx={stroke.points[0].x * vbW}
                                                cy={stroke.points[0].y * vbH}
                                                r={stroke.width / 2}
                                                fill={stroke.color}
                                            />
                                        );
                                    }
                                    return (
                                        <path
                                            key={stroke.id}
                                            d={buildSmoothSvgPath(stroke.points, vbW, vbH)}
                                            stroke={stroke.color}
                                            strokeWidth={stroke.width}
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            fill="none"
                                        />
                                    );
                                })}
                            </svg>
                        )}
                        {currentPin && (
                            <div
                                onContextMenu={clearCurrentPin}
                                style={{
                                    left: `${currentPin.xPct * 100}%`,
                                    top: `${currentPin.yPct * 100}%`,
                                    transform: `translate(-50%, -50%) scale(${1 / view.scale})`
                                }}
                                className="poe-viewer-pin cursor-pointer"
                                title="目前天賦進度點（右鍵移除）"
                            >
                                <div className="poe-viewer-pin-diamond" />
                            </div>
                        )}
                    </div>
                )}

                {/* 拖曳覆蓋提示 */}
                {isDraggingOver && (
                    <div className="poe-viewer-dropzone fixed inset-3 z-50 flex flex-col items-center justify-center pointer-events-none">
                        <ImagePlus size={32} />
                        <p className="mt-2 text-sm font-bold">放開滑鼠以匯入圖片</p>
                    </div>
                )}

                {/* 浮動狀態提示 */}
                <AnimatePresence>
                    {statusMsg && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            className="poe-viewer-toast fixed bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 text-[11px] font-medium z-40 pointer-events-none"
                        >
                            ◆ {statusMsg}
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                    appendImageFiles(Array.from(e.target.files || []), '天賦圖');
                    e.target.value = '';
                }}
            />
        </motion.div>
    );
};
