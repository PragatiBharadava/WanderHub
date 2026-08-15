// ============================================================
//  WanderHub — Admin Route Guard
//  File    : src/components/guards/AdminRoute.jsx
//  Purpose : Extends PrivateRoute — additionally checks that the
//            decoded JWT role is exactly "admin".
//            Non-admins are redirected to / (home).
// ============================================================

import { Navigate, Outlet } from "react-router-dom";

/** Read + decode the JWT from localStorage without a library */
const getUserRole = () => {
    try {
        const token = localStorage.getItem("token");
        if (!token) return null;
        // JWT is three base64url segments: header.payload.signature
        const payload = JSON.parse(atob(token.split(".")[1]));
        return payload?.role || null;
    } catch {
        return null;
    }
};

const AdminRoute = () => {
    const role = getUserRole();
    const token = localStorage.getItem("token");

    // Not logged in at all → go to login
    if (!token) return <Navigate to="/login" replace />;

    // Logged in but not admin → redirect home
    if (role !== "admin") return <Navigate to="/" replace />;

    return <Outlet />;
};

export default AdminRoute;
