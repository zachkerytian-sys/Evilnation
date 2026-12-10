import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAILS,
  DEFAULT_MAJOR_SPONSORS,
  OFFICIAL_TEAMFIGHT_ROSTERS,
  type CrewApplicationItem,
  type MajorSponsorItem,
  type ScrimmageScheduleItem,
  type TeamfightSquadItem,
} from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface AdminConsolePageProps {
  user: User | null;
  isAdmin: boolean;
  scrimmages: ScrimmageScheduleItem[];
  applications: CrewApplicationItem[];
  rosters: TeamfightSquadItem[];
  sponsors: MajorSponsorItem[];
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

type AdminTab = 'scrimmages' | 'applications' | 'rosters' | 'sponsors' | 'access';

export function AdminConsolePage({
  user,
  isAdmin,
  scrimmages,
  applications,
  rosters,
  sponsors,
  onSignIn,
  onSignOut,
  onNavigate,
}: AdminConsolePageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('scrimmages');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Roster editor state
  const [newPlayerBySquad, setNewPlayerBySquad] = useState<Record<string, string>>({});

  // Sponsor form state
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorTier, setSponsorTier] = useState('Major Sponsor');
  const [sponsorDesc, setSponsorDesc] = useState('');
  const [sponsorLink, setSponsorLink] = useState('');

  const handleSeedRosters = async () => {
    if (!user || !isAdmin) return;
    setBusyKey('seed-rosters');
    setFeedback(null);
    try {
      const batch = writeBatch(db);
      for (const squad of OFFICIAL_TEAMFIGHT_ROSTERS) {
        batch.set(doc(db, 'teamfightRosters', squad.id), {
          squadName: squad.squadName,
          category: squad.category,
          displayOrder: squad.displayOrder,
          players: squad.players,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setFeedback({ type: 'ok', msg: 'Official screenshot Teamfight rosters synced to Firestore.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'teamfightRosters');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSeedSponsors = async () => {
    if (!user || !isAdmin) return;
    setBusyKey('seed-sponsors');
    setFeedback(null);
    try {
      const batch = writeBatch(db);
      for (const sponsor of DEFAULT_MAJOR_SPONSORS) {
        batch.set(doc(db, 'sponsors', sponsor.id), {
          name: sponsor.name,
          tier: sponsor.tier,
          description: sponsor.description,
          link: sponsor.link,
          displayOrder: sponsor.displayOrder,
          isActive: true,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      setFeedback({ type: 'ok', msg: 'Active Major Sponsors initialized in Firestore (EVIL NONE excluded).' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sponsors');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddPlayerToSquad = async (squad: TeamfightSquadItem) => {
    if (!user || !isAdmin) return;
    const raw = (newPlayerBySquad[squad.id] || '').trim().slice(0, 50);
    if (!raw) return;
    if (squad.players.length >= 100) {
      setFeedback({ type: 'err', msg: `${squad.squadName} has reached the 100-player limit.` });
      return;
    }

    setBusyKey(`add-${squad.id}`);
    setFeedback(null);
    try {
      const updatedPlayers = [...squad.players, raw];
      await setDoc(doc(db, 'teamfightRosters', squad.id), {
        squadName: squad.squadName,
        category: squad.category,
        displayOrder: squad.displayOrder,
        players: updatedPlayers,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setNewPlayerBySquad((prev) => ({ ...prev, [squad.id]: '' }));
      setFeedback({ type: 'ok', msg: `Added ${raw} to ${squad.squadName}.` });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teamfightRosters/${squad.id}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleRemovePlayerFromSquad = async (squad: TeamfightSquadItem, indexToRemove: number) => {
    if (!user || !isAdmin) return;
    setBusyKey(`rm-${squad.id}-${indexToRemove}`);
    setFeedback(null);
    try {
      const updatedPlayers = squad.players.filter((_, idx) => idx !== indexToRemove);
      await setDoc(doc(db, 'teamfightRosters', squad.id), {
        squadName: squad.squadName,
        category: squad.category,
        displayOrder: squad.displayOrder,
        players: updatedPlayers,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setFeedback({ type: 'ok', msg: `Updated ${squad.squadName} roster.` });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `teamfightRosters/${squad.id}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddSponsor = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const cleanName = sponsorName.trim().slice(0, 60);
    const cleanTier = sponsorTier.trim().slice(0, 40) || 'Major Sponsor';
    const cleanDesc = sponsorDesc.trim().slice(0, 200);
    const cleanLink = sponsorLink.trim().slice(0, 220);

    if (cleanName.length < 2) {
      setFeedback({ type: 'err', msg: 'Sponsor name must be at least 2 characters.' });
      return;
    }
    if (cleanName.toUpperCase() === 'EVIL NONE') {
      setFeedback({ type: 'err', msg: 'EVIL NONE is permanently removed and cannot be added.' });
      return;
    }

    const slugId =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 60) || `sponsor-${Date.now()}`;

    setBusyKey('add-sponsor');
    setFeedback(null);
    try {
      await setDoc(doc(db, 'sponsors', slugId), {
        name: cleanName,
        tier: cleanTier,
        description: cleanDesc,
        link: cleanLink,
        displayOrder: sponsors.length + 1,
        isActive: true,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setSponsorName('');
      setSponsorDesc('');
      setSponsorLink('');
      setFeedback({ type: 'ok', msg: `Added Major Sponsor "${cleanName}".` });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `sponsors/${slugId}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteSponsor = async (sponsorId: string) => {
    if (!user || !isAdmin) return;
    setBusyKey(`del-sponsor-${sponsorId}`);
    try {
      await deleteDoc(doc(db, 'sponsors', sponsorId));
      setFeedback({ type: 'ok', msg: 'Sponsor removed.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `sponsors/${sponsorId}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleScrimStatus = async (
    id: string,
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled',
  ) => {
    setBusyKey(`scrim-${id}`);
    try {
      await updateDoc(doc(db, 'scrimmages', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `scrimmages/${id}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteScrim = async (id: string) => {
    setBusyKey(`del-scrim-${id}`);
    try {
      await deleteDoc(doc(db, 'scrimmages', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `scrimmages/${id}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleApplicationStatus = async (
    app: CrewApplicationItem,
    status: 'pending' | 'accepted' | 'declined',
  ) => {
    if (!user || !isAdmin) return;
    setBusyKey(`app-${app.id}`);
    setFeedback(null);
    try {
      if (status === 'accepted') {
        const targetPoolId = app.gender === 'Female' ? 'pool-girls' : 'pool-boys';
        const fallbackSquad = OFFICIAL_TEAMFIGHT_ROSTERS.find((r) => r.id === targetPoolId)!;
        const targetSquad = rosters.find((r) => r.id === targetPoolId) ?? fallbackSquad;

        const cleanIgn = app.ign.trim().slice(0, 50);
        const alreadyInRoster = targetSquad.players.some(
          (p) => p.trim().toLowerCase() === cleanIgn.toLowerCase(),
        );

        const batch = writeBatch(db);
        batch.update(doc(db, 'crewApplications', app.id), {
          status: 'accepted',
          updatedAt: serverTimestamp(),
        });

        if (!alreadyInRoster && targetSquad.players.length < 100) {
          batch.set(doc(db, 'teamfightRosters', targetPoolId), {
            squadName: targetSquad.squadName,
            category: targetSquad.category,
            displayOrder: targetSquad.displayOrder,
            players: [...targetSquad.players, cleanIgn],
            updatedByUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }

        await batch.commit();
        setFeedback({
          type: 'ok',
          msg: alreadyInRoster
            ? `Accepted ${cleanIgn} (${cleanIgn} is already listed in ${targetSquad.squadName}).`
            : `Accepted ${cleanIgn} and automatically added to ${targetSquad.squadName}.`,
        });
      } else {
        await updateDoc(doc(db, 'crewApplications', app.id), {
          status,
          updatedAt: serverTimestamp(),
        });
        setFeedback({ type: 'ok', msg: `Application for ${app.ign} marked as ${status}.` });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `crewApplications/${app.id}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteApplication = async (id: string) => {
    setBusyKey(`del-app-${id}`);
    setFeedback(null);
    try {
      await deleteDoc(doc(db, 'crewApplications', id));
      setFeedback({ type: 'ok', msg: 'Crew application deleted.' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `crewApplications/${id}`);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <main className="pb-20">
      <section className="border-b border-zinc-800 bg-[#0B0B0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10">
          <button
            type="button"
            onClick={() => onNavigate('home', 'top')}
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors mb-6 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Evil Nation HQ
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono tracking-wider text-red-500 uppercase mb-2">
                Evil Nation Access Control
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                Admin Command Console
              </h1>
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-xs text-zinc-400 truncate max-w-[220px]">
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-zinc-700 text-zinc-200 rounded-md hover:border-zinc-500 hover:text-white transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {!user ? (
          <div className="border border-zinc-800 bg-[#121216] rounded-lg p-8 max-w-xl">
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              Sign In Required
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed mb-6">
              Sign in with one of the authorized Evil Nation admin Google accounts to manage
              scrimmage approvals, Teamfight rosters, and Major Sponsors.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="border border-zinc-800 bg-[#121216] rounded-lg p-8 max-w-xl">
            <div className="flex items-center gap-2.5 text-amber-400 mb-3">
              <AlertCircle className="w-5 h-5" />
              <h2 className="font-display text-2xl font-bold text-white">
                Standard Member Account
              </h2>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed mb-6">
              Signed in as <strong className="text-zinc-200">{user.email}</strong>. This account
              can submit and manage its own pending scrimmage requests, while full Admin Console
              controls are restricted to Evil Nation administrators.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('scrimmage')}
              className="px-5 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
            >
              Go to Scrimmage Schedule
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Admin Tab Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-md overflow-x-auto">
                {(
                  [
                    { id: 'scrimmages', label: `Scrimmages (${scrimmages.length})` },
                    { id: 'applications', label: `Crew Applications (${applications.length})` },
                    { id: 'rosters', label: 'Teamfight Rosters' },
                    { id: 'sponsors', label: 'Major Sponsors' },
                    { id: 'access', label: 'Admin Access List' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('gallery')}
                  className="px-3.5 py-2 text-xs font-semibold border border-zinc-700 text-zinc-200 rounded-md hover:border-red-600 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Edit Gallery Portraits
                </button>
                <div className="inline-flex items-center gap-2 text-xs text-emerald-400 font-medium whitespace-nowrap shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                  Verified Evil Nation Admin
                </div>
              </div>
            </div>

            {feedback && (
              <div
                className={`flex items-center gap-2 p-3.5 rounded-md border text-xs ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-950/50 border-emerald-800/70 text-emerald-300'
                    : 'bg-red-950/50 border-red-800/70 text-red-300'
                }`}
              >
                {feedback.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.msg}</span>
              </div>
            )}

            {/* Tab 1: Scrimmages */}
            {activeTab === 'scrimmages' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-white">
                    Scrimmage Queue &amp; Approvals
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('scrimmage')}
                    className="px-3.5 py-2 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
                  >
                    New Scrimmage Form
                  </button>
                </div>

                {scrimmages.length === 0 ? (
                  <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6 text-sm text-zinc-400">
                    No scrimmages recorded yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {scrimmages.map((s) => (
                      <div
                        key={s.id}
                        className="border border-zinc-800 bg-[#121216] rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                            <span className="font-mono tabular-nums">
                              {s.scheduleDate} · {s.scheduleTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize font-semibold text-zinc-200">
                              {s.status}
                            </span>
                          </div>
                          <p className="font-display text-xl font-bold text-white">
                            {s.crew} — {s.contactPersonName}
                          </p>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            Lineup: {s.lineup.join(', ')}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={busyKey === `scrim-${s.id}`}
                            onClick={() => void handleScrimStatus(s.id, 'confirmed')}
                            className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `scrim-${s.id}`}
                            onClick={() => void handleScrimStatus(s.id, 'completed')}
                            className="px-3 py-1.5 text-xs font-semibold bg-zinc-700 text-white rounded hover:bg-zinc-600 disabled:opacity-50 cursor-pointer"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `scrim-${s.id}`}
                            onClick={() => void handleScrimStatus(s.id, 'cancelled')}
                            className="px-3 py-1.5 text-xs font-semibold border border-zinc-700 text-zinc-300 rounded hover:text-white disabled:opacity-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `del-scrim-${s.id}`}
                            onClick={() => void handleDeleteScrim(s.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Crew Applications */}
            {activeTab === 'applications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-white">
                    Join Crew Recruitment Applications
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('join')}
                    className="px-3.5 py-2 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
                  >
                    View Join Crew Page
                  </button>
                </div>

                {applications.length === 0 ? (
                  <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6 text-sm text-zinc-400">
                    No Join Crew applications submitted yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {applications.map((app) => (
                      <div
                        key={app.id}
                        className="border border-zinc-800 bg-[#121216] rounded-lg p-5 space-y-3"
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mb-1">
                              <span className="font-mono">ID: {app.playerId}</span>
                              <span aria-hidden="true">·</span>
                              <span>{app.rank}</span>
                              <span aria-hidden="true">·</span>
                              <span>LVL {app.accountLevel}</span>
                              <span aria-hidden="true">·</span>
                              <span>Age {app.age}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-zinc-200">{app.gender}</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize font-semibold text-zinc-200">
                                {app.status}
                              </span>
                            </div>
                            <h3 className="font-display text-2xl font-bold text-white">
                              {app.ign}
                            </h3>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Roster target:{' '}
                              <span className="text-zinc-200 font-medium">
                                {app.gender === 'Female'
                                  ? 'TEAMFIGHT PLAYERS — GIRLS'
                                  : 'TEAMFIGHT PLAYERS — BOYS'}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={busyKey === `app-${app.id}`}
                              onClick={() => void handleApplicationStatus(app, 'accepted')}
                              className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              {app.status === 'accepted'
                                ? 'Accepted · Sync Roster'
                                : 'Accept & Add to Roster'}
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `app-${app.id}`}
                              onClick={() => void handleApplicationStatus(app, 'declined')}
                              className="px-3 py-1.5 text-xs font-semibold border border-zinc-700 text-zinc-300 rounded hover:text-white disabled:opacity-50 cursor-pointer"
                            >
                              Decline
                            </button>
                            <button
                              type="button"
                              disabled={busyKey === `del-app-${app.id}`}
                              onClick={() => void handleDeleteApplication(app.id)}
                              aria-label={`Delete application from ${app.ign}`}
                              className="px-2.5 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-zinc-800/80 text-xs">
                          <div>
                            <p className="text-zinc-500">Playstyle</p>
                            <p className="text-zinc-200 font-semibold">{app.playstyle}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Availability</p>
                            <p className="text-zinc-200 font-semibold">{app.availability}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Former Crew</p>
                            <p className="text-zinc-200 font-semibold">{app.formerCrew || 'None'}</p>
                          </div>
                          <div>
                            <p className="text-zinc-500">Facebook</p>
                            <a
                              href={app.facebookLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-medium"
                            >
                              <span>Profile</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
                          <span>
                            Discord:{' '}
                            <strong className="text-zinc-200">
                              {app.hasDiscord ? 'YES' : 'NO'}
                            </strong>
                          </span>
                          <span>
                            With Mic:{' '}
                            <strong className="text-zinc-200">
                              {app.withMic ? 'YES' : 'NO'}
                            </strong>
                          </span>
                          <span>
                            Violations:{' '}
                            <strong className={app.accountViolations ? 'text-red-400' : 'text-emerald-400'}>
                              {app.accountViolations ? 'YES' : 'NO'}
                            </strong>
                          </span>
                          <span>
                            CN Availability:{' '}
                            <strong className="text-zinc-200">
                              {app.cnAvailability ? 'YES' : 'NO'}
                            </strong>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Teamfight Rosters */}
            {activeTab === 'rosters' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-zinc-800 bg-[#121216] rounded-lg p-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Teamfight Squads &amp; Player Pools
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Sync the official screenshot roster to Firestore or add/remove players per
                      squad. Custom Team 1 &amp; 2 are excluded.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey === 'seed-rosters'}
                    onClick={() => void handleSeedRosters()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sync Official Screenshot Roster
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[...rosters]
                    .sort((a, b) => a.displayOrder - b.displayOrder)
                    .map((squad) => (
                      <div
                        key={squad.id}
                        className="border border-zinc-800 bg-[#121216] rounded-lg p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                          <h3 className="font-display text-xl font-bold text-white">
                            {squad.squadName}
                          </h3>
                          <span className="font-mono text-xs text-zinc-400 tabular-nums">
                            {squad.players.length} Players
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            maxLength={50}
                            value={newPlayerBySquad[squad.id] || ''}
                            onChange={(e) =>
                              setNewPlayerBySquad((prev) => ({
                                ...prev,
                                [squad.id]: e.target.value,
                              }))
                            }
                            placeholder="Add IGN (e.g. EVIL•PLAYER)"
                            className="flex-1 px-3 py-1.5 text-xs bg-[#0C0C0F] border border-zinc-800 rounded text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                          />
                          <button
                            type="button"
                            disabled={busyKey === `add-${squad.id}`}
                            onClick={() => void handleAddPlayerToSquad(squad)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>

                        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                          {squad.players.map((player, idx) => (
                            <div
                              key={`${squad.id}-${idx}-${player}`}
                              className="flex items-center justify-between px-3 py-1.5 rounded bg-[#0C0C0F] border border-zinc-800/70 text-xs"
                            >
                              <span className="text-zinc-200 font-medium">{player}</span>
                              <button
                                type="button"
                                disabled={busyKey === `rm-${squad.id}-${idx}`}
                                onClick={() => void handleRemovePlayerFromSquad(squad, idx)}
                                aria-label={`Remove ${player} from ${squad.squadName}`}
                                className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Tab 3: Major Sponsors */}
            {activeTab === 'sponsors' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">
                      Active Major Sponsors
                    </h2>
                    <button
                      type="button"
                      disabled={busyKey === 'seed-sponsors'}
                      onClick={() => void handleSeedSponsors()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-zinc-700 text-zinc-200 rounded hover:border-zinc-500 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Initialize Defaults
                    </button>
                  </div>

                  {sponsors
                    .filter((sp) => sp.name.trim().toUpperCase() !== 'EVIL NONE')
                    .map((sp) => (
                      <div
                        key={sp.id}
                        className="border border-zinc-800 bg-[#121216] rounded-lg p-4 flex items-start justify-between gap-4"
                      >
                        <div>
                          <p className="text-xs text-red-400 font-medium">{sp.tier}</p>
                          <h3 className="font-display text-xl font-bold text-white">{sp.name}</h3>
                          <p className="text-xs text-zinc-400 mt-1">{sp.description}</p>
                        </div>
                        <button
                          type="button"
                          disabled={busyKey === `del-sponsor-${sp.id}`}
                          onClick={() => void handleDeleteSponsor(sp.id)}
                          aria-label={`Delete ${sp.name}`}
                          className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                </div>

                <div className="lg:col-span-5 border border-zinc-800 bg-[#121216] rounded-lg p-5">
                  <h3 className="font-display text-xl font-bold text-white mb-4">
                    Add Major Sponsor
                  </h3>
                  <form onSubmit={(e) => void handleAddSponsor(e)} className="space-y-3">
                    <div>
                      <label className="block text-xs text-zinc-300 mb-1">Sponsor Name</label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={sponsorName}
                        onChange={(e) => setSponsorName(e.target.value)}
                        placeholder="Sponsor or partner name"
                        className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-300 mb-1">Tier Label</label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={sponsorTier}
                        onChange={(e) => setSponsorTier(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-300 mb-1">Description</label>
                      <textarea
                        rows={3}
                        maxLength={200}
                        value={sponsorDesc}
                        onChange={(e) => setSponsorDesc(e.target.value)}
                        placeholder="Short sponsor support note"
                        className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-300 mb-1">Link (Optional)</label>
                      <input
                        type="url"
                        maxLength={220}
                        value={sponsorLink}
                        onChange={(e) => setSponsorLink(e.target.value)}
                        placeholder="https://www.facebook.com/..."
                        className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busyKey === 'add-sponsor'}
                      className="w-full py-2 text-sm font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      Save Sponsor
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Tab 4: Admin Access Grant Directory (Visible only to verified admins) */}
            {activeTab === 'access' && (
              <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6">
                <div className="flex items-center gap-2.5 mb-2">
                  <UserCheck className="w-5 h-5 text-red-500" />
                  <h2 className="font-display text-2xl font-bold text-white">
                    Authorized Evil Nation Admin Accounts
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 mb-5">
                  All accounts below have full verified admin access to manage Scrimmages,
                  Teamfight Rosters, and Major Sponsors.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ADMIN_EMAILS.map((email) => (
                    <div
                      key={email}
                      className="flex items-center justify-between px-4 py-3 rounded bg-[#0C0C0F] border border-zinc-800 text-sm"
                    >
                      <span className="font-mono text-xs text-zinc-200 truncate pr-3">
                        {email}
                      </span>
                      <span className="text-xs text-emerald-400 font-medium shrink-0">
                        Admin
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
