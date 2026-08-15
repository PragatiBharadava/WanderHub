// ============================================================
//  WanderHub — Destination Card (Airbnb-style)
//  File    : src/components/cards/DestinationCard.jsx
//  Look    : square image, soft-zoom on hover, gradient footer
//            with name + tag chip + rating.
// ============================================================

import { Link } from "react-router-dom";
import Icon from "../ui/Icons.jsx";

export const DestinationCardSkeleton = () => (
    <div className="skeleton aspect-square rounded-2xl" />
);

const DestinationCard = ({ destination }) => {
    const { _id, name, images, country, popularTag, rating = 4.5 } = destination;
    const imgSrc = images?.[0] || "/images/hero_section.jpg";

    return (
        <Link
            to={`/destinations/${_id}`}
            className="group relative aspect-square rounded-2xl overflow-hidden cursor-pointer
                 animate-fade-up shadow-sm hover:shadow-card transition-shadow duration-300"
            aria-label={`Explore ${name}`}
        >
            {/* Image */}
            <img
                src={imgSrc}
                alt={name}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover
                   group-hover:scale-110 transition-transform duration-700 ease-out"
                onError={(e) => { e.target.src = "/images/hero_section.jpg"; }}
            />

            {/* Gradient for text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

            {/* Tag chip */}
            {popularTag && (
                <span className="absolute top-3 left-3 bg-white/95 text-ink text-[11px] font-bold
                         px-2.5 py-1 rounded-full shadow-pill">
                    {popularTag}
                </span>
            )}

            {/* Footer info */}
            <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="font-extrabold text-lg leading-tight drop-shadow truncate">{name}</h3>
                        {country && (
                            <p className="text-white/80 text-xs mt-0.5 truncate">{country}</p>
                        )}
                    </div>
                    <span className="flex items-center gap-1 bg-white/20 backdrop-blur-sm rounded-full
                           px-2 py-0.5 text-xs font-bold flex-shrink-0">
                        <Icon.Star className="w-3 h-3" />
                        {Number(rating).toFixed(1)}
                    </span>
                </div>
            </div>
        </Link>
    );
};

export default DestinationCard;
