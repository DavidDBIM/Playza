import type { Game } from "@/types/types";
import { Link } from "react-router";
import { GiFlame } from "react-icons/gi";

// `openGamePage`: used by the general "Games" sections. A Head-to-Head game shown there (Darts)
// should open its game page like every other game there, not jump into the H2H hub.
const GamesCard = (game: Game & { openGamePage?: boolean }) => {
  const { slug, title, thumbnail, sessions, badge, mode, id, openGamePage } = game;

  // Head to Head and Solo Earn games have their own dedicated start flows
  // (choose a mode / pre-game setup) instead of the generic game details
  // page — sending them there instead of `/games/:slug` is what makes
  // clicking a game from Explore actually start the same way it does from
  // the H2H/Solo Earn hub, instead of landing somewhere that skips it.
  const destination =
    mode === "Head to Head" && !openGamePage
      ? `/h2h/${slug}`
      : mode === "Solo Earn"
        ? `/solo-earn?game=${id}`
        : `/games/${slug}`;

  const displayStatus = (() => {
    // "game_sessions" is a scheduled-rounds system (fixed start/end time) —
    // meaningful for arcade/tournament games, but Head to Head matches are
    // ad-hoc rooms created the moment two players queue up. A leftover
    // scheduling row on an H2H game would otherwise show a false
    // "UPCOMING" badge regardless of real activity, so that badge is
    // simply not derived from sessions for this mode.
    if (mode === "Head to Head") return null;
    if (sessions?.some(s => s.status === 'active' || s.status === 'live')) return 'live';
    if (sessions?.some(s => s.status === 'upcoming' || s.status === 'starting soon')) return 'upcoming';
    return null;
  })();

  return (
    <div className="group relative w-full max-w-36 md:max-w-44 lg:max-w-60 aspect-7/9 rounded-2xl overflow-hidden border border-slate-200 dark:border-white/5 shadow-xl transition-all duration-500 hover:shadow-primary/20 hover:scale-[1.02]">
      <Link
        to={destination}
        className="block w-full h-full relative"
      >
        {/* Main Thumbnail */}
        <img
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          src={thumbnail}
          alt={title}
          loading="lazy"
        />

        {/* Overlays */}
        <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent opacity-80" />

        {/* Status Badge */}
        {displayStatus === "live" && (
          <div className="absolute top-4 right-2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-red-600 text-white text-[10px] font-black uppercase tracking-widest z-20 border border-white/20 shadow-lg shadow-red-600/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            LIVE
          </div>
        )}
        {displayStatus === "upcoming" && (
          <div className="absolute top-4 right-2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest z-20 border border-white/20 shadow-lg shadow-emerald-500/20">
            UPCOMING
          </div>
        )}

        {badge && (badge === "NEW" || badge === "HOT") && (
          <div
            className={`absolute top-4 left-2 flex items-center gap-1 px-1.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest backdrop-blur-xs z-20 shadow-lg ${
              badge === "HOT"
                ? "bg-orange-500 text-white shadow-orange-500/20"
                : "bg-primary text-white shadow-primary/20"
            }`}
          >
            <GiFlame />
            {badge}
          </div>
        )}

        {/* Stats & Info - Floating Style */}
        <div className="absolute bottom-0 inset-x-0 p-3 z-10 space-y-2">

          {/* Title */}
          <div>
            <h4 className="text-white font-black text-sm md:text-base italic tracking-tight uppercase leading-tight drop-shadow-md group-hover:text-primary transition-colors">
              {title}
            </h4>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default GamesCard;