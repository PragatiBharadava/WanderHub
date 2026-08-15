// ============================================================
//  WanderHub — Toast Notification System (Phase 9)
//  File    : src/context/ToastContext.jsx
//  Usage   : const toast = useToast();
//            toast.success("Booking confirmed!");
//            toast.error("Something went wrong");
//            toast.info("Heads up…");
//
//  Renders : bottom-center stack, auto-dismiss in 4s, manual ✕,
//            aria-live polite so screen readers announce them.
// ============================================================

import { createContext, useCallback, useContext, useRef, useState } from "react";
import Icon from "../components/ui/Icons.jsx";

const ToastContext = createContext(null);

const TOAST_STYLES = {
    success: {
        icon: <Icon.CheckCircle className="w-5 h-5 text-emerald-500 flex-shrink-0" />,
        ring: "border-emerald-200",
    },
    error: {
        icon: <Icon.XCircle className="w-5 h-5 text-brand-500 flex-shrink-0" />,
        ring: "border-brand-200",
    },
    info: {
        icon: <Icon.Info className="w-5 h-5 text-sky-500 flex-shrink-0" />,
        ring: "border-sky-200",
    },
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const idRef = useRef(0);

    const dismiss = useCallback((id) => {
        setToasts((t) => t.filter((x) => x.id !== id));
    }, []);

    const push = useCallback((type, message, duration = 4000) => {
        const id = ++idRef.current;
        setToasts((t) => [...t.slice(-3), { id, type, message }]); // max 4 visible
        if (duration > 0) setTimeout(() => dismiss(id), duration);
        return id;
    }, [dismiss]);

    const api = {
        success: (msg, d) => push("success", msg, d),
        error: (msg, d) => push("error", msg, d),
        info: (msg, d) => push("info", msg, d),
        dismiss,
    };

    return (
        <ToastContext.Provider value={api}>
            {children}

            {/* ── Toast stack ─────────────────────────────────── */}
            <div
                aria-live="polite"
                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col gap-2
                   w-[calc(100%-2rem)] max-w-md pointer-events-none"
            >
                {toasts.map(({ id, type, message }) => {
                    const s = TOAST_STYLES[type] ?? TOAST_STYLES.info;
                    return (
                        <div
                            key={id}
                            className={`pointer-events-auto flex items-center gap-3 bg-white border ${s.ring}
                          shadow-card rounded-2xl px-4 py-3 animate-toast-in`}
                        >
                            {s.icon}
                            <p className="text-sm text-ink flex-1 leading-snug">{message}</p>
                            <button
                                onClick={() => dismiss(id)}
                                aria-label="Dismiss notification"
                                className="text-ink-faint hover:text-ink transition-colors cursor-pointer p-1"
                            >
                                <Icon.Close className="w-4 h-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
    return ctx;
};

export default ToastContext;
