import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  RANK_OPTIONS,
  type AvailabilityOption,
  type CrewApplicationItem,
  type GenderOption,
  type PlaystyleOption,
} from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface JoinCrewPageProps {
  applications: CrewApplicationItem[];
  loading: boolean;
  user: User | null;
  onSignIn: () => void;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

const FB_URL_REGEX = /^https:\/\/(www\.|m\.|web\.)?(facebook\.com|fb\.com)\/.+$/;

function normalizeFacebookUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return `https://${trimmed}`;
}

export function JoinCrewPage({
  applications,
  loading,
  user,
  onSignIn,
  onNavigate,
}: JoinCrewPageProps) {
  const [ign, setIgn] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [rank, setRank] = useState('');
  const [facebookLink, setFacebookLink] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<GenderOption | ''>('');
  const [playstyle, setPlaystyle] = useState<PlaystyleOption>('TEAMFIGHT');
  const [availability, setAvailability] = useState<AvailabilityOption>('EVERYDAY');
  const [formerCrew, setFormerCrew] = useState('');
  const [accountLevel, setAccountLevel] = useState('');
  const [hasDiscord, setHasDiscord] = useState<boolean>(true);
  const [withMic, setWithMic] = useState<boolean>(true);
  const [accountViolations, setAccountViolations] = useState<boolean>(false);
  const [cnAvailability, setCnAvailability] = useState<boolean>(true);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const myApplications = useMemo(() => {
    if (!user) return [];
    return applications.filter((a) => a.createdByUid === user.uid);
  }, [applications, user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const cleanIgn = ign.trim().slice(0, 50);
    const cleanPlayerId = playerId.trim().slice(0, 40);
    const cleanRank = rank.trim();
    const normalizedFb = normalizeFacebookUrl(facebookLink).slice(0, 220);
    const parsedAge = Number.parseInt(age.trim(), 10);
    const cleanFormerCrew = formerCrew.trim().slice(0, 80);
    const parsedLevel = Number.parseInt(accountLevel.trim(), 10);

    if (cleanIgn.length < 2) {
      setFormError('IGN must be at least 2 characters (e.g. EVIL•NAME).');
      return;
    }
    if (cleanPlayerId.length < 2) {
      setFormError('Please enter your in-game Player ID.');
      return;
    }
    if (!RANK_OPTIONS.includes(cleanRank as (typeof RANK_OPTIONS)[number])) {
      setFormError('Please choose your current rank.');
      return;
    }
    if (!FB_URL_REGEX.test(normalizedFb)) {
      setFormError('Enter a valid Facebook profile link (e.g. facebook.com/yourname).');
      return;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 10 || parsedAge > 99) {
      setFormError('Please enter a valid age between 10 and 99.');
      return;
    }
    if (gender !== 'Male' && gender !== 'Female') {
      setFormError('Please select your gender (Female or Male).');
      return;
    }
    if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 500) {
      setFormError('Please enter a valid Account LVL between 1 and 500.');
      return;
    }

    if (!user || !user.emailVerified) {
      setFormError('Sign in with Google first so Evil Nation admins can verify and track your application.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'crewApplications'), {
        ign: cleanIgn,
        playerId: cleanPlayerId,
        rank: cleanRank,
        facebookLink: normalizedFb,
        age: parsedAge,
        gender,
        playstyle,
        availability,
        formerCrew: cleanFormerCrew || 'None',
        accountLevel: parsedLevel,
        hasDiscord,
        withMic,
        accountViolations,
        cnAvailability,
        status: 'pending',
        adminNotes: '',
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setIgn('');
      setPlayerId('');
      setRank('');
      setFacebookLink('');
      setAge('');
      setGender('');
      setPlaystyle('TEAMFIGHT');
      setAvailability('EVERYDAY');
      setFormerCrew('');
      setAccountLevel('');
      setHasDiscord(true);
      setWithMic(true);
      setAccountViolations(false);
      setCnAvailability(true);
      setFormSuccess(
        'Your Evil Nation crew application has been sent for leadership and moderator review.',
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'crewApplications');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (applicationId: string) => {
    setBusyId(applicationId);
    try {
      await updateDoc(doc(db, 'crewApplications', applicationId), {
        status: 'declined',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `crewApplications/${applicationId}`);
    } finally {
      setBusyId(null);
    }
  };

  const renderStatusBadge = (status: CrewApplicationItem['status']) => {
    if (status === 'accepted') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Accepted
        </span>
      );
    }
    if (status === 'declined') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400">
          <XCircle className="w-3.5 h-3.5" />
          Declined
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
        <Clock className="w-3.5 h-3.5" />
        Pending Review
      </span>
    );
  };

  const toggleButtonClass = (active: boolean) =>
    `w-full py-2.5 px-3 text-xs font-semibold tracking-wider uppercase rounded border transition-colors cursor-pointer ${
      active
        ? 'border-red-600 bg-red-600/15 text-white'
        : 'border-zinc-800 bg-[#0A0A0C] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
    }`;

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
                Evil Nation Recruitment
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.02]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Join Crew Application
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 mt-3 max-w-2xl leading-relaxed">
                Apply to represent Evil Nation in Custom, Ranked, or Fighting Field Teamfight
                divisions. Complete every field accurately for fast officer verification.
              </p>
            </div>

            <a
              href="https://www.facebook.com/jhosent.camonias"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-zinc-700 bg-[#121216] text-zinc-100 rounded-md hover:border-red-600 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <span>Recruitment Support · EVIL•SAI</span>
              <ExternalLink className="w-3.5 h-3.5 text-red-500" />
            </a>
          </div>
        </div>
      </section>

      {/* Main Recruitment Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Recruitment Application Form (7 cols) */}
          <div className="lg:col-span-7 border border-zinc-800 bg-[#111115] rounded-lg p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-800">
              <div className="flex items-center gap-2.5">
                <UserPlus className="w-5 h-5 text-red-500" />
                <div>
                  <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                    Crew Enlistment Form
                  </h2>
                  <p className="text-xs text-zinc-400">
                    All fields are reviewed directly by Evil Nation Leadership &amp; Moderators.
                  </p>
                </div>
              </div>
            </div>

            {!user && (
              <div className="mb-6 p-4 rounded-md border border-zinc-800 bg-[#0A0A0D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-zinc-200">
                    Google Sign-In required to submit
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Sign in so you can track your application review status privately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              {/* IGN & Player ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="join-ign" className="block text-xs font-semibold text-zinc-200 mb-2">
                    IGN
                  </label>
                  <input
                    id="join-ign"
                    type="text"
                    required
                    maxLength={50}
                    value={ign}
                    onChange={(e) => setIgn(e.target.value)}
                    placeholder="EVIL•NAME"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="join-player-id"
                    className="block text-xs font-semibold text-zinc-200 mb-2"
                  >
                    Player ID
                  </label>
                  <input
                    id="join-player-id"
                    type="text"
                    required
                    maxLength={40}
                    value={playerId}
                    onChange={(e) => setPlayerId(e.target.value)}
                    placeholder="12345678"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              {/* Rank */}
              <div>
                <label htmlFor="join-rank" className="block text-xs font-semibold text-zinc-200 mb-2">
                  Rank
                </label>
                <select
                  id="join-rank"
                  required
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                >
                  <option value="" disabled>
                    Choose your rank
                  </option>
                  {RANK_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Facebook link & Age */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-9">
                  <label htmlFor="join-fb" className="block text-xs font-semibold text-zinc-200 mb-2">
                    Facebook link
                  </label>
                  <input
                    id="join-fb"
                    type="text"
                    required
                    maxLength={220}
                    value={facebookLink}
                    onChange={(e) => setFacebookLink(e.target.value)}
                    placeholder="facebook.com/yourname"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="join-age" className="block text-xs font-semibold text-zinc-200 mb-2">
                    Age
                  </label>
                  <input
                    id="join-age"
                    type="number"
                    required
                    min={10}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="18"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              {/* Gender */}
              <div>
                <p className="block text-xs font-semibold text-zinc-200 mb-2">Gender</p>
                <div className="grid grid-cols-2 gap-3">
                  {(['Female', 'Male'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setGender(option)}
                      className={toggleButtonClass(gender === option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* Playstyle */}
              <div>
                <p className="block text-xs font-semibold text-zinc-200 mb-2">Playstyle</p>
                <div className="grid grid-cols-3 gap-3">
                  {(['CUSTOM', 'RANKED', 'TEAMFIGHT'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPlaystyle(option)}
                      className={toggleButtonClass(playstyle === option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div>
                <p className="block text-xs font-semibold text-zinc-200 mb-2">Availability</p>
                <div className="grid grid-cols-2 gap-3">
                  {(['EVERYDAY', 'OTHERS'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setAvailability(option)}
                      className={toggleButtonClass(availability === option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* Former crew & Account LVL */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-9">
                  <label
                    htmlFor="join-former-crew"
                    className="block text-xs font-semibold text-zinc-200 mb-2"
                  >
                    Former crew{' '}
                    <span className="font-normal text-zinc-400">(leave blank if none)</span>
                  </label>
                  <input
                    id="join-former-crew"
                    type="text"
                    maxLength={80}
                    value={formerCrew}
                    onChange={(e) => setFormerCrew(e.target.value)}
                    placeholder="None"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="join-account-lvl"
                    className="block text-xs font-semibold text-zinc-200 mb-2"
                  >
                    Account LVL
                  </label>
                  <input
                    id="join-account-lvl"
                    type="number"
                    required
                    min={1}
                    max={500}
                    value={accountLevel}
                    onChange={(e) => setAccountLevel(e.target.value)}
                    placeholder="85"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0A0A0C] border border-zinc-800 rounded text-white placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
                  />
                </div>
              </div>

              {/* Discord */}
              <div>
                <p className="block text-xs font-semibold text-zinc-200 mb-2">Discord</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setHasDiscord(true)}
                    className={toggleButtonClass(hasDiscord)}
                  >
                    YES
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasDiscord(false)}
                    className={toggleButtonClass(!hasDiscord)}
                  >
                    NO
                  </button>
                </div>
              </div>

              {/* With mic · Account violations · CN availability */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="block text-xs font-semibold text-zinc-200 mb-2">With mic</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWithMic(true)}
                      className={toggleButtonClass(withMic)}
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => setWithMic(false)}
                      className={toggleButtonClass(!withMic)}
                    >
                      NO
                    </button>
                  </div>
                </div>

                <div>
                  <p className="block text-xs font-semibold text-zinc-200 mb-2">
                    Account violations
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAccountViolations(true)}
                      className={toggleButtonClass(accountViolations)}
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => setAccountViolations(false)}
                      className={toggleButtonClass(!accountViolations)}
                    >
                      NO
                    </button>
                  </div>
                </div>

                <div>
                  <p className="block text-xs font-semibold text-zinc-200 mb-2">CN availability</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCnAvailability(true)}
                      className={toggleButtonClass(cnAvailability)}
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => setCnAvailability(false)}
                      className={toggleButtonClass(!cnAvailability)}
                    >
                      NO
                    </button>
                  </div>
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 p-3 rounded border border-red-800/70 bg-red-950/50 text-xs text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="flex items-start gap-2 p-3 rounded border border-emerald-800/70 bg-emerald-950/50 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 text-xs font-bold tracking-[0.14em] uppercase bg-[#E12529] text-white hover:bg-[#c81f23] disabled:opacity-50 transition-colors cursor-pointer [clip-path:polygon(0_0,100%_0,100%_calc(100%-10px),calc(100%-10px)_100%,0_100%)]"
              >
                {submitting ? 'SENDING APPLICATION...' : 'SEND APPLICATION'}
              </button>
            </form>
          </div>

          {/* Right: Application Status Tracker & Recruitment Guidelines (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="border border-zinc-800 bg-[#111115] rounded-lg p-6">
              <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-zinc-800">
                <ShieldCheck className="w-5 h-5 text-red-500" />
                <div>
                  <h3 className="font-display text-xl font-bold text-white tracking-tight">
                    Your Application Status
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Private status tracker visible only to you and Evil Nation admins.
                  </p>
                </div>
              </div>

              {!user ? (
                <div className="text-xs text-zinc-400 space-y-3">
                  <p>Sign in with your Google account to view applications you have submitted.</p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-4 py-2 text-xs font-semibold border border-zinc-700 text-zinc-200 rounded hover:border-red-600 hover:text-white transition-colors cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              ) : loading ? (
                <p className="text-xs text-zinc-400">Loading your applications...</p>
              ) : myApplications.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  No crew applications submitted under <span className="text-zinc-200">{user.email}</span> yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {myApplications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 rounded-md border border-zinc-800 bg-[#0A0A0D] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-bold text-white">
                          {app.ign}
                        </span>
                        {renderStatusBadge(app.status)}
                      </div>
                      <p className="text-xs text-zinc-400 font-mono">
                        ID: {app.playerId} · {app.rank} · LVL {app.accountLevel} · {app.gender}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Playstyle: <span className="text-zinc-200">{app.playstyle}</span> ·{' '}
                        Availability: <span className="text-zinc-200">{app.availability}</span>
                      </p>
                      {app.adminNotes && (
                        <p className="text-xs text-zinc-300 border-t border-zinc-800 pt-2">
                          Officer Note: {app.adminNotes}
                        </p>
                      )}
                      {app.status === 'pending' && (
                        <div className="pt-2">
                          <button
                            type="button"
                            disabled={busyId === app.id}
                            onClick={() => void handleWithdraw(app.id)}
                            className="text-xs font-medium text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                          >
                            Withdraw Application
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-zinc-800 bg-[#111115] rounded-lg p-6 space-y-4">
              <h3 className="font-display text-xl font-bold text-white tracking-tight">
                Recruitment Screening Checklist
              </h3>
              <ul className="space-y-2.5 text-xs text-zinc-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-mono font-bold">-</span>
                  <span>
                    Active Facebook profile required for officer interview and group onboarding.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-mono font-bold">-</span>
                  <span>
                    Working microphone and Discord readiness are prioritized for Teamfight tryouts.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-mono font-bold">-</span>
                  <span>
                    Clean account standing (no macro, unauthorized software, or ban violations).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-red-500 font-mono font-bold">-</span>
                  <span>
                    Change Name (CN) availability to carry the official <strong className="text-white">EVIL•</strong> clan tag once accepted.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
