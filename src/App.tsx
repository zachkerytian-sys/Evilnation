/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_MAJOR_SPONSORS,
  EVIL_NATION_LOGO,
  isAuthorizedAdminEmail,
  OFFICIAL_ACHIEVEMENTS,
  OFFICIAL_TEAMFIGHT_ROSTERS,
  type AchievementItem,
  type AvailabilityOption,
  type CrewApplicationItem,
  type GenderOption,
  type MajorSponsorItem,
  type MemberPhotoItem,
  type MemberRoleGroup,
  type PlaystyleOption,
  type ScrimmageScheduleItem,
  type TeamfightSquadItem,
} from './data/evilNationData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type ActivePage } from './components/Navbar';
import { ClanSections } from './components/ClanSections';
import { MemberGalleryPage } from './components/MemberGalleryPage';
import { AchievementsPage } from './components/AchievementsPage';
import { ScrimmageSchedulePage } from './components/ScrimmageSchedulePage';
import { JoinCrewPage } from './components/JoinCrewPage';
import { AdminConsolePage } from './components/AdminConsolePage';

function EvilNationApp() {
  const [activePage, setActivePage] = useState<ActivePage>(() => {
    if (typeof window !== 'undefined') {
      if (window.location.hash === '#gallery') return 'gallery';
      if (window.location.hash === '#achievements') return 'achievements';
      if (window.location.hash === '#scrimmage-schedule') return 'scrimmage';
      if (window.location.hash === '#join-crew') return 'join';
      if (window.location.hash === '#admin') return 'admin';
    }
    return 'home';
  });

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authNotice, setAuthNotice] = useState('');

  const [scrimmages, setScrimmages] = useState<ScrimmageScheduleItem[]>([]);
  const [scrimmagesLoading, setScrimmagesLoading] = useState(true);

  const [crewApplications, setCrewApplications] = useState<CrewApplicationItem[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [rosters, setRosters] = useState<TeamfightSquadItem[]>(OFFICIAL_TEAMFIGHT_ROSTERS);
  const [sponsors, setSponsors] = useState<MajorSponsorItem[]>(DEFAULT_MAJOR_SPONSORS);
  const [galleryPhotos, setGalleryPhotos] = useState<MemberPhotoItem[]>([]);
  const [achievements, setAchievements] = useState<AchievementItem[]>(OFFICIAL_ACHIEVEMENTS);

  const isAdmin = isAuthorizedAdminEmail(user?.email, user?.emailVerified);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to Scrimmage Schedule
  useEffect(() => {
    if (!authReady) return;
    const scrimQuery = query(
      collection(db, 'scrimmages'),
      where('status', 'in', ['pending', 'confirmed', 'completed', 'cancelled']),
      limit(50),
    );
    const unsubscribe = onSnapshot(
      scrimQuery,
      (snapshot) => {
        const items: ScrimmageScheduleItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            crew: String(data.crew || ''),
            contactPersonName: String(data.contactPersonName || ''),
            contactPersonFb: String(data.contactPersonFb || ''),
            scheduleDate: String(data.scheduleDate || ''),
            scheduleTime: String(data.scheduleTime || ''),
            lineup: Array.isArray(data.lineup) ? data.lineup.map(String) : [],
            evilSquad: String(data.evilSquad || 'SUPERTEAM'),
            maps: String(data.maps || ''),
            rulesAgreed: Boolean(data.rulesAgreed),
            status: (data.status as ScrimmageScheduleItem['status']) || 'pending',
            notes: String(data.notes || ''),
            createdByUid: String(data.createdByUid || ''),
          };
        });
        setScrimmages(items);
        setScrimmagesLoading(false);
      },
      (error) => {
        setScrimmagesLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'scrimmages');
      },
    );
    return unsubscribe;
  }, [authReady]);

  // Subscribe to Teamfight Rosters (falls back to OFFICIAL_TEAMFIGHT_ROSTERS when unseeded)
  useEffect(() => {
    if (!authReady) return;
    const rosterQuery = query(
      collection(db, 'teamfightRosters'),
      where('category', 'in', ['pool', 'squad']),
      limit(20),
    );
    const unsubscribe = onSnapshot(
      rosterQuery,
      (snapshot) => {
        if (snapshot.empty) {
          setRosters(OFFICIAL_TEAMFIGHT_ROSTERS);
          return;
        }
        const byId = new Map<string, TeamfightSquadItem>(
          OFFICIAL_TEAMFIGHT_ROSTERS.map((squad) => [squad.id, squad]),
        );
        for (const d of snapshot.docs) {
          const data = d.data();
          byId.set(d.id, {
            id: d.id,
            squadName: String(data.squadName || d.id),
            category: data.category === 'pool' ? 'pool' : 'squad',
            displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
            players: Array.isArray(data.players) ? data.players.map(String) : [],
          });
        }
        setRosters(Array.from(byId.values()));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'teamfightRosters');
      },
    );
    return unsubscribe;
  }, [authReady]);

  // Subscribe to Major Sponsors (falls back to DEFAULT_MAJOR_SPONSORS when unseeded; EVIL NONE excluded)
  useEffect(() => {
    if (!authReady) return;
    const sponsorQuery = query(
      collection(db, 'sponsors'),
      where('isActive', '==', true),
      limit(25),
    );
    const unsubscribe = onSnapshot(
      sponsorQuery,
      (snapshot) => {
        if (snapshot.empty) {
          setSponsors(DEFAULT_MAJOR_SPONSORS);
          return;
        }
        const items: MajorSponsorItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              name: String(data.name || ''),
              tier: String(data.tier || 'Major Sponsor'),
              description: String(data.description || ''),
              link: String(data.link || ''),
              displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
              isActive: Boolean(data.isActive),
            };
          })
          .filter((item) => item.name.trim().toUpperCase() !== 'EVIL NONE');
        setSponsors(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'sponsors');
      },
    );
    return unsubscribe;
  }, [authReady]);

  // Subscribe to Member Portrait Gallery
  useEffect(() => {
    if (!authReady) return;
    const galleryQuery = query(
      collection(db, 'memberGallery'),
      where('roleGroup', 'in', ['founder', 'leadership', 'division', 'moderator', 'boys', 'girls']),
      limit(100),
    );
    const unsubscribe = onSnapshot(
      galleryQuery,
      (snapshot) => {
        const items: MemberPhotoItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ign: String(data.ign || ''),
            roleGroup: (data.roleGroup as MemberRoleGroup) || 'boys',
            roleLabel: String(data.roleLabel || ''),
            imageUrl: String(data.imageUrl || ''),
            caption: String(data.caption || ''),
            displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
          };
        });
        setGalleryPhotos(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'memberGallery');
      },
    );
    return unsubscribe;
  }, [authReady]);

  // Subscribe to Crew Applications (admins see all; verified applicants see only their own)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCrewApplications([]);
      setApplicationsLoading(false);
      return;
    }
    setApplicationsLoading(true);
    const appQuery = isAdmin
      ? query(
          collection(db, 'crewApplications'),
          where('status', 'in', ['pending', 'accepted', 'declined']),
          limit(50),
        )
      : query(
          collection(db, 'crewApplications'),
          where('createdByUid', '==', user.uid),
          limit(20),
        );

    const unsubscribe = onSnapshot(
      appQuery,
      (snapshot) => {
        const items: CrewApplicationItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ign: String(data.ign || ''),
            playerId: String(data.playerId || ''),
            rank: String(data.rank || ''),
            facebookLink: String(data.facebookLink || ''),
            age: typeof data.age === 'number' ? data.age : 18,
            gender: (data.gender === 'Female' ? 'Female' : 'Male') as GenderOption,
            playstyle: (data.playstyle as PlaystyleOption) || 'TEAMFIGHT',
            availability: (data.availability as AvailabilityOption) || 'EVERYDAY',
            formerCrew: String(data.formerCrew || 'None'),
            accountLevel: typeof data.accountLevel === 'number' ? data.accountLevel : 1,
            hasDiscord: Boolean(data.hasDiscord),
            withMic: Boolean(data.withMic),
            accountViolations: Boolean(data.accountViolations),
            cnAvailability: Boolean(data.cnAvailability),
            status: (data.status as CrewApplicationItem['status']) || 'pending',
            adminNotes: String(data.adminNotes || ''),
            createdByUid: String(data.createdByUid || ''),
          };
        });
        setCrewApplications(items);
        setApplicationsLoading(false);
      },
      (error) => {
        setApplicationsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'crewApplications');
      },
    );
    return unsubscribe;
  }, [authReady, user, isAdmin]);

  // Subscribe to Teamfight Achievements (merges Firestore additions with OFFICIAL_ACHIEVEMENTS)
  useEffect(() => {
    if (!authReady) return;
    const achQuery = query(
      collection(db, 'achievements'),
      where('displayOrder', '>=', 0),
      limit(60),
    );
    const unsubscribe = onSnapshot(
      achQuery,
      (snapshot) => {
        const byId = new Map<string, AchievementItem>(
          OFFICIAL_ACHIEVEMENTS.map((item) => [item.id, item]),
        );
        for (const d of snapshot.docs) {
          const data = d.data();
          byId.set(d.id, {
            id: d.id,
            title: String(data.title || ''),
            opponentCrew: String(data.opponentCrew || ''),
            teamScore: String(data.teamScore || ''),
            roundsScore: String(data.roundsScore || ''),
            mvpIgn: String(data.mvpIgn || ''),
            mvpStats: String(data.mvpStats || ''),
            matchDate: String(data.matchDate || ''),
            lineup: Array.isArray(data.lineup) ? data.lineup.map(String) : [],
            imageUrl: String(data.imageUrl || ''),
            displayOrder: typeof data.displayOrder === 'number' ? data.displayOrder : 99,
          });
        }
        setAchievements(Array.from(byId.values()));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'achievements');
      },
    );
    return unsubscribe;
  }, [authReady]);

  const handleNavigate = useCallback((page: ActivePage, sectionId?: string) => {
    setActivePage(page);
    if (page === 'gallery') {
      window.history.replaceState(null, '', '#gallery');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'achievements') {
      window.history.replaceState(null, '', '#achievements');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'scrimmage') {
      window.history.replaceState(null, '', '#scrimmage-schedule');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'join') {
      window.history.replaceState(null, '', '#join-crew');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'admin') {
      window.history.replaceState(null, '', '#admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetHash = sectionId ? `#${sectionId}` : '#top';
    window.history.replaceState(null, '', targetHash);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthNotice('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      setAuthNotice(msg);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthNotice('');
    await signOut(auth);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        user={user}
        isAdmin={isAdmin}
        onSignIn={() => void handleSignIn()}
      />

      {authNotice && (
        <div className="bg-red-950/70 border-b border-red-800/70 px-4 py-2.5 text-center text-xs text-red-200">
          {authNotice}
        </div>
      )}

      <div className="flex-1">
        {activePage === 'home' && (
          <ClanSections
            rosters={rosters}
            sponsors={sponsors}
            achievements={achievements}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'achievements' && (
          <AchievementsPage
            achievements={achievements}
            user={user}
            isAdmin={isAdmin}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'gallery' && (
          <MemberGalleryPage
            rosters={rosters}
            photos={galleryPhotos}
            user={user}
            isAdmin={isAdmin}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'scrimmage' && (
          <ScrimmageSchedulePage
            scrimmages={scrimmages}
            loading={scrimmagesLoading}
            user={user}
            isAdmin={isAdmin}
            onSignIn={() => void handleSignIn()}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'join' && (
          <JoinCrewPage
            applications={crewApplications}
            loading={applicationsLoading}
            user={user}
            onSignIn={() => void handleSignIn()}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'admin' && (
          <AdminConsolePage
            user={user}
            isAdmin={isAdmin}
            scrimmages={scrimmages}
            applications={crewApplications}
            rosters={rosters}
            sponsors={sponsors}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onNavigate={handleNavigate}
          />
        )}
      </div>

      <footer className="border-t border-zinc-800/90 bg-[#070709]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-3">
            <img
              src={EVIL_NATION_LOGO}
              alt="Evil Nation crest"
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain shrink-0"
            />
            <span className="font-display text-base font-bold text-white tracking-tight">
              EVIL NATION
            </span>
            <span aria-hidden="true">·</span>
            <span>Fighting Field Teamfight Division</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('home', 'top')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Clan HQ
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('achievements')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('gallery')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Gallery
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('scrimmage')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Scrimmage Schedule
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('join')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Join Crew
            </button>
            <a
              href="https://www.facebook.com/jhosent.camonias"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              Support (EVIL•SAI)
            </a>
            <a
              href="https://www.facebook.com/BossBoyoy18"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-zinc-200 transition-colors"
            >
              Boss Boyoy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EvilNationApp />
    </ErrorBoundary>
  );
}
