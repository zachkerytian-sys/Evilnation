import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Plus,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AchievementItem } from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface AchievementsPageProps {
  achievements: AchievementItem[];
  user: User | null;
  isAdmin: boolean;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

const VALID_IMAGE_URL_REGEX = /^(https:\/\/|\/assets\/aistudio\/).+$/;

export function AchievementsPage({
  achievements,
  user,
  isAdmin,
  onNavigate,
}: AchievementsPageProps) {
  const [selectedCrew, setSelectedCrew] = useState<string>('ALL');
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Admin add form state
  const [title, setTitle] = useState('');
  const [opponentCrew, setOpponentCrew] = useState('');
  const [teamScore, setTeamScore] = useState('');
  const [roundsScore, setRoundsScore] = useState('');
  const [mvpIgn, setMvpIgn] = useState('');
  const [mvpStats, setMvpStats] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const [lineupInput, setLineupInput] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const sortedAchievements = useMemo(
    () => [...achievements].sort((a, b) => a.displayOrder - b.displayOrder),
    [achievements],
  );

  const crewFilters = useMemo(() => {
    const crews = Array.from(
      new Set(sortedAchievements.map((item) => item.opponentCrew.trim().toUpperCase())),
    );
    return ['ALL', ...crews];
  }, [sortedAchievements]);

  const filteredAchievements = useMemo(() => {
    if (selectedCrew === 'ALL') return sortedAchievements;
    return sortedAchievements.filter(
      (item) => item.opponentCrew.trim().toUpperCase() === selectedCrew,
    );
  }, [sortedAchievements, selectedCrew]);

  const uniqueMvpsCount = useMemo(
    () => new Set(sortedAchievements.map((item) => item.mvpIgn.trim().toUpperCase())).size,
    [sortedAchievements],
  );

  const lightboxIndex = useMemo(
    () => filteredAchievements.findIndex((item) => item.id === lightboxId),
    [filteredAchievements, lightboxId],
  );

  const activeLightboxItem =
    lightboxIndex >= 0 ? filteredAchievements[lightboxIndex] : null;

  useEffect(() => {
    if (!activeLightboxItem) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxId(null);
      } else if (e.key === 'ArrowRight' && filteredAchievements.length > 1) {
        const nextIdx = (lightboxIndex + 1) % filteredAchievements.length;
        setLightboxId(filteredAchievements[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredAchievements.length > 1) {
        const prevIdx =
          (lightboxIndex - 1 + filteredAchievements.length) % filteredAchievements.length;
        setLightboxId(filteredAchievements[prevIdx].id);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeLightboxItem, filteredAchievements, lightboxIndex]);

  const handleAddAchievement = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setFormMsg(null);

    const cleanTitle = title.trim().slice(0, 100);
    const cleanCrew = opponentCrew.trim().toUpperCase().slice(0, 40);
    const cleanScore = teamScore.trim().slice(0, 20);
    const cleanRounds = roundsScore.trim().slice(0, 20);
    const cleanMvp = mvpIgn.trim().slice(0, 50);
    const cleanMvpStats = mvpStats.trim().slice(0, 100);
    const cleanDate = matchDate.trim().slice(0, 40);
    const cleanUrl = imageUrl.trim().slice(0, 500);
    const parsedLineup = lineupInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 8)
      .map((s) => s.slice(0, 50));

    if (cleanTitle.length < 2 || cleanCrew.length < 1 || cleanScore.length < 3) {
      setFormMsg({ type: 'err', text: 'Enter match title, opponent crew, and team score.' });
      return;
    }
    if (!VALID_IMAGE_URL_REGEX.test(cleanUrl)) {
      setFormMsg({
        type: 'err',
        text: 'Screenshot URL must start with https:// or /assets/aistudio/.',
      });
      return;
    }
    if (parsedLineup.length < 1) {
      setFormMsg({ type: 'err', text: 'Enter at least 1 player in the Evil Nation lineup.' });
      return;
    }

    const docId = `win-${cleanCrew.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`.slice(
      0,
      80,
    );

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'achievements', docId), {
        title: cleanTitle,
        opponentCrew: cleanCrew,
        teamScore: cleanScore,
        roundsScore: cleanRounds || '3 - 0',
        mvpIgn: cleanMvp || parsedLineup[0],
        mvpStats: cleanMvpStats,
        matchDate: cleanDate || 'Verified Match',
        lineup: parsedLineup,
        imageUrl: cleanUrl,
        displayOrder: sortedAchievements.length + 1,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setTitle('');
      setOpponentCrew('');
      setTeamScore('');
      setRoundsScore('');
      setMvpIgn('');
      setMvpStats('');
      setMatchDate('');
      setLineupInput('');
      setImageUrl('');
      setShowAddForm(false);
      setFormMsg({ type: 'ok', text: `Added "${cleanTitle}" to Evil Nation Achievements.` });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `achievements/${docId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCustom = async (achievementId: string) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'achievements', achievementId));
      if (lightboxId === achievementId) setLightboxId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `achievements/${achievementId}`);
    }
  };

  return (
    <main className="pb-20">
      {/* Header */}
      <section className="border-b border-zinc-800 bg-[#0B0B0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
          <button
            type="button"
            onClick={() => onNavigate('home', 'top')}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Evil Nation HQ
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-mono tracking-wider text-red-500 uppercase mb-2">
                Evil Nation Match Archive
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.02]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Teamfight Achievements &amp; Wins
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 mt-3 max-w-2xl leading-relaxed">
                Verified Evil Nation Fighting Field victories, match MVP performances, and full
                scoreboard screenshots. Click any match card to inspect the full scoreboard.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-zinc-700 bg-[#121216] text-zinc-100 rounded-md hover:border-red-600 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-red-500" />
                  {showAddForm ? 'Close Form' : 'Add Victory Screenshot'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('scrimmage')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
              >
                <CalendarDays className="w-4 h-4" />
                Schedule a Scrimmage
              </button>
            </div>
          </div>

          {/* 4-column Achievement Summary */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-zinc-800/80">
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Recorded Victories</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {sortedAchievements.length} Wins
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Crews Defeated</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {Math.max(crewFilters.length - 1, 0)} Crews
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Top Team Score</p>
              <p className="font-display text-3xl font-bold text-red-500 tabular-nums">
                21 - 13
              </p>
            </div>
            <div className="p-4 rounded-lg border border-zinc-800 bg-[#121216]">
              <p className="text-xs text-zinc-400 mb-1">Match MVPs</p>
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                {uniqueMvpsCount} Players
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-8">
        {formMsg && (
          <div
            className={`flex items-center gap-2 p-3.5 rounded-md border text-xs ${
              formMsg.type === 'ok'
                ? 'bg-emerald-950/50 border-emerald-800/70 text-emerald-300'
                : 'bg-red-950/50 border-red-800/70 text-red-300'
            }`}
          >
            {formMsg.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{formMsg.text}</span>
          </div>
        )}

        {/* Admin Add Victory Form */}
        {isAdmin && showAddForm && (
          <form
            onSubmit={(e) => void handleAddAchievement(e)}
            className="border border-zinc-800 bg-[#121216] rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="font-display text-2xl font-bold text-white">
                Post New Victory Screenshot
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Match Headline</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Teamfight Victory vs CREW"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Opponent Crew</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={opponentCrew}
                  onChange={(e) => setOpponentCrew(e.target.value)}
                  placeholder="ORD"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Team Score</label>
                <input
                  type="text"
                  required
                  maxLength={20}
                  value={teamScore}
                  onChange={(e) => setTeamScore(e.target.value)}
                  placeholder="18 - 15"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Rounds Score</label>
                <input
                  type="text"
                  maxLength={20}
                  value={roundsScore}
                  onChange={(e) => setRoundsScore(e.target.value)}
                  placeholder="3 - 2"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">MVP IGN</label>
                <input
                  type="text"
                  maxLength={50}
                  value={mvpIgn}
                  onChange={(e) => setMvpIgn(e.target.value)}
                  placeholder="EVIL•AK4N3"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">MVP Stats</label>
                <input
                  type="text"
                  maxLength={100}
                  value={mvpStats}
                  onChange={(e) => setMvpStats(e.target.value)}
                  placeholder="6 Kills · 3 Assists · 1379 Damage"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Match Date / Time</label>
                <input
                  type="text"
                  maxLength={40}
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  placeholder="Dec 09 · 19:55"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Screenshot HTTPS URL</label>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-300 mb-1">
                Evil Nation Lineup (comma separated)
              </label>
              <input
                type="text"
                required
                value={lineupInput}
                onChange={(e) => setLineupInput(e.target.value)}
                placeholder="EVIL•AK4N3, EVIL•KNOX, EVIL•DREYY, EVIL•1NEL, EVIL•HYU1"
                className="w-full px-3 py-2 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save Victory Record'}
              </button>
            </div>
          </form>
        )}

        {/* Opponent Crew Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-md overflow-x-auto max-w-full">
            {crewFilters.map((crew) => (
              <button
                key={crew}
                type="button"
                onClick={() => setSelectedCrew(crew)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCrew === crew
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {crew === 'ALL' ? `All Wins (${sortedAchievements.length})` : `vs ${crew}`}
              </button>
            ))}
          </div>

          <span className="font-mono text-xs text-zinc-400 tabular-nums">
            Showing {filteredAchievements.length}{' '}
            {filteredAchievements.length === 1 ? 'Match' : 'Matches'}
          </span>
        </div>

        {/* Victory Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAchievements.map((item) => {
            const isCustomDoc = !item.id.startsWith('win-');
            return (
              <article
                key={item.id}
                className="border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-colors group"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setLightboxId(item.id)}
                    className="relative aspect-video w-full bg-[#0A0A0D] overflow-hidden border-b border-zinc-800 block text-left cursor-pointer"
                  >
                    <img
                      src={item.imageUrl}
                      alt={`${item.title} (${item.teamScore})`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                    <div className="absolute top-3 right-3 p-1.5 rounded bg-black/70 border border-zinc-700 text-zinc-200 opacity-80 group-hover:opacity-100 transition-opacity">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-wider text-red-400">
                          YOU WIN · vs {item.opponentCrew}
                        </p>
                        <p className="font-display text-2xl font-bold text-white tabular-nums leading-none mt-0.5">
                          {item.teamScore}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-zinc-300 tabular-nums bg-black/70 border border-zinc-800 px-2 py-1 rounded">
                        Rounds {item.roundsScore}
                      </span>
                    </div>
                  </button>

                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-xl font-bold text-white tracking-tight">
                          {item.title}
                        </h3>
                        <p className="font-mono text-xs text-zinc-500 mt-0.5">{item.matchDate}</p>
                      </div>
                      {isAdmin && isCustomDoc && (
                        <button
                          type="button"
                          onClick={() => void handleDeleteCustom(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded bg-[#0B0B0E] border border-zinc-800/80">
                      <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold">
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>MVP: {item.mvpIgn}</span>
                      </div>
                      {item.mvpStats && (
                        <p className="text-xs text-zinc-400 mt-1">{item.mvpStats}</p>
                      )}
                    </div>

                    <div>
                      <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 mb-1.5">
                        Evil Nation Lineup
                      </p>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {item.lineup.join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Lightbox Modal */}
      {activeLightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxId(null)}
        >
          <div
            className="relative max-w-6xl w-full bg-[#111115] border border-zinc-800 rounded-lg overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-zinc-800 bg-[#0B0B0E]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display text-xl font-bold text-white">
                  {activeLightboxItem.title}
                </span>
                <span className="font-mono text-xs text-red-400 font-semibold tabular-nums">
                  {activeLightboxItem.teamScore} (Rounds {activeLightboxItem.roundsScore})
                </span>
                <span className="font-mono text-xs text-zinc-500">
                  {activeLightboxItem.matchDate}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setLightboxId(null)}
                aria-label="Close match screenshot"
                className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-black flex items-center justify-center max-h-[72vh]">
              <img
                src={activeLightboxItem.imageUrl}
                alt={`${activeLightboxItem.title} scoreboard`}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto object-contain"
              />

              {filteredAchievements.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx =
                        (lightboxIndex - 1 + filteredAchievements.length) %
                        filteredAchievements.length;
                      setLightboxId(filteredAchievements[prevIdx].id);
                    }}
                    aria-label="Previous match screenshot"
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/75 border border-zinc-700 text-white hover:border-red-600 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (lightboxIndex + 1) % filteredAchievements.length;
                      setLightboxId(filteredAchievements[nextIdx].id);
                    }}
                    aria-label="Next match screenshot"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/75 border border-zinc-700 text-white hover:border-red-600 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-5 py-4 border-t border-zinc-800 bg-[#0B0B0E] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-amber-400 font-semibold">
                  MVP: {activeLightboxItem.mvpIgn}
                </span>
                {activeLightboxItem.mvpStats && (
                  <span className="text-zinc-400 ml-2">({activeLightboxItem.mvpStats})</span>
                )}
              </div>
              <div className="text-zinc-300">
                <span className="text-zinc-500 mr-1.5">Lineup:</span>
                {activeLightboxItem.lineup.join(' · ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
