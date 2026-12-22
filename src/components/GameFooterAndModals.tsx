import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  FileCode2,
  HelpCircle,
  Info,
  Lock,
  Map as MapIcon,
  ShieldAlert,
  X,
} from 'lucide-react';
import { VIBE_MATCHED_GAMES } from './MoreLikeThisSection';

export type FooterModalTab = 'about' | 'guide' | 'html_sitemap' | null;

interface GameFooterAndModalsProps {
  variant?: 'menu' | 'hud';
  onOpenMultiplayer?: () => void;
  onPlaySolo?: () => void;
  onOpenRoleSelect?: () => void;
  onOpenSubModal?: (tab: 'credits' | 'licenses' | 'vip') => void;
  onBeforeOpenModal?: () => void;
}

interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

const SURVIVAL_FAQS: ReadonlyArray<FaqEntry> = [
  {
    id: 'water-rising',
    question: 'How do I stop Secondary or Primary Dam water from overflowing?',
    answer:
      'Keep turbines spinning from the Main Control Console or Dam Tablet, open spillway gates and emergency Level-330 relief valves early, and dispatch maintenance crews to seal structural fractures and underwater leaks before integrity drops.',
  },
  {
    id: 'bio-vision-deep-lake',
    question: 'How do I navigate the Deep Lake trenches and find Aether-Chernobog or Voraxis?',
    answer:
      'Board the Deep Lake Bathyscaphe Sub or use Scuba gear to follow the bioluminescent dive beacons descending from 1,900 ft to 150,000 ft. Toggle Bio-Sonar Vision [V] to sense Aether-Chernobog manually—when Chernobog awakens, Voraxis stirs inside the Primordial Expanse past the Northern Rift Tunnel.',
  },
  {
    id: 'evacuation-sequence',
    question: 'What happens during a Dam Breach or Self-Destruct sequence?',
    answer:
      'Facility sirens and emergency warning strobes activate while primary turbines jam and structural vents open. Follow the glowing Mag-Lift and Harbor beacons immediately to the Evacuation Speed Boats before the breach timer reaches zero.',
  },
  {
    id: 'multiplayer-14',
    question: 'How do 14-player multiplayer servers and MOD FRACTION spawns work?',
    answer:
      'Each multiplayer room hosts up to 14 human players with live authoritative sync and zero AI filler. Choose your division in Role Selection—Dam 1 divisions deploy at the Primary Dam crest, while Dam 2 divisions deploy at the Secondary Dam complex.',
  },
  {
    id: 'vehicles-boats',
    question: 'Which vehicles can be piloted across the twin-dam complex?',
    answer:
      'You can operate Speed Boats on the Secondary Reservoir, Primary Dam, Deep Lake, and Marine Ocean; AH-1Z Cobra Gunships from the East Wing helipads; Bathyscaphe & Explorer Submarines; a 4x4 ATV; maintenance trucks; excavators; and the Cyber-ROV.',
  },
];

export const GameFooterAndModals: React.FC<GameFooterAndModalsProps> = ({
  variant = 'menu',
  onOpenMultiplayer,
  onPlaySolo,
  onOpenRoleSelect,
  onOpenSubModal,
  onBeforeOpenModal,
}) => {
  const [activeModal, setActiveModal] = useState<FooterModalTab>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(SURVIVAL_FAQS[0].id);

  const openModal = (tab: Exclude<FooterModalTab, null>) => {
    onBeforeOpenModal?.();
    setActiveModal(tab);
  };

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeModal]);

  return (
    <>
      {variant === 'hud' ? (
        <footer
          aria-label="Game owner tag and sitemaps"
          className="pointer-events-auto w-full max-w-3xl mx-auto px-3 py-1 rounded-md bg-zinc-950/75 border border-white/10 text-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 leading-tight">
            <span className="inline-flex items-center gap-1 font-mono-num text-[10px] font-bold tracking-[0.14em] text-amber-400 uppercase whitespace-nowrap">
              <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>OWNER-ADITYA, MADE IN INDIA</span>
            </span>
            <span className="text-[10px] text-slate-400 whitespace-nowrap">
              Three.js WebGL Survival Engine
            </span>
          </div>
          <nav
            aria-label="In-game information and sitemaps"
            className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400 leading-tight"
          >
            <button
              type="button"
              onClick={() => openModal('about')}
              className="hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              About the Game
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openModal('guide')}
              className="hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              Survival Guide &amp; FAQ
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openModal('html_sitemap')}
              className="hover:text-white hover:underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              HTML Sitemap
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white hover:underline underline-offset-2 transition-colors whitespace-nowrap"
            >
              XML Sitemap
            </a>
          </nav>
        </footer>
      ) : (
        <footer className="w-full max-w-5xl mx-auto mt-10 pt-7 border-t border-white/10 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-bold tracking-[0.14em] text-amber-400 uppercase">
              <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
              <span>OWNER-ADITYA, MADE IN INDIA</span>
            </span>
            <span className="text-xs text-slate-400">
              Three.js WebGL Survival Engine
            </span>
          </div>

          <nav
            aria-label="Game information and sitemaps"
            className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs sm:text-[13px] text-slate-400"
          >
            <button
              type="button"
              onClick={() => openModal('about')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-0.5"
            >
              About the Game
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openModal('guide')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-0.5"
            >
              Survival Guide &amp; FAQ
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openModal('html_sitemap')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-0.5"
            >
              HTML Sitemap
            </button>
            <span className="text-slate-600 select-none" aria-hidden="true">·</span>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded px-1 py-0.5"
            >
              XML Sitemap
            </a>
          </nav>
        </footer>
      )}

      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveModal(null);
          }}
        >
          <div className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-zinc-950 border border-white/15 rounded-xl p-5 sm:p-6 shadow-2xl text-left">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3.5 mb-5">
              <div className="flex items-center gap-2.5">
                {activeModal === 'about' && <Info className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />}
                {activeModal === 'guide' && <HelpCircle className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />}
                {activeModal === 'html_sitemap' && <MapIcon className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />}
                <h3
                  id="footer-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight"
                >
                  {activeModal === 'about'
                    ? 'About Dam Disaster 2'
                    : activeModal === 'guide'
                    ? 'Survival Guide & FAQ'
                    : 'HTML Sitemap & Directory'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-800/80 border border-white/15 text-xs font-semibold text-zinc-200 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            {activeModal === 'about' && (
              <div className="space-y-5 text-sm text-zinc-300 leading-relaxed">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-amber-300 font-mono-num">
                  <span>OWNER-ADITYA · MADE IN INDIA</span>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-slate-300">Three.js WebGL Survival Engine</span>
                </div>

                <p className="text-zinc-200 text-base">
                  <strong className="text-white">Dam Disaster 2</strong> is a real-time 3D hydrodynamic survival and crisis-command simulation set across an interconnected twin-dam mountain complex, deep abyssal trenches, a coastal marine ocean, and subterranean titan sanctuaries.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-white">Twin-Dam Hydro Physics</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Operate 5 Primary Dam turbines (PT-1..5), Secondary Dam radial spillway gates, Morning Glory 29m suction conduits, and Level-330 emergency overflow galleries under live head-pressure math.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-white">14-Player Networked Operations</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Host or join 14-player human-only multiplayer rooms across Engineers, Security, Operators, Raiders, Oil Raiders, Special Raiders, and Admin Command spawned at Dam 1 or Dam 2.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-white">Multi-Domain Vehicle Fleet</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Deploy in 4 Speed Boats, twin AH-1Z Cobra Gunships, Bathyscaphe and Abyss submarines, 4×4 utility ATVs, heavy maintenance trucks, and remote Cyber-ROVs.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-white">Abyssal Ecosystems &amp; Titans</h4>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Track 40+ aquatic species, Tiamat-Prime, hidden Hadal Sovereign Aether-Chernobog (1,900–150,000 ft), and Voraxis — The Cataclysmic Apex inside the Primordial Expanse.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeModal === 'guide' && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-zinc-900/80 border border-white/10 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Essential Keybindings &amp; Field Survival</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-zinc-300 font-mono-num">
                    <div>WASD / Arrows — Move, Swim &amp; Pilot</div>
                    <div>E — Actuate Console, Enter Vehicle &amp; Repair</div>
                    <div>V — Bio-Sonar Vision (Deep Lake Tracking)</div>
                    <div>T / Tab — Open Hydro SCADA Tablet</div>
                    <div>1–6 — Equip Wrench, Weapon &amp; Tools</div>
                    <div>Esc — Exit Modal, CCTV, ROV or Boat</div>
                  </div>
                </div>

                <div className="divide-y divide-white/10 border border-white/10 rounded-lg overflow-hidden">
                  {SURVIVAL_FAQS.map((item) => {
                    const isOpen = openFaqId === item.id;
                    return (
                      <div key={item.id} className="bg-zinc-900/40">
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                          aria-expanded={isOpen}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left text-sm font-semibold text-white hover:bg-zinc-900/80 transition-colors cursor-pointer"
                        >
                          <span>{item.question}</span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                        {isOpen && (
                          <div className="px-4 pb-4 text-xs sm:text-sm text-zinc-300 leading-relaxed">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeModal === 'html_sitemap' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-bold text-sky-300 flex items-center gap-2">
                    <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Primary Operations &amp; Lobby</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-300">
                    {onOpenMultiplayer && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onOpenMultiplayer();
                          }}
                          className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          14-Player Multiplayer &amp; Server Browser
                        </button>
                      </li>
                    )}
                    {onPlaySolo && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onPlaySolo();
                          }}
                          className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          Solo Operation &amp; 8 Disaster Modes
                        </button>
                      </li>
                    )}
                    {onOpenRoleSelect && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onOpenRoleSelect();
                          }}
                          className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          Role Selection (MOD FRACTION · Dam 1 &amp; Dam 2)
                        </button>
                      </li>
                    )}
                    {onOpenSubModal && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onOpenSubModal('credits');
                          }}
                          className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          Game Credits &amp; Architecture
                        </button>
                      </li>
                    )}
                    {onOpenSubModal && (
                      <li>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal(null);
                            onOpenSubModal('licenses');
                          }}
                          className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                        >
                          Engine &amp; Third-Party Licenses
                        </button>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h4 className="font-display text-sm font-bold text-amber-300 flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Guides, Sitemaps &amp; Related Worlds</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm text-zinc-300">
                    <li>
                      <button
                        type="button"
                        onClick={() => setActiveModal('about')}
                        className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                      >
                        About Dam Disaster 2 (Owner: Aditya)
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setActiveModal('guide')}
                        className="hover:text-white hover:underline underline-offset-4 cursor-pointer text-left"
                      >
                        Survival Guide, Deep Lake Diving &amp; FAQ
                      </button>
                    </li>
                    <li>
                      <a
                        href="/sitemap.xml"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:text-white hover:underline underline-offset-4"
                      >
                        <span>XML Sitemap (/sitemap.xml)</span>
                        <ExternalLink className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                      </a>
                    </li>
                    {VIBE_MATCHED_GAMES.map((game) => (
                      <li key={game.id}>
                        <a
                          href={game.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 hover:text-white hover:underline underline-offset-4"
                        >
                          <span>{game.title} — {game.gameplayStyle}</span>
                          <ExternalLink className="w-3 h-3 text-zinc-500" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
