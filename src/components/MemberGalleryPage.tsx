import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ExternalLink,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  buildMemberGalleryDirectory,
  DEFAULT_MEMBER_PHOTOS,
  EVIL_NATION_LOGO,
  GALLERY_UPLOADED_PORTRAITS,
  type GalleryMemberEntry,
  type MemberPhotoItem,
  type MemberRoleGroup,
  type TeamfightSquadItem,
  type UploadedGalleryPortrait,
} from '../data/evilNationData';
import type { ActivePage } from './Navbar';

interface MemberGalleryPageProps {
  rosters: TeamfightSquadItem[];
  photos: MemberPhotoItem[];
  user: User | null;
  isAdmin: boolean;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

type GalleryFilter = 'all' | 'leadership' | 'division' | 'moderator' | 'boys' | 'girls';

const IMAGE_PATH_REGEX = /^(https:\/\/|\/assets\/aistudio\/).+$/;

export function MemberGalleryPage({
  rosters,
  photos,
  user,
  isAdmin,
  onNavigate,
}: MemberGalleryPageProps) {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [search, setSearch] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [selectedMember, setSelectedMember] = useState<GalleryMemberEntry | null>(null);
  const [lightboxPortrait, setLightboxPortrait] = useState<UploadedGalleryPortrait | null>(null);
  const [assignMemberId, setAssignMemberId] = useState('');

  // Admin inline modal editor state
  const [editUrl, setEditUrl] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  const directory = useMemo(() => buildMemberGalleryDirectory(rosters), [rosters]);

  const photoMap = useMemo(() => {
    const map = new Map<string, MemberPhotoItem>();
    for (const p of photos) {
      map.set(p.id, p);
    }
    return map;
  }, [photos]);

  const getMemberPhotoUrl = (memberId: string): string | undefined => {
    return photoMap.get(memberId)?.imageUrl || DEFAULT_MEMBER_PHOTOS[memberId];
  };

  const filteredDirectory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return directory.filter((member) => {
      if (filter === 'leadership') {
        if (member.roleGroup !== 'founder' && member.roleGroup !== 'leadership') return false;
      } else if (filter !== 'all' && member.roleGroup !== filter) {
        return false;
      }

      if (!q) return true;
      return (
        member.ign.toLowerCase().includes(q) ||
        member.roleLabel.toLowerCase().includes(q) ||
        member.squads.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [directory, filter, search]);

  const openMemberModal = (member: GalleryMemberEntry) => {
    const existing = photoMap.get(member.memberId);
    setSelectedMember(member);
    setEditUrl(existing?.imageUrl || DEFAULT_MEMBER_PHOTOS[member.memberId] || '');
    setEditCaption(existing?.caption || '');
    setModalError('');
    setModalSuccess('');
  };

  const handleSavePhoto = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedMember || !user || !isAdmin) return;
    setModalError('');
    setModalSuccess('');

    const cleanUrl = editUrl.trim().slice(0, 500);
    const cleanCaption = editCaption.trim().slice(0, 140);

    if (cleanUrl.length < 10 || !IMAGE_PATH_REGEX.test(cleanUrl)) {
      setModalError('Photo URL must be an https:// link or selected Evil Nation portrait.');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'memberGallery', selectedMember.memberId), {
        ign: selectedMember.ign.slice(0, 50),
        roleGroup: selectedMember.roleGroup,
        roleLabel: selectedMember.roleLabel.slice(0, 80),
        imageUrl: cleanUrl,
        caption: cleanCaption,
        displayOrder: selectedMember.displayOrder,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setFailedImages((prev) => ({ ...prev, [selectedMember.memberId]: false }));
      setModalSuccess('Member portrait updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `memberGallery/${selectedMember.memberId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAssignFromLightbox = async (e: FormEvent) => {
    e.preventDefault();
    if (!lightboxPortrait || !assignMemberId || !user || !isAdmin) return;
    const target = directory.find((m) => m.memberId === assignMemberId);
    if (!target) return;

    setSaving(true);
    setModalError('');
    setModalSuccess('');
    try {
      await setDoc(doc(db, 'memberGallery', target.memberId), {
        ign: target.ign.slice(0, 50),
        roleGroup: target.roleGroup,
        roleLabel: target.roleLabel.slice(0, 80),
        imageUrl: lightboxPortrait.imageUrl,
        caption: '',
        displayOrder: target.displayOrder,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setFailedImages((prev) => ({ ...prev, [target.memberId]: false }));
      setModalSuccess(`Assigned portrait to ${target.ign}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `memberGallery/${target.memberId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!selectedMember || !user || !isAdmin) return;
    setSaving(true);
    setModalError('');
    setModalSuccess('');
    try {
      await deleteDoc(doc(db, 'memberGallery', selectedMember.memberId));
      setEditUrl('');
      setEditCaption('');
      setModalSuccess('Member photo cleared.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `memberGallery/${selectedMember.memberId}`);
    } finally {
      setSaving(false);
    }
  };

  const getRankCategoryLabel = (roleGroup: MemberRoleGroup): string => {
    switch (roleGroup) {
      case 'founder':
        return 'Founder';
      case 'leadership':
        return 'Leadership';
      case 'division':
        return 'Division Leader';
      case 'moderator':
        return 'Moderator';
      case 'boys':
        return 'Teamfight Boys';
      case 'girls':
        return 'Teamfight Girls';
    }
  };

  return (
    <main className="pb-20">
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
                Evil Nation · Founder to Players
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.02]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Member Portrait Gallery
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 mt-3 max-w-2xl leading-relaxed">
                Official Evil Nation jersey shoot portraits alongside the complete clan roster from
                Founder and Leadership through Teamfight Boys &amp; Girls.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-zinc-400 tabular-nums shrink-0">
              <span>{GALLERY_UPLOADED_PORTRAITS.length} Jersey Portraits</span>
              <span aria-hidden="true">·</span>
              <span>{directory.length} Roster Profiles</span>
            </div>
          </div>
        </div>
      </section>

      {/* Official Team Jersey Portraits Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Official Evil Nation Jersey Portraits
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Click any portrait to view full size{isAdmin ? ' or tag it to a roster profile' : ''}.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {GALLERY_UPLOADED_PORTRAITS.map((portrait) => (
            <button
              key={portrait.id}
              type="button"
              onClick={() => {
                setLightboxPortrait(portrait);
                setAssignMemberId(directory[0]?.memberId || '');
                setModalError('');
                setModalSuccess('');
              }}
              className="group relative aspect-[3/4] rounded-lg overflow-hidden border border-zinc-800 bg-[#121216] hover:border-red-600/80 transition-colors cursor-pointer"
            >
              <img
                src={portrait.imageUrl}
                alt={portrait.label}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-200"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
              {portrait.id === 'portrait-unnie' && (
                <span className="absolute bottom-2.5 left-3 right-3 font-display text-lg font-bold text-white tracking-tight truncate text-left">
                  EVIL•UNNIE
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Roster Directory: Founder -> Players */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="mb-6">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Founder to Players Roster Profiles
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Browse every member in hierarchy order or filter by division and Teamfight pool.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-md overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All (Founder → Players)' },
                { id: 'leadership', label: 'Founder & Leadership' },
                { id: 'division', label: 'Division Leaders' },
                { id: 'moderator', label: 'Moderators' },
                { id: 'boys', label: 'Teamfight Boys' },
                { id: 'girls', label: 'Teamfight Girls' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member IGN..."
              aria-label="Search member in gallery"
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-[#121216] border border-zinc-800 rounded-md text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-red-600"
            />
          </div>
        </div>

        {filteredDirectory.length === 0 ? (
          <div className="border border-zinc-800 bg-[#121216] rounded-lg p-10 text-center text-sm text-zinc-400">
            No members match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {filteredDirectory.map((member) => {
              const resolvedUrl = getMemberPhotoUrl(member.memberId);
              const hasImage = Boolean(resolvedUrl && !failedImages[member.memberId]);

              return (
                <button
                  key={member.memberId}
                  type="button"
                  onClick={() => openMemberModal(member)}
                  className="group text-left border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden hover:border-red-600/70 transition-colors cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[3/4] w-full bg-[#0C0C0F] overflow-hidden">
                    {hasImage && resolvedUrl ? (
                      <img
                        src={resolvedUrl}
                        alt={`${member.ign} portrait`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [member.memberId]: true }))
                        }
                        className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-5 bg-gradient-to-b from-[#17171D] via-[#101014] to-[#0A0A0D]">
                        <img
                          src={EVIL_NATION_LOGO}
                          alt="Evil Nation emblem"
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 object-contain opacity-85 mb-3"
                        />
                        <span className="text-[11px] font-medium text-zinc-500 text-center">
                          {isAdmin ? 'Click to assign photo' : getRankCategoryLabel(member.roleGroup)}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-[11px] text-red-400 font-medium truncate">
                        {getRankCategoryLabel(member.roleGroup)}
                      </p>
                      <h3 className="font-display text-xl font-bold text-white tracking-tight truncate">
                        {member.ign}
                      </h3>
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-zinc-400 border-t border-zinc-800/80">
                    <span className="truncate">
                      {member.squads.length > 0 ? member.squads.join(' · ') : member.roleLabel}
                    </span>
                    {isAdmin && (
                      <Camera className="w-3.5 h-3.5 text-zinc-500 group-hover:text-red-400 shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Jersey Portrait Lightbox Modal */}
      {lightboxPortrait && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full border border-zinc-800 bg-[#121216] rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800">
              <h2 className="font-display text-xl font-bold text-white tracking-tight">
                {lightboxPortrait.label}
              </h2>
              <button
                type="button"
                onClick={() => setLightboxPortrait(null)}
                aria-label="Close portrait preview"
                className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="aspect-[3/4] max-h-[60vh] mx-auto rounded-md overflow-hidden border border-zinc-800 bg-[#0C0C0F]">
                <img
                  src={lightboxPortrait.imageUrl}
                  alt={lightboxPortrait.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              {isAdmin && (
                <form
                  onSubmit={(e) => void handleAssignFromLightbox(e)}
                  className="pt-3 border-t border-zinc-800 space-y-3"
                >
                  <label className="block text-xs font-medium text-zinc-300">
                    Assign this portrait to a Roster Member
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={assignMemberId}
                      onChange={(e) => setAssignMemberId(e.target.value)}
                      className="flex-1 px-3 py-2 text-xs bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                    >
                      {directory.map((m) => (
                        <option key={m.memberId} value={m.memberId}>
                          {m.ign} ({getRankCategoryLabel(m.roleGroup)})
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {saving ? 'Saving...' : 'Assign'}
                    </button>
                  </div>
                  {modalSuccess && (
                    <div className="flex items-center gap-2 text-xs text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{modalSuccess}</span>
                    </div>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Member Portrait Profile & Admin Photo Editor Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-2xl w-full max-h-[92vh] overflow-y-auto border border-zinc-800 bg-[#121216] rounded-lg">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <div>
                <p className="text-xs text-red-400 font-medium">
                  {getRankCategoryLabel(selectedMember.roleGroup)}
                </p>
                <h2 className="font-display text-2xl font-bold text-white tracking-tight">
                  {selectedMember.ign}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close member portrait modal"
                className="p-2 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-5">
              <div className="md:col-span-5">
                <div className="aspect-[3/4] rounded-md overflow-hidden border border-zinc-800 bg-[#0C0C0F] flex items-center justify-center">
                  {(editUrl || getMemberPhotoUrl(selectedMember.memberId)) &&
                  !failedImages[selectedMember.memberId] ? (
                    <img
                      src={editUrl || getMemberPhotoUrl(selectedMember.memberId)!}
                      alt={`${selectedMember.ign} portrait`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [selectedMember.memberId]: true,
                        }))
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center">
                      <img
                        src={EVIL_NATION_LOGO}
                        alt="Evil Nation emblem"
                        referrerPolicy="no-referrer"
                        className="w-24 h-24 object-contain mb-3"
                      />
                      <span className="text-xs text-zinc-500">Portrait Pending</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-zinc-500 mb-0.5">Role / Division</p>
                    <p className="text-sm text-zinc-200 font-medium">{selectedMember.roleLabel}</p>
                  </div>

                  {selectedMember.squads.length > 0 && (
                    <div>
                      <p className="text-xs text-zinc-500 mb-0.5">Active Teamfight Squads</p>
                      <p className="text-sm text-zinc-200 font-medium">
                        {selectedMember.squads.join(' · ')}
                      </p>
                    </div>
                  )}

                  {photoMap.get(selectedMember.memberId)?.caption && (
                    <div>
                      <p className="text-xs text-zinc-500 mb-0.5">Caption</p>
                      <p className="text-sm text-zinc-300">
                        {photoMap.get(selectedMember.memberId)!.caption}
                      </p>
                    </div>
                  )}

                  {selectedMember.fbUrl && (
                    <a
                      href={selectedMember.fbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-red-400 hover:text-red-300 pt-1"
                    >
                      <span>Facebook Profile</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {isAdmin && (
                  <form
                    onSubmit={(e) => void handleSavePhoto(e)}
                    className="pt-4 border-t border-zinc-800 space-y-3"
                  >
                    <p className="text-xs font-semibold text-zinc-200">
                      Admin Portrait Assignment
                    </p>
                    <div>
                      <p className="text-xs text-zinc-400 mb-1.5">
                        Pick from uploaded Jersey Shoot
                      </p>
                      <div className="grid grid-cols-6 gap-1.5 max-h-28 overflow-y-auto p-1.5 rounded bg-[#0C0C0F] border border-zinc-800">
                        {GALLERY_UPLOADED_PORTRAITS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setEditUrl(p.imageUrl);
                              setFailedImages((prev) => ({
                                ...prev,
                                [selectedMember.memberId]: false,
                              }));
                            }}
                            className={`aspect-square rounded overflow-hidden border cursor-pointer ${
                              editUrl === p.imageUrl
                                ? 'border-red-500 ring-1 ring-red-500'
                                : 'border-zinc-800 hover:border-zinc-600'
                            }`}
                          >
                            <img
                              src={p.imageUrl}
                              alt={p.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Or paste Image URL
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={500}
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        placeholder="https://... or /assets/aistudio/..."
                        className="w-full px-3 py-2 text-xs bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">
                        Caption (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={140}
                        value={editCaption}
                        onChange={(e) => setEditCaption(e.target.value)}
                        placeholder="e.g. Superteam Rusher"
                        className="w-full px-3 py-2 text-xs bg-[#0C0C0F] border border-zinc-800 rounded text-white focus:outline-none focus:border-red-600"
                      />
                    </div>

                    {modalError && (
                      <div className="flex items-center gap-2 text-xs text-red-400">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{modalError}</span>
                      </div>
                    )}
                    {modalSuccess && (
                      <div className="flex items-center gap-2 text-xs text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{modalSuccess}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 py-2 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                      >
                        {saving ? 'Saving...' : 'Save Portrait'}
                      </button>
                      {photoMap.has(selectedMember.memberId) && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleRemovePhoto()}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-zinc-700 text-zinc-300 rounded hover:text-red-400 hover:border-red-600/60 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Clear
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
