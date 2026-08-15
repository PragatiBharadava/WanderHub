// ============================================================
//  WanderHub — SVG Icon Library
//  File    : src/components/ui/Icons.jsx
//  Purpose : Consistent 24×24 stroke icons (Heroicons outline
//            style, 1.5px stroke). No emoji icons anywhere.
//  Usage   : <Icon.Heart className="w-5 h-5" filled />
// ============================================================

const base = (props) => ({
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...props,
});

export const Heart = ({ filled = false, ...props }) => (
    <svg {...base(props)} fill={filled ? "currentColor" : "rgba(0,0,0,0.4)"}
        stroke={filled ? "currentColor" : "#fff"} strokeWidth={filled ? 0 : 2}>
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
);

export const HeartPlain = ({ filled = false, ...props }) => (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
);

export const Star = ({ filled = true, ...props }) => (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"} stroke={filled ? "none" : "currentColor"}>
        <path d="M11.48 3.5c.16-.5.87-.5 1.04 0l1.9 5.42a.55.55 0 00.52.37h5.76c.53 0 .75.68.32.99l-4.66 3.36a.55.55 0 00-.2.61l1.79 5.47c.16.5-.41.92-.84.61l-4.79-3.42a.55.55 0 00-.64 0l-4.79 3.42c-.43.31-1-.11-.84-.61l1.78-5.47a.55.55 0 00-.2-.61L2.98 10.28a.55.55 0 01.32-.99h5.76a.55.55 0 00.52-.37l1.9-5.42z" />
    </svg>
);

export const Search = (props) => (
    <svg {...base(props)}>
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.35-4.35" />
    </svg>
);

export const MapPin = (props) => (
    <svg {...base(props)}>
        <path d="M12 21s-7-5.1-7-11a7 7 0 1114 0c0 5.9-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
    </svg>
);

export const Calendar = (props) => (
    <svg {...base(props)}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
);

export const Users = (props) => (
    <svg {...base(props)}>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5" />
        <path d="M16 8.5a3 3 0 100-6" opacity="0.55" />
        <path d="M17.5 15.5c2.2.4 3.6 1.9 4 4.5" opacity="0.55" />
    </svg>
);

export const ChevronLeft = (props) => (
    <svg {...base(props)}><path d="M15 6l-6 6 6 6" /></svg>
);

export const ChevronRight = (props) => (
    <svg {...base(props)}><path d="M9 6l6 6-6 6" /></svg>
);

export const ChevronDown = (props) => (
    <svg {...base(props)}><path d="M6 9l6 6 6-6" /></svg>
);

export const ArrowRight = (props) => (
    <svg {...base(props)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

export const Close = (props) => (
    <svg {...base(props)}><path d="M6 6l12 12M18 6L6 18" /></svg>
);

export const Menu = (props) => (
    <svg {...base(props)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);

export const Check = (props) => (
    <svg {...base(props)}><path d="M5 13l4 4L19 7" /></svg>
);

export const CheckCircle = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 12.5l2.5 2.5 4.5-5" />
    </svg>
);

export const XCircle = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9l6 6M15 9l-6 6" />
    </svg>
);

export const Info = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8h.01M12 11v5" />
    </svg>
);

export const Alert = (props) => (
    <svg {...base(props)}>
        <path d="M12 3l9.5 16.5h-19L12 3z" />
        <path d="M12 10v4M12 17.5h.01" />
    </svg>
);

export const Globe = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
    </svg>
);

export const Shield = (props) => (
    <svg {...base(props)}>
        <path d="M12 3l7 3v5c0 4.6-3 8.7-7 10-4-1.3-7-5.4-7-10V6l7-3z" />
        <path d="M9 12l2 2 4-4" />
    </svg>
);

export const Tag = (props) => (
    <svg {...base(props)}>
        <path d="M3 11V4a1 1 0 011-1h7l10 10-8 8L3 11z" />
        <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
    </svg>
);

export const Headset = (props) => (
    <svg {...base(props)}>
        <path d="M4 13a8 8 0 0116 0" />
        <rect x="3" y="13" width="4" height="6" rx="1.5" />
        <rect x="17" y="13" width="4" height="6" rx="1.5" />
        <path d="M19 19a3 3 0 01-3 2.5h-2.5" />
    </svg>
);

export const Clock = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
    </svg>
);

export const Mail = (props) => (
    <svg {...base(props)}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3.5 7l8.5 6 8.5-6" />
    </svg>
);

export const Phone = (props) => (
    <svg {...base(props)}>
        <path d="M5 4h4l1.5 4.5-2.2 1.6a13 13 0 005.6 5.6l1.6-2.2L20 15v4a2 2 0 01-2.2 2C10 20.4 3.6 14 3 6.2A2 2 0 015 4z" />
    </svg>
);

export const User = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.5 20.5c1-3.9 4-6 7.5-6s6.5 2.1 7.5 6" />
    </svg>
);

export const Logout = (props) => (
    <svg {...base(props)}>
        <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3" />
        <path d="M10 7l-5 5 5 5M5 12h11" />
    </svg>
);

export const Plane = (props) => (
    <svg {...base(props)} fill="currentColor" stroke="none">
        <path d="M21.5 15.5l-8.1-4.7V4.8a1.4 1.4 0 10-2.8 0v6L2.5 15.5v2l8.1-2.4v4.1l-2.2 1.6v1.7l3.6-1 3.6 1v-1.7l-2.2-1.6v-4.1l8.1 2.4v-2z" />
    </svg>
);

export const Compass = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" />
    </svg>
);

export const Trash = (props) => (
    <svg {...base(props)}>
        <path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6.5 7l1 12.2a2 2 0 002 1.8h5a2 2 0 002-1.8l1-12.2" />
        <path d="M10 11v6M14 11v6" />
    </svg>
);

export const Edit = (props) => (
    <svg {...base(props)}>
        <path d="M4 20h4l10.5-10.5a2.1 2.1 0 00-3-3L5 17v3z" />
        <path d="M13.5 6.5l3 3" />
    </svg>
);

export const Ban = (props) => (
    <svg {...base(props)}>
        <circle cx="12" cy="12" r="9" />
        <path d="M5.5 5.5l13 13" />
    </svg>
);

export const Bell = (props) => (
    <svg {...base(props)}>
        <path d="M18 9a6 6 0 10-12 0c0 5-2 6-2 6h16s-2-1-2-6" />
        <path d="M10 19a2 2 0 004 0" />
    </svg>
);

export const Eye = (props) => (
    <svg {...base(props)}>
        <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" />
        <circle cx="12" cy="12" r="2.8" />
    </svg>
);

export const EyeOff = (props) => (
    <svg {...base(props)}>
        <path d="M4 4l16 16" />
        <path d="M9.9 5.1A9.8 9.8 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3 3.9M6.1 6.1A16.6 16.6 0 002 12s3.5 7 10 7c1.4 0 2.7-.3 3.9-.8" />
        <path d="M9.5 9.6a3 3 0 004.2 4.2" />
    </svg>
);

export const Filter = (props) => (
    <svg {...base(props)}>
        <path d="M4 6h16M7 12h10M10 18h4" />
    </svg>
);

export const Sparkle = (props) => (
    <svg {...base(props)} fill="currentColor" stroke="none">
        <path d="M12 2l1.9 5.7L19.6 9l-5.7 1.9L12 16.6l-1.9-5.7L4.4 9l5.7-1.3L12 2z" />
        <path d="M19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z" opacity="0.7" />
    </svg>
);

export const Hotel = (props) => (
    <svg {...base(props)}>
        <path d="M3 21V5a2 2 0 012-2h9a2 2 0 012 2v16" />
        <path d="M16 8h3a2 2 0 012 2v11M3 21h18" />
        <path d="M7 7h3M7 11h3M7 15h3" />
    </svg>
);

export const Wallet = (props) => (
    <svg {...base(props)}>
        <rect x="3" y="6" width="18" height="14" rx="2" />
        <path d="M3 10h18" opacity="0" />
        <path d="M16 3.5L7 6h9.5" />
        <circle cx="16.5" cy="13" r="1.2" fill="currentColor" stroke="none" />
    </svg>
);

export const Chart = (props) => (
    <svg {...base(props)}>
        <path d="M4 20V4M4 20h16" />
        <path d="M8 16v-5M12 16V8M16 16v-3M20 16V6" opacity="0.9" />
    </svg>
);

export const Package = (props) => (
    <svg {...base(props)}>
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
        <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </svg>
);

export const Send = (props) => (
    <svg {...base(props)}>
        <path d="M21 3L10.5 13.5M21 3l-7 18-3.5-7.5L3 10l18-7z" />
    </svg>
);

export const Spinner = (props) => (
    <svg {...base(props)} className={`animate-spin ${props.className ?? ""}`}>
        <circle cx="12" cy="12" r="9" opacity="0.25" />
        <path d="M21 12a9 9 0 00-9-9" />
    </svg>
);

export const Plus = (props) => (
    <svg {...base(props)}>
        <path d="M12 5v14M5 12h14" />
    </svg>
);

export const CreditCard = (props) => (
    <svg {...base(props)}>
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="M2.5 9.5h19" />
        <path d="M6 14.5h3" />
    </svg>
);

export const Lock = (props) => (
    <svg {...base(props)}>
        <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
        <path d="M8 10.5V7.5a4 4 0 018 0v3" />
    </svg>
);

export const Bank = (props) => (
    <svg {...base(props)}>
        <path d="M3 10l9-5.5L21 10" />
        <path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18" />
    </svg>
);

const Icon = {
    Heart, HeartPlain, Star, Search, MapPin, Calendar, Users,
    ChevronLeft, ChevronRight, ChevronDown, ArrowRight, Close, Menu,
    Check, CheckCircle, XCircle, Info, Alert, Globe, Shield, Tag,
    Headset, Clock, Mail, Phone, User, Logout, Plane, Compass,
    Trash, Edit, Ban, Bell, Eye, EyeOff, Filter, Sparkle, Hotel,
    Wallet, Chart, Package, Send, Spinner,
    Plus, CreditCard, Lock, Bank,
};

export default Icon;
