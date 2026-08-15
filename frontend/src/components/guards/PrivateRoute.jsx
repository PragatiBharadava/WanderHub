// ============================================================
//  WanderHub — Private Route Guard
//  File    : src/components/guards/PrivateRoute.jsx
//  Purpose : Protects routes that require authentication.
//            If no token found in localStorage → redirect to /login.
// ============================================================

import { Navigate, Outlet, useLocation } from "react-router-dom";

const PrivateRoute = () => {
    const token = localStorage.getItem("token");
    const location = useLocation();

    // Preserve the attempted URL so we can redirect back after login
    return token
        ? <Outlet />
        : <Navigate to="/login" state={{ from: location }} replace />;
};

export default PrivateRoute;
