import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Search,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  DIVISION_LEADERS,
  EVIL_NATION_LOGO,
  HERO_DEMON_IMAGE,
  LEADERSHIP,
  MODERATORS,
  type AchievementItem,
  type MajorSponsorItem,
  type TeamfightSquadItem,
} from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface ClanSectionsProps {
  rosters: TeamfightSquadItem[];
  sponsors: MajorSponsorItem[];
  achievements: AchievementItem[];
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

type RosterFilter = 'all' | 'pools' | 'superteam' | 'mainteam' | 'teams' | 'sub';

export function ClanSections({
  rosters,
  sponsors,
  achievements,
  onNavigate,
}: ClanSectionsProps) {
  const [activeHeroSlide, setActiveHeroSlide] = useState<0 | 1>(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [playerSearch, setPlayerSearch] = useState('');

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setActiveHeroSlide((prev) => (prev === 0 ? 1 : 0));
    }, 3800);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  // Enforce strict exclusion of EVIL NONE on UI render
  const activeSponsors = useMemo(
    () =>
      sponsors
        .filter((s) => s.isActive && s.name.trim().toUpperCase() !== 'EVIL NONE')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [sponsors],
  );

  const sortedRosters = useMemo(
    () => [...rosters].sort((a, b) => a.displayOrder - b.displayOrder),
    [rosters],
  );

  const totalUniquePlayers = useMemo(() => {
    const boys = sortedRosters.find((r) => r.id === 'pool-boys')?.players.length ?? 22;
    const girls = sortedRosters.find((r) => r.id === 'pool-girls')?.players.length ?? 7;
    return boys + girls;
  }, [sortedRosters]);

  const activeSquadsCount = useMemo(
    () => sortedRosters.filter((r) => r.category === 'squad').length,
    [sortedRosters],
  );

  const filteredRosters = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return sortedRosters
      .filter((squad) => {
        if (rosterFilter === 'pools') return squad.category === 'pool';
        if (rosterFilter === 'superteam') return squad.id === 'superteam';
        if (rosterFilter === 'mainteam')
          return squad.id === 'mainteam-boys' || squad.id === 'mainteam-girls';
        if (rosterFilter === 'teams') return squad.id === 'team-1' || squad.id === 'team-2';
        if (rosterFilter === 'sub') return squad.id === 'sub-team';
        return true;
      })
      .map((squad) => {
        if (!q) return squad;
        const matchingPlayers = squad.players.filter((p) => p.toLowerCase().includes(q));
        const nameMatches = squad.squadName.toLowerCase().includes(q);
        return {
          ...squad,
          players: nameMatches ? squad.players : matchingPlayers,
        };
      })
      .filter((squad) => !q || squad.players.length > 0);
  }, [sortedRosters, rosterFilter, playerSearch]);

  const squadLineups = filteredRosters.filter((r) => r.category === 'squad');
  const playerPools = filteredRosters.filter((r) => r.category === 'pool');

  return (
    <main id="top" className="pb-20">
      {/* Hero Section */}
      <section className="relative border-b border-zinc-800 bg-[#0B0B0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-mono tracking-wider text-red-500 uppercase mb-4">
                  Evil Nation · Official Clan Command
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-white leading-[1.02] mb-5"
                  style={{ fontSize: 'clamp(2.5rem, 4.5vw, 4.25rem)', textWrap: 'balance' }}
                >
                  Built for Competitive Fighting Field Teamfights
                </h1>
                <p className="text-base text-zinc-300 leading-relaxed max-w-xl mb-8">
                  Unified leadership, disciplined squad lineups, and verified 6-game scrimmage
                  scheduling under EVIL•CLAIR and Evil Nation moderators.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('join')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Join Crew
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('scrimmage')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-zinc-100 border border-zinc-700 rounded-md hover:border-red-600 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4 text-red-500" />
                  Schedule a Scrimmage
                </button>
                <a
                  href="#teamfight"
                  className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  View Teamfight Rosters
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div
                onMouseEnter={() => setHeroPaused(true)}
                onMouseLeave={() => setHeroPaused(false)}
                className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-lg overflow-hidden border border-zinc-800 bg-[#0D0A0C]"
              >
                {/* Slide 0: Official Evil Nation Crest Logo */}
                <div
                  className={`absolute inset-0 flex items-center justify-center p-8 transition-all duration-1000 ease-in-out ${
                    activeHeroSlide === 0
                      ? 'opacity-100 scale-100'
                      : 'opacity-0 scale-95 pointer-events-none'
                  }`}
                >
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.22),rgba(13,10,12,0.96)_70%)] pointer-events-none" />
                  <img
                    src={EVIL_NATION_LOGO}
                    alt="Evil Nation official crest logo"
                    referrerPolicy="no-referrer"
                    className="relative z-10 w-52 h-52 sm:w-64 sm:h-64 object-contain drop-shadow-[0_18px_42px_rgba(220,38,38,0.35)]"
                  />
                </div>

                {/* Slide 1: Evil Nation Demon Warrior Artwork */}
                <div
                  className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
                    activeHeroSlide === 1
                      ? 'opacity-100 scale-100'
                      : 'opacity-0 scale-105 pointer-events-none'
                  }`}
                >
                  <img
                    src={HERO_DEMON_IMAGE}
                    alt="Evil Nation warrior artwork"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-right sm:object-center"
                  />
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent pointer-events-none" />

                <div className="absolute bottom-4 left-5 right-5 z-20 flex items-center justify-between gap-4 text-xs text-zinc-300">
                  <div>
                    <span className="font-medium text-white">Fighting Field Division</span>
                    <span className="hidden sm:inline font-mono tabular-nums text-zinc-400 ml-2.5">
                      Forgotten · Wheat · Old Town
                    </span>
                  </div>

                  <div className="flex items-center gap-2" role="tablist" aria-label="Homepage hero visual">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeHeroSlide === 0}
                      aria-label="Show Evil Nation logo"
                      onClick={() => setActiveHeroSlide(0)}
                      className={`h-1.5 rounded-sm transition-all cursor-pointer ${
                        activeHeroSlide === 0
                          ? 'w-8 bg-red-600'
                          : 'w-4 bg-zinc-600 hover:bg-zinc-400'
                      }`}
                    />
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeHeroSlide === 1}
                      aria-label="Show Evil Nation warrior art"
                      onClick={() => setActiveHeroSlide(1)}
                      className={`h-1.5 rounded-sm transition-all cursor-pointer ${
                        activeHeroSlide === 1
                          ? 'w-8 bg-red-600'
                          : 'w-4 bg-zinc-600 hover:bg-zinc-400'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Tactical Summary Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-zinc-800/80">
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Teamfight Pool</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {totalUniquePlayers} Players
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Active Squads</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {activeSquadsCount} Lineups
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Official Map Pool</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                3 Fighting Field
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Scrimmage Format</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                6 Games Total
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section id="leadership" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Leadership
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Executive command and infrastructure leads of Evil Nation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {LEADERSHIP.map((leader) => (
            <div
              key={leader.id}
              className="border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-colors"
            >
              <div className="relative aspect-[4/5] w-full bg-[#0C0C0F] overflow-hidden border-b border-zinc-800/80">
                {leader.photoUrl ? (
                  <img
                    src={leader.photoUrl}
                    alt={`${leader.ign} portrait`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#17171D] via-[#101014] to-[#0A0A0D] p-6">
                    <img
                      src={EVIL_NATION_LOGO}
                      alt="Evil Nation emblem"
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 object-contain opacity-85"
                    />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-red-400 font-medium mb-1.5">{leader.title}</p>
                  <h3 className="font-display text-2xl font-bold text-white tracking-tight mb-2">
                    {leader.ign}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed mb-5">{leader.roleDetail}</p>
                </div>
                <a
                  href={leader.fbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between w-full px-4 py-2.5 text-xs font-semibold text-zinc-100 border border-zinc-800 rounded-md hover:border-red-600/70 hover:text-white transition-colors"
                >
                  <span>Facebook Profile</span>
                  <ExternalLink className="w-3.5 h-3.5 text-red-500" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Division Leaders */}
      <section id="divisions" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="mb-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Division Leaders
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Assigned officers overseeing squad readiness, discipline, and daily coordination.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {DIVISION_LEADERS.map((officer) => (
            <div
              key={officer.id}
              className="border border-zinc-800 bg-[#121216] rounded-lg px-5 py-4 flex items-center justify-between"
            >
              <div>
                <p className="text-xs text-zinc-400 mb-0.5">{officer.division}</p>
                <h3 className="font-display text-xl font-bold text-white tracking-tight">
                  {officer.ign}
                </h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Moderators */}
      <section id="moderators" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="mb-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Moderators
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Community moderation, rule compliance, and direct member support.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {MODERATORS.map((mod) => (
            <div
              key={mod.id}
              className="border border-zinc-800 bg-[#121216] rounded-lg p-5 flex flex-col justify-between"
            >
              <div>
                <p className="text-xs text-zinc-400 mb-2">Moderator</p>
                <h3 className="font-display text-2xl font-bold text-white tracking-tight mb-1.5">
                  {mod.ign}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{mod.scope}</p>
              </div>
              {mod.fbUrl && (
                <a
                  href={mod.fbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors"
                >
                  <span>Contact via Facebook</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Major Sponsors — Positioned directly below Moderators, EVIL NONE removed */}
      <section id="sponsors" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Major Sponsors
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Official backers supporting Evil Nation competitive operations and tournaments.
            </p>
          </div>
        </div>

        {activeSponsors.length === 0 ? (
          <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6 text-sm text-zinc-400">
            No active sponsors listed right now. Admins can add sponsors from the Admin Console.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {activeSponsors.map((sponsor) => (
              <div
                key={sponsor.id}
                className="border border-zinc-800 bg-[#121216] rounded-lg p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                    <span>{sponsor.tier}</span>
                    <span className="text-red-500 font-medium">Active Partner</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white tracking-tight mb-2">
                    {sponsor.name}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{sponsor.description}</p>
                </div>
                {sponsor.link && (
                  <a
                    href={sponsor.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-zinc-200 hover:text-white transition-colors"
                  >
                    <span>Visit Sponsor Page</span>
                    <ExternalLink className="w-3.5 h-3.5 text-red-500" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Teamfight Players & Squads (Updated from screenshot; Custom Team 1 & 2 removed) */}
      <section id="teamfight" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Teamfight Players & Squads
            </h2>
            <div className="flex flex-wrap items-center gap-4 mt-1">
              <p className="text-sm text-zinc-400">
                Official Evil Nation Teamfight roster pools and active competitive lineups.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Founder → Players Gallery</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Search player IGN..."
                aria-label="Search Teamfight player IGN"
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm bg-[#121216] border border-zinc-800 rounded-md text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-md overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'superteam', label: 'Superteam' },
                  { id: 'mainteam', label: 'Mainteam' },
                  { id: 'teams', label: 'Team 1 & 2' },
                  { id: 'sub', label: 'Sub Team' },
                  { id: 'pools', label: 'Player Pools' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRosterFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    rosterFilter === tab.id
                      ? 'bg-red-600 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredRosters.length === 0 ? (
          <div className="border border-zinc-800 bg-[#121216] rounded-lg p-8 text-center text-sm text-zinc-400">
            No Teamfight players match &ldquo;{playerSearch}&rdquo;.
          </div>
        ) : (
          <div className="space-y-10">
            {/* Active Lineups */}
            {squadLineups.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-bold text-zinc-200 tracking-wide uppercase">
                    Active Squad Lineups
                  </h3>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    {squadLineups.length} {squadLineups.length === 1 ? 'Squad' : 'Squads'}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {squadLineups.map((squad) => (
                    <div
                      key={squad.id}
                      className="border border-zinc-800 bg-[#121216] rounded-lg p-5"
                    >
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-zinc-800/80">
                        <h4 className="font-display text-xl font-bold text-white tracking-tight">
                          {squad.squadName}
                        </h4>
                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                          {squad.players.length}{' '}
                          {squad.players.length === 1 ? 'Player' : 'Players'}
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {squad.players.map((player) => (
                          <li
                            key={`${squad.id}-${player}`}
                            className="flex items-center justify-between text-sm py-1.5 px-2.5 rounded bg-[#0C0C0F] border border-zinc-800/60"
                          >
                            <span className="font-medium text-zinc-100">{player}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Full Boys & Girls Teamfight Player Pools */}
            {playerPools.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-xl font-bold text-zinc-200 tracking-wide uppercase">
                    Teamfight Players Pool
                  </h3>
                  <span className="text-xs text-zinc-400 tabular-nums">
                    Boys &amp; Girls Roster
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {playerPools.map((pool) => (
                    <div
                      key={pool.id}
                      className={`border border-zinc-800 bg-[#121216] rounded-lg p-5 ${
                        pool.id === 'pool-boys' ? 'lg:col-span-2' : 'lg:col-span-1'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-3 mb-4 border-b border-zinc-800/80">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-red-500" />
                          <h4 className="font-display text-xl font-bold text-white tracking-tight">
                            {pool.squadName}
                          </h4>
                        </div>
                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                          {pool.players.length} Players
                        </span>
                      </div>
                      <div
                        className={`grid gap-2 ${
                          pool.id === 'pool-boys'
                            ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'
                            : 'grid-cols-1'
                        }`}
                      >
                        {pool.players.map((player) => (
                          <div
                            key={`${pool.id}-${player}`}
                            className="flex items-center px-3 py-2 rounded bg-[#0C0C0F] border border-zinc-800/60 text-sm"
                          >
                            <span className="font-medium text-zinc-100 truncate">
                              {player}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Teamfight Achievements Highlight */}
      <section id="achievements-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Recent Teamfight Achievements
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Verified match victory screenshots and MVP performances from Evil Nation squads.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('achievements')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Trophy className="w-3.5 h-3.5" />
            View All {achievements.length} Victories
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...achievements]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .slice(0, 3)
            .map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => onNavigate('achievements')}
                className="border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden text-left hover:border-red-600/70 transition-colors group cursor-pointer"
              >
                <div className="relative aspect-video bg-[#0A0A0D] overflow-hidden border-b border-zinc-800">
                  <img
                    src={win.imageUrl}
                    alt={`${win.title} (${win.teamScore})`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div>
                      <p className="font-mono text-[11px] text-red-400 uppercase">
                        WIN · vs {win.opponentCrew}
                      </p>
                      <p className="font-display text-2xl font-bold text-white tabular-nums leading-none">
                        {win.teamScore}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-zinc-300 bg-black/70 border border-zinc-800 px-2 py-1 rounded">
                      Rounds {win.roundsScore}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <p className="font-display text-lg font-bold text-white">{win.title}</p>
                  <p className="text-xs text-amber-400 font-medium mt-1">MVP: {win.mvpIgn}</p>
                </div>
              </button>
            ))}
        </div>
      </section>

      {/* Contact Support */}
      <section id="support" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-2">
                Contact Support
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed mb-5">
                For recruitment inquiries, roster verification, or scrimmage coordination, reach
                our official clan support directly on Facebook.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('join')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Join Evil Nation Crew
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('scrimmage')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-zinc-700 text-zinc-100 rounded-md hover:border-red-600 hover:text-white transition-colors cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4 text-red-500" />
                  Open Scrimmage Schedule
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-zinc-800 bg-[#0C0C0F] rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-red-500 font-medium mb-1">Official Contact Support</p>
                  <h3 className="font-display text-2xl font-bold text-white mb-1">EVIL•SAI</h3>
                  <p className="text-xs text-zinc-400 mb-4">
                    Clan Moderator &amp; Member Support Desk
                  </p>
                </div>
                <a
                  href="https://www.facebook.com/jhosent.camonias"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between w-full px-3.5 py-2 text-xs font-semibold text-white bg-zinc-900 border border-zinc-700 rounded-md hover:border-red-600 transition-colors"
                >
                  <span>Message EVIL•SAI on Facebook</span>
                  <ExternalLink className="w-3.5 h-3.5 text-red-500" />
                </a>
              </div>

              <div className="border border-zinc-800 bg-[#0C0C0F] rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-zinc-400 font-medium mb-1">Clan Boss &amp; Scrims</p>
                  <h3 className="font-display text-2xl font-bold text-white mb-1">Boss Boyoy</h3>
                  <p className="text-xs text-zinc-400 mb-4">
                    EVIL•BOSS · Final Scrimmage Authority
                  </p>
                </div>
                <a
                  href="https://www.facebook.com/BossBoyoy18"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between w-full px-3.5 py-2 text-xs font-semibold text-white bg-zinc-900 border border-zinc-700 rounded-md hover:border-red-600 transition-colors"
                >
                  <span>Message Boss Boyoy on Facebook</span>
                  <ExternalLink className="w-3.5 h-3.5 text-red-500" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
