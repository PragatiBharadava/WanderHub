// ============================================================
//  WanderHub — Auth Context
//  File    : src/context/AuthContext.jsx
//  Purpose : Single source of truth for the logged-in user and
//            their wishlist. Persists to localStorage using the
//            same keys the axios interceptor expects ("token",
//            "user"), so the API layer keeps working unchanged.
// ============================================================

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api.js";

const AuthContext = createContext(null);

const readStoredUser = () => {
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(readStoredUser);
    // Wishlist as a Set of package-id strings for O(1) heart lookups
    const [wishlistIds, setWishlistIds] = useState(() => {
        const u = readStoredUser();
        return new Set((u?.wishlist ?? []).map((w) => (typeof w === "string" ? w : w?._id)));
    });

    // ── Cross-tab sync ───────────────────────────────────────────
    useEffect(() => {
        const sync = () => {
            const u = readStoredUser();
            setUser(u);
            setWishlistIds(new Set((u?.wishlist ?? []).map((w) => (typeof w === "string" ? w : w?._id))));
        };
        window.addEventListener("storage", sync);
        return () => window.removeEventListener("storage", sync);
    }, []);

    // ── Session bootstrap: refresh profile if token exists ───────
    useEffect(() => {
        if (!localStorage.getItem("token")) return;
        api.get("/auth/me")
            .then(({ data }) => {
                if (data?.user) applyUser(data.user);
            })
            .catch(() => { /* interceptor clears bad tokens */ });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const applyUser = useCallback((u) => {
        setUser(u);
        localStorage.setItem("user", JSON.stringify(u));
        setWishlistIds(new Set((u?.wishlist ?? []).map((w) => (typeof w === "string" ? w : w?._id))));
    }, []);

    // ── Public API ───────────────────────────────────────────────
    const login = useCallback((token, u) => {
        localStorage.setItem("token", token);
        applyUser(u);
    }, [applyUser]);

    const logout = useCallback(() => {
        api.post("/auth/logout").catch(() => { });
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        setWishlistIds(new Set());
    }, []);

    const updateUser = useCallback((u) => applyUser(u), [applyUser]);

    /** Optimistic wishlist toggle; resolves to server truth. */
    const toggleWishlist = useCallback(async (pkgId) => {
        if (!user) return { needsLogin: true };

        // Optimistic flip
        setWishlistIds((prev) => {
            const next = new Set(prev);
            next.has(pkgId) ? next.delete(pkgId) : next.add(pkgId);
            return next;
        });

        try {
            const { data } = await api.post(`/users/wishlist/${pkgId}`);
            // Persist server truth back into the stored user
            const stored = readStoredUser();
            if (stored) {
                stored.wishlist = data.wishlist;
                localStorage.setItem("user", JSON.stringify(stored));
            }
            setWishlistIds(new Set((data.wishlist ?? []).map(String)));
            return { inWishlist: data.inWishlist, message: data.message };
        } catch (err) {
            // Roll back the optimistic flip
            setWishlistIds((prev) => {
                const next = new Set(prev);
                next.has(pkgId) ? next.delete(pkgId) : next.add(pkgId);
                return next;
            });
            throw err;
        }
    }, [user]);

    const value = useMemo(
        () => ({
            user,
            isLoggedIn: Boolean(user),
            isAdmin: user?.role === "admin",
            wishlistIds,
            login,
            logout,
            updateUser,
            toggleWishlist,
        }),
        [user, wishlistIds, login, logout, updateUser, toggleWishlist]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
};

export default AuthContext;
