import React, { useState } from 'react';
import { ArrowUpRight, Compass, Crown, Shield } from 'lucide-react';
import lastSanctuaryImg from '../assets/images/last_sanctuary_card_1797607035079.jpg';
import voidRiderImg from '../assets/images/void_rider_card_1797607037270.jpg';
import playDuoChessImg from '../assets/images/playduo_chess_card_1797607037870.jpg';

export type VibeCategory = 'all' | 'survival' | 'speed' | 'tactical';

export interface RelatedGameCard {
  id: string;
  title: string;
  url: string;
  vibe: Exclude<VibeCategory, 'all'>;
  genreMeta: string;
  vibeReason: string;
  description: string;
  gameplayStyle: string;
  imageSrc: string;
  imageAlt: string;
  fallbackGradient: string;
}

export const VIBE_MATCHED_GAMES: ReadonlyArray<RelatedGameCard> = [
  {
    id: 'last-sanctuary',
    title: 'Last Sanctuary',
    url: 'https://last-sanctuary-ultimate-survival-world.ai.studio',
    vibe: 'survival',
    genreMeta: 'Survival World · Base Defense · Open Crisis',
    vibeReason: 'Vibe Match: Escalating disaster defense, power management, and fortified outpost survival.',
    description:
      'Hold the perimeter of an alpine concrete sanctuary as storms gather, energy reserves drop, and threats test every bulkhead.',
    gameplayStyle: 'Open Frontier · Solo & Co-op',
    imageSrc: lastSanctuaryImg,
    imageAlt: 'Fortified concrete survival sanctuary outpost in misty pine mountains at twilight',
    fallbackGradient: 'from-slate-900 via-zinc-900 to-amber-950/60',
  },
  {
    id: 'void-rider-3d',
    title: '3D Void Rider',
    url: 'https://3d-void-rider.ai.studio',
    vibe: 'speed',
    genreMeta: '3D WebGL Flight · High-Speed Spatial Arcade',
    vibeReason: 'Vibe Match: Full-throttle 3D piloting, precision steering, and spatial canyon traversal.',
    description:
      'Bank a high-velocity spacecraft glider through colossal obsidian canyon monoliths and luminous ion slipstreams in real-time 3D.',
    gameplayStyle: '3D Spatial · Precision Control',
    imageSrc: voidRiderImg,
    imageAlt: 'Futuristic 3D spacecraft banking through an obsidian cosmic canyon with cyan ion trails',
    fallbackGradient: 'from-slate-950 via-cyan-950/50 to-slate-900',
  },
  {
    id: 'playduo-chess',
    title: 'PlayDuo Chess',
    url: 'https://playduochess.ai.studio',
    vibe: 'tactical',
    genreMeta: 'Two-Player Strategy · Competitive Board',
    vibeReason: 'Vibe Match: Head-to-head tactical foresight, pressure pacing, and decisive counter-play.',
    description:
      'Face off on an architectural obsidian-and-glass chessboard designed for crisp, uninterrupted two-player strategic duels.',
    gameplayStyle: '2-Player Live · Tactical Match',
    imageSrc: playDuoChessImg,
    imageAlt: 'Anodized slate and brushed obsidian chess pieces poised on an architectural chessboard',
    fallbackGradient: 'from-zinc-950 via-slate-900 to-stone-900',
  },
];

const VIBE_FILTERS: ReadonlyArray<{ id: VibeCategory; label: string }> = [
  { id: 'all', label: 'All Vibes' },
  { id: 'survival', label: 'Crisis Survival' },
  { id: 'speed', label: '3D Velocity' },
  { id: 'tactical', label: 'Tactical Duel' },
];

export const MoreLikeThisSection: React.FC = () => {
  const [selectedVibe, setSelectedVibe] = useState<VibeCategory>('all');
  const [brokenImageIds, setBrokenImageIds] = useState<Record<string, boolean>>({});

  const visibleGames =
    selectedVibe === 'all'
      ? VIBE_MATCHED_GAMES
      : VIBE_MATCHED_GAMES.filter((game) => game.vibe === selectedVibe);

  const renderFallbackIcon = (vibe: RelatedGameCard['vibe']) => {
    if (vibe === 'survival') return <Shield className="w-8 h-8 text-amber-300/80" aria-hidden="true" />;
    if (vibe === 'speed') return <Compass className="w-8 h-8 text-sky-300/80" aria-hidden="true" />;
    return <Crown className="w-8 h-8 text-zinc-200/80" aria-hidden="true" />;
  };

  return (
    <section
      aria-labelledby="more-like-this-heading"
      className="w-full max-w-5xl mx-auto mt-10 pt-8 border-t border-white/10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-300 tracking-wide">
            Curated Discovery
          </p>
          <h2
            id="more-like-this-heading"
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1 text-balance"
          >
            More Like This
          </h2>
          <p className="text-sm text-zinc-300 mt-1 max-w-xl leading-relaxed">
            Three playable worlds tuned to Dam Disaster 2’s survival stakes, 3D momentum, and competitive tension.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter games by gameplay vibe"
          className="inline-flex items-center gap-1 p-1 bg-zinc-900/95 border border-white/10 rounded-lg self-start md:self-auto overflow-x-auto max-w-full"
        >
          {VIBE_FILTERS.map((tab) => {
            const active = selectedVibe === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedVibe(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-zinc-300 hover:text-white hover:bg-zinc-800/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-5 ${
          visibleGames.length === 1
            ? 'md:grid-cols-1 max-w-xl'
            : visibleGames.length === 2
            ? 'md:grid-cols-2'
            : 'md:grid-cols-3'
        }`}
      >
        {visibleGames.map((game) => {
          const isBroken = Boolean(brokenImageIds[game.id]);
          return (
            <article
              key={game.id}
              className="group flex flex-col bg-zinc-950/92 border border-white/12 hover:border-sky-400/50 rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 shadow-xl"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${game.fallbackGradient} flex flex-col items-center justify-center gap-2 p-4`}
                >
                  {renderFallbackIcon(game.vibe)}
                  <span className="font-display text-sm font-bold text-white/85">
                    {game.title}
                  </span>
                </div>

                {!isBroken && (
                  <img
                    src={game.imageSrc}
                    alt={game.imageAlt}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={() =>
                      setBrokenImageIds((prev) => ({
                        ...prev,
                        [game.id]: true,
                      }))
                    }
                    className="relative z-10 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent"
                />
              </div>

              <div className="flex flex-col flex-1 p-4 sm:p-5">
                <div className="text-xs text-zinc-400 leading-snug">
                  {game.genreMeta}
                </div>

                <h3 className="font-display text-xl font-bold text-white tracking-tight mt-1.5">
                  {game.title}
                </h3>

                <p className="text-sm text-zinc-300 leading-relaxed mt-2">
                  {game.description}
                </p>

                <p className="text-xs text-sky-300/90 leading-relaxed mt-3 pt-3 border-t border-white/10">
                  {game.vibeReason}
                </p>

                <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-zinc-400 truncate">
                    {game.gameplayStyle}
                  </span>

                  <a
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#040d4a] hover:bg-[#091878] border border-sky-400/50 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                  >
                    <span>Play Now</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
