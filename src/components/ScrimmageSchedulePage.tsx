import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  FIGHTING_FIELD_MAPS,
  SCRIMMAGE_RULES,
  type ScrimmageScheduleItem,
} from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface ScrimmageSchedulePageProps {
  scrimmages: ScrimmageScheduleItem[];
  loading: boolean;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

const FB_URL_REGEX = /^https:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.com)\/.+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MAPS_SUMMARY = 'Fighting Field: Forgotten (2) · Wheat (2) · Old Town (2)';

type StatusFilter = 'confirmed' | 'completed' | 'all';

export function ScrimmageSchedulePage({
  scrimmages,
  loading,
  user,
  isAdmin,
  onSignIn,
  onNavigate,
}: ScrimmageSchedulePageProps) {
  const [failedMapImages, setFailedMapImages] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('confirmed');

  // Booking form state
  const [crew, setCrew] = useState('');
  const [contactPersonName, setContactPersonName] = useState('');
  const [contactPersonFb, setContactPersonFb] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('20:00 PHT');
  const [lineupInput, setLineupInput] = useState('');
  const [notes, setNotes] = useState('');
  const [rulesAgreed, setRulesAgreed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredScrimmages = useMemo(() => {
    const approvedOnly = scrimmages.filter(
      (s) => s.status === 'confirmed' || s.status === 'completed',
    );
    const sorted = [...approvedOnly].sort((a, b) =>
      `${a.scheduleDate} ${a.scheduleTime}`.localeCompare(`${b.scheduleDate} ${b.scheduleTime}`),
    );
    if (statusFilter === 'all') return sorted;
    return sorted.filter((s) => s.status === statusFilter);
  }, [scrimmages, statusFilter]);

  const myPendingScrimmages = useMemo(() => {
    if (!user) return [];
    return scrimmages.filter((s) => s.status === 'pending' && s.createdByUid === user.uid);
  }, [scrimmages, user]);

  const totalPendingCount = useMemo(
    () => scrimmages.filter((s) => s.status === 'pending').length,
    [scrimmages],
  );

  const parseLineup = (raw: string): string[] => {
    return raw
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
      .slice(0, 8)
      .map((item) => item.slice(0, 50));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!user || !user.emailVerified) {
      setFormError('Please sign in with Google before submitting a scrimmage request.');
      return;
    }

    const cleanCrew = crew.trim().slice(0, 80);
    const cleanContact = contactPersonName.trim().slice(0, 80);
    const cleanFb = contactPersonFb.trim().slice(0, 220);
    const cleanDate = scheduleDate.trim();
    const cleanTime = scheduleTime.trim().slice(0, 30);
    const cleanNotes = notes.trim().slice(0, 250);
    const parsedLineup = parseLineup(lineupInput);

    if (cleanCrew.length < 2) {
      setFormError('Crew name must be at least 2 characters.');
      return;
    }
    if (cleanContact.length < 2) {
      setFormError('Contact person name must be at least 2 characters.');
      return;
    }
    if (!FB_URL_REGEX.test(cleanFb)) {
      setFormError('Contact person Facebook link must start with https://facebook.com/ or https://www.facebook.com/.');
      return;
    }
    if (!DATE_REGEX.test(cleanDate)) {
      setFormError('Please select a valid schedule date.');
      return;
    }
    if (cleanTime.length < 3) {
      setFormError('Please enter a valid schedule time (e.g., 20:00 PHT).');
      return;
    }
    if (parsedLineup.length < 1) {
      setFormError('Enter at least 1 player in your team lineup (comma or line separated, up to 8 players).');
      return;
    }
    if (!rulesAgreed) {
      setFormError('You must agree to all Fighting Field scrimmage rules before booking.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'scrimmages'), {
        crew: cleanCrew,
        contactPersonName: cleanContact,
        contactPersonFb: cleanFb,
        scheduleDate: cleanDate,
        scheduleTime: cleanTime,
        lineup: parsedLineup,
        evilSquad: 'SUPERTEAM',
        maps: MAPS_SUMMARY,
        rulesAgreed: true,
        status: 'pending',
        notes: cleanNotes,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCrew('');
      setContactPersonName('');
      setContactPersonFb('');
      setScheduleDate('');
      setScheduleTime('20:00 PHT');
      setLineupInput('');
      setNotes('');
      setRulesAgreed(false);
      setFormSuccess(
        'Scrimmage request submitted as Pending. It will appear on Scheduled Matches once confirmed by an Evil Nation admin.',
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'scrimmages');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (
    item: ScrimmageScheduleItem,
    nextStatus: 'pending' | 'confirmed' | 'completed' | 'cancelled',
  ) => {
    setBusyId(item.id);
    try {
      await updateDoc(doc(db, 'scrimmages', item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `scrimmages/${item.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (itemId: string) => {
    setBusyId(itemId);
    try {
      await deleteDoc(doc(db, 'scrimmages', itemId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `scrimmages/${itemId}`);
    } finally {
      setBusyId(null);
    }
  };

  const renderStatusLabel = (status: ScrimmageScheduleItem['status']) => {
    if (status === 'confirmed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Confirmed
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Completed
        </span>
      );
    }
    if (status === 'cancelled') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400">
          <XCircle className="w-3.5 h-3.5" />
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        Pending Approval
      </span>
    );
  };

  return (
    <main className="pb-20">
      {/* Page Header */}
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
                Teamfight Scrimmage Schedule
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.02]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Fighting Field Scrimmage Hub
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 mt-3 max-w-2xl leading-relaxed">
                Strictly Fighting Field Map Only. Review the mandatory 6-game format and 10
                scrimmage rules below before booking a match with Evil Nation.
              </p>
            </div>

            <a
              href="https://www.facebook.com/BossBoyoy18"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-zinc-700 bg-[#121216] text-zinc-100 rounded-md hover:border-red-600 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <span>Boss Boyoy (Scrim Authority)</span>
              <ExternalLink className="w-3.5 h-3.5 text-red-500" />
            </a>
          </div>
        </div>
      </section>

      {/* 3-Map Fighting Field Pool */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              3 Maps — Fighting Field Only (2 Games Per Map)
            </h2>
            <p className="text-sm text-red-400 font-medium mt-1">
              STRICTLY FIGHTING FIELD MAP ONLY. IF NOT, PLEASE CANCEL YOUR SCHEDULE.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
            6 Games Total · Mandatory Completion
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FIGHTING_FIELD_MAPS.map((mapItem) => (
            <div
              key={mapItem.id}
              className="border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-zinc-900 overflow-hidden">
                {!failedMapImages[mapItem.id] ? (
                  <img
                    src={mapItem.image}
                    alt={`${mapItem.name} Fighting Field map`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedMapImages((prev) => ({ ...prev, [mapItem.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 p-6">
                    <MapPin className="w-8 h-8 text-red-500 mb-2" />
                    <span className="font-display text-xl font-bold text-white">
                      {mapItem.name}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                  <span className="font-display text-2xl font-bold text-white">
                    {mapItem.name}
                  </span>
                  <span className="font-mono text-xs text-red-400 font-semibold tabular-nums">
                    {mapItem.games} Games
                  </span>
                </div>
              </div>
              <div className="p-4 text-xs text-zinc-400">
                <span>{mapItem.brief}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Scrimmage Rules */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Official Teamfight Scrimmage Rules
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Mandatory rules for every crew arranging a scrimmage with Evil Nation.
                </p>
              </div>
            </div>
            <a
              href="https://www.facebook.com/BossBoyoy18"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-red-400 hover:text-red-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Issued by Boss Boyoy</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SCRIMMAGE_RULES.map((rule) => (
              <div
                key={rule}
                className="flex items-start gap-3 p-3.5 rounded-md border border-zinc-800/90 bg-[#0C0C0F]"
              >
                <span className="font-mono text-xs font-semibold text-red-500 mt-0.5 shrink-0">
                  -
                </span>
                <p className="text-sm text-zinc-100 font-medium leading-snug">{rule}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Scrimmage Schedule + Booking Form Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Schedule Board (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Scheduled Matches
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Confirmed and completed Teamfight scrimmages approved by Evil Nation admins.
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-md overflow-x-auto">
                {(['confirmed', 'completed', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === status
                        ? 'bg-red-600 text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {status === 'all' ? 'All Approved' : status}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="border border-zinc-800 bg-[#121216] rounded-lg p-8 text-sm text-zinc-400">
                Loading scrimmage schedule...
              </div>
            ) : filteredScrimmages.length === 0 ? (
              <div className="border border-zinc-800 bg-[#121216] rounded-lg p-8 text-center">
                <CalendarDays className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                <p className="text-sm text-zinc-300 font-medium">
                  No scrimmages listed for this filter yet.
                </p>
                <p className="text-xs text-zinc-500 mt-1">
                  Use the Arrange Scrimmage form to book a 6-game Fighting Field match.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredScrimmages.map((item) => {
                  const isCreator = Boolean(user && item.createdByUid === user.uid);
                  const canCancelOwn = isCreator && item.status === 'pending';

                  return (
                    <article
                      key={item.id}
                      className="border border-zinc-800 bg-[#121216] rounded-lg p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-zinc-800/80">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
                            <span className="font-mono tabular-nums">
                              {item.scheduleDate} · {item.scheduleTime}
                            </span>
                          </div>
                          <h3 className="font-display text-2xl font-bold text-white tracking-tight">
                            {item.crew}
                          </h3>
                        </div>

                        {renderStatusLabel(item.status)}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs text-zinc-500 mb-1">Contact Person</p>
                          <a
                            href={item.contactPersonFb}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-red-400 hover:text-red-300 transition-colors"
                          >
                            <span>{item.contactPersonName}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>

                        <div>
                          <p className="text-xs text-zinc-500 mb-1">Map Pool</p>
                          <p className="text-zinc-200 text-xs leading-relaxed">{item.maps}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-zinc-500 mb-2">
                          Opposing Lineup ({item.lineup.length}{' '}
                          {item.lineup.length === 1 ? 'Player' : 'Players'})
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {item.lineup.map((player, idx) => (
                            <div
                              key={`${item.id}-p-${idx}`}
                              className="px-2.5 py-1.5 rounded bg-[#0C0C0F] border border-zinc-800/70 text-xs text-zinc-200 truncate"
                            >
                              <span className="font-mono text-zinc-500 mr-1.5 tabular-nums">
                                {idx + 1}.
                              </span>
                              {player}
                            </div>
                          ))}
                        </div>
                      </div>

                      {item.notes && (
                        <p className="text-xs text-zinc-400 border-t border-zinc-800/70 pt-3">
                          Notes: {item.notes}
                        </p>
                      )}

                      {(isAdmin || canCancelOwn) && (
                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-800/80">
                          {isAdmin && item.status !== 'confirmed' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleStatusChange(item, 'confirmed')}
                              className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {isAdmin && item.status !== 'completed' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleStatusChange(item, 'completed')}
                              className="px-3 py-1.5 text-xs font-semibold bg-zinc-700 text-white rounded hover:bg-zinc-600 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              Mark Completed
                            </button>
                          )}
                          {(isAdmin || canCancelOwn) && item.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleStatusChange(item, 'cancelled')}
                              className="px-3 py-1.5 text-xs font-semibold border border-zinc-700 text-zinc-300 rounded hover:text-white hover:border-zinc-500 disabled:opacity-50 transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => void handleDelete(item.id)}
                              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Arrange Scrimmage Form (5 cols) */}
          <div className="lg:col-span-5">
            <div className="border border-zinc-800 bg-[#121216] rounded-lg p-6">
              <div className="pb-4 mb-5 border-b border-zinc-800">
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  Arrange a Scrimmage
                </h2>
                <p className="text-xs text-zinc-400 mt-1">
                  Submit your crew details, Facebook contact, schedule, and Fighting Field lineup.
                </p>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Crew Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={crew}
                    onChange={(e) => setCrew(e.target.value)}
                    placeholder="e.g., APEX PREDATORS"
                    className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={contactPersonName}
                    onChange={(e) => setContactPersonName(e.target.value)}
                    placeholder="Leader / Manager IGN"
                    className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Contact Person (FB Link)
                  </label>
                  <input
                    type="url"
                    required
                    maxLength={220}
                    value={contactPersonFb}
                    onChange={(e) => setContactPersonFb(e.target.value)}
                    placeholder="https://www.facebook.com/username"
                    className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Schedule Date
                    </label>
                    <input
                      type="date"
                      required
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white tabular-nums focus:outline-none focus:border-red-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Schedule Time
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={30}
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      placeholder="e.g., 20:00 PHT"
                      className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white tabular-nums placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Lineup (One player per line or comma-separated, max 8)
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={lineupInput}
                    onChange={(e) => setLineupInput(e.target.value)}
                    placeholder={'Player 1\nPlayer 2\nPlayer 3\nPlayer 4\nPlayer 5'}
                    className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={250}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Room host preference or alternate contact notes"
                    className="w-full px-3 py-2 text-sm bg-[#0C0C0F] border border-zinc-800 rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-md border border-zinc-800 bg-[#0C0C0F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rulesAgreed}
                    onChange={(e) => setRulesAgreed(e.target.checked)}
                    className="mt-0.5 accent-red-600"
                  />
                  <span className="text-xs text-zinc-300 leading-relaxed">
                    We confirm <strong>Fighting Field Only</strong> (Forgotten 2, Wheat 2, Old Town
                    2 — 6 games total) and agree to all 10 Evil Nation rules (No Medic, No Sword, No
                    Plank, No Macro, No Ghillie, No Supply Heal, No Spectators).
                  </span>
                </label>

                {formError && (
                  <div className="flex items-start gap-2 p-3 rounded-md bg-red-950/50 border border-red-800/70 text-xs text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {formSuccess && (
                  <div className="flex items-start gap-2 p-3 rounded-md bg-emerald-950/50 border border-emerald-800/70 text-xs text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formSuccess}</span>
                  </div>
                )}

                {user ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {submitting ? 'Submitting Request...' : 'Submit Scrimmage Request'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold bg-zinc-100 text-zinc-950 rounded-md hover:bg-white transition-colors cursor-pointer"
                  >
                    Sign in with Google to Submit Request
                  </button>
                )}
              </form>
            </div>

            {isAdmin && totalPendingCount > 0 && (
              <div className="mt-5 border border-amber-800/60 bg-amber-950/20 rounded-lg p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-amber-300">
                    {totalPendingCount}{' '}
                    {totalPendingCount === 1
                      ? 'Pending Scrimmage Request'
                      : 'Pending Scrimmage Requests'}
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Pending requests stay hidden from Scheduled Matches until confirmed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-3.5 py-2 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Review in Admin
                </button>
              </div>
            )}

            {myPendingScrimmages.length > 0 && (
              <div className="mt-5 border border-zinc-800 bg-[#121216] rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <p className="text-xs font-semibold text-zinc-200">
                    Your Pending Requests (Awaiting Admin Confirmation)
                  </p>
                  <span className="font-mono text-xs text-amber-400 tabular-nums">
                    {myPendingScrimmages.length}
                  </span>
                </div>
                {myPendingScrimmages.map((req) => (
                  <div
                    key={req.id}
                    className="p-3 rounded bg-[#0C0C0F] border border-zinc-800/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{req.crew}</p>
                      <p className="font-mono text-zinc-400 mt-0.5">
                        {req.scheduleDate} · {req.scheduleTime}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => void handleStatusChange(req, 'cancelled')}
                      className="px-2.5 py-1 text-xs border border-zinc-700 text-zinc-300 rounded hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
