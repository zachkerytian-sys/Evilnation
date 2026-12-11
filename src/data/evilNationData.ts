export const ADMIN_EMAILS = [
  'christianniruh@gmail.com',
  'zachtian9@gmail.com',
  'kayceecanasa09@gmail.com',
  'angelo.catig@msugensan.edu.ph',
  'bayanibusano@gmail.com',
  'dejihera@gmail.com',
  'jhosentcamonias628@gmail.com',
  'kyusinale@gmail.com',
  'winlovedumapi4@gmail.com',
] as const;

export function isAuthorizedAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase() as (typeof ADMIN_EMAILS)[number]);
}

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_evil_nation_1796875808523.jpg';
export const HERO_DEMON_IMAGE = '/assets/aistudio/hero-demon_f26c2cbd.png';
export const EVIL_NATION_LOGO = '/assets/aistudio/EvilLogo_beb119a7.png';

export interface LeadershipMember {
  id: string;
  ign: string;
  title: string;
  roleDetail: string;
  fbUrl: string;
  photoUrl?: string;
}

export const LEADERSHIP: LeadershipMember[] = [
  {
    id: 'evil-boss',
    ign: 'EVIL•BOSS',
    title: 'Boss Boyoy · Clan Founder',
    roleDetail: 'Overall Clan Commander, Scrimmage Authority & Teamfight Oversight',
    fbUrl: 'https://www.facebook.com/BossBoyoy18',
    photoUrl: '/assets/aistudio/BOSS_9d655425.jpg',
  },
  {
    id: 'evil-clair',
    ign: 'EVIL•CLAIR',
    title: 'Co-Leader · Operations',
    roleDetail: 'Clan Administration, Division Coordination & Roster Governance',
    fbUrl: 'https://www.facebook.com/keisishin.canasa/',
    photoUrl: '/assets/aistudio/CLAIR_1ead9c72.jpg',
  },
  {
    id: 'renel-eyana',
    ign: 'RENEL EYANA',
    title: 'Discord Developer',
    roleDetail: 'Discord Architecture, Server Automation & Community Infrastructure',
    fbUrl: 'https://www.facebook.com/ne1z.gg',
  },
  {
    id: 'evil-tian',
    ign: 'EVIL•TIAN',
    title: 'Web Developer | Graphic Artist',
    roleDetail: 'Website Development, Visual Direction & Clan Graphic Design',
    fbUrl: 'https://www.facebook.com/profile.php?id=61594997702055',
    photoUrl: '/assets/aistudio/TIAN_bfce21e3.png',
  },
];

export interface DivisionLeader {
  id: string;
  ign: string;
  division: string;
}

export const DIVISION_LEADERS: DivisionLeader[] = [
  { id: 'jesi', ign: 'EVIL•JESI', division: 'Division Leader' },
  { id: 'denz', ign: 'EVIL•DENZ', division: 'Division Leader' },
  { id: 'syxul', ign: 'EVIL•SyXUL', division: 'Division Leader' },
  { id: 'azumi', ign: 'EVIL•AZUMI', division: 'Division Leader' },
  { id: 'hera', ign: 'EVIL•HERA', division: 'Division Leader' },
  { id: 'lukas', ign: 'EVIL•LUKAS', division: 'Division Leader' },
];

export interface ModeratorMember {
  id: string;
  ign: string;
  scope: string;
  fbUrl?: string;
}

export const MODERATORS: ModeratorMember[] = [
  {
    id: 'sai',
    ign: 'EVIL•SAI',
    scope: 'Clan Moderator & Official Support Contact',
    fbUrl: 'https://www.facebook.com/jhosent.camonias',
  },
  {
    id: 'lyn',
    ign: 'EVIL•LYN',
    scope: 'Clan Moderator & Community Enforcement',
  },
  {
    id: 'unnie',
    ign: 'EVIL•UNNIE',
    scope: 'Clan Moderator & Girls Division Oversight',
  },
];

export interface MajorSponsorItem {
  id: string;
  name: string;
  tier: string;
  description: string;
  link: string;
  displayOrder: number;
  isActive: boolean;
}

// EVIL NONE is permanently excluded from Major Sponsors
export const DEFAULT_MAJOR_SPONSORS: MajorSponsorItem[] = [
  {
    id: 'evil-yaads',
    name: 'EVIL•YAADS',
    tier: 'Major Sponsor',
    description: 'Official Major Sponsor supporting Evil Nation clan events and Teamfight squads.',
    link: '',
    displayOrder: 1,
    isActive: true,
  },
  {
    id: 'evil-maeden',
    name: 'EVIL•MAEDEN',
    tier: 'Major Sponsor',
    description: 'Official Major Sponsor backing Evil Nation competitive scrimmages and community prizes.',
    link: '',
    displayOrder: 2,
    isActive: true,
  },
  {
    id: 'evil-elvis',
    name: 'EVIL•ELVIS',
    tier: 'Major Sponsor',
    description: 'Official Major Sponsor powering Evil Nation operations and Teamfight division support.',
    link: '',
    displayOrder: 3,
    isActive: true,
  },
];

export interface TeamfightSquadItem {
  id: string;
  squadName: string;
  category: 'pool' | 'squad';
  displayOrder: number;
  players: string[];
}

export const OFFICIAL_TEAMFIGHT_ROSTERS: TeamfightSquadItem[] = [
  {
    id: 'superteam',
    squadName: 'SUPERTEAM',
    category: 'squad',
    displayOrder: 1,
    players: ['EVIL•444', 'EVIL•SHO', 'EVIL•DANZU', 'EVIL•HOWL', 'EVIL•AINA'],
  },
  {
    id: 'mainteam-boys',
    squadName: 'MAINTEAM (BOYS)',
    category: 'squad',
    displayOrder: 2,
    players: ['EVIL•ANOY', 'EVIL•MAXX', 'EVIL•SORA', 'EVIL•000', 'EVIL•NOISY'],
  },
  {
    id: 'mainteam-girls',
    squadName: 'MAINTEAM (GIRLS)',
    category: 'squad',
    displayOrder: 3,
    players: ['EVIL•UNNIE', 'EVIL•—RAI', 'EVIL•YSAH'],
  },
  {
    id: 'team-1',
    squadName: 'TEAM 1',
    category: 'squad',
    displayOrder: 4,
    players: ['EVIL•PRIME', 'EVIL•SEEE', 'EVIL•JOK3R`', 'EVIL•XAB', 'EVIL•AKANE'],
  },
  {
    id: 'team-2',
    squadName: 'TEAM 2',
    category: 'squad',
    displayOrder: 5,
    players: ['EVIL•KNOX', 'EVIL•DREYY', 'EVIL•HYU1', 'EVIL•LYN', 'EVIL•HERA'],
  },
  {
    id: 'sub-team',
    squadName: 'SUB TEAM',
    category: 'squad',
    displayOrder: 6,
    players: ['EVIL•JOK3R'],
  },
  {
    id: 'pool-boys',
    squadName: 'TEAMFIGHT PLAYERS — BOYS',
    category: 'pool',
    displayOrder: 7,
    players: [
      'EVIL•444',
      'EVIL•HOWL',
      'EVIL•SHO',
      'EVIL•DANZU',
      'EVIL•ANOY',
      'EVIL•GULAY',
      'EVIL•MAXX',
      'EVIL•PRIME',
      'EVIL•SEEE',
      'EVIL•Soap`',
      'EVIL•XAB',
      'EVIL•AKANE',
      'EVIL•ΛJ罪',
      'EVIL•KNOX',
      'EVIL•DREYY',
      'EVIL•HYU1',
      'EVIL•SORA',
      'EVIL•JOK3R',
      'EVIL•000',
      'EVIL•SHIN',
      'EVIL•NOISY',
      'EVIL•DAIKI',
    ],
  },
  {
    id: 'pool-girls',
    squadName: 'TEAMFIGHT PLAYERS — GIRLS',
    category: 'pool',
    displayOrder: 8,
    players: [
      'EVIL•UNNIE',
      'EVIL•—RAI',
      'EVIL•AINA',
      'EVIL•YSAH',
      'EVIL•LYN',
      'EVIL•CLAIR',
      'EVIL•HERA',
    ],
  },
];

export interface FightingFieldMap {
  id: string;
  name: string;
  games: number;
  image: string;
  brief: string;
}

export const FIGHTING_FIELD_MAPS: FightingFieldMap[] = [
  {
    id: 'forgotten',
    name: 'Forgotten',
    games: 2,
    image: '/src/assets/images/map_forgotten_1796875809728.jpg',
    brief: 'Close-to-mid ruin sightlines with bunker rotations. Games 1 & 2.',
  },
  {
    id: 'wheat',
    name: 'Wheat',
    games: 2,
    image: '/src/assets/images/map_wheat_1796875809692.jpg',
    brief: 'Open-field flanking lanes around farmhouse compounds. Games 3 & 4.',
  },
  {
    id: 'old-town',
    name: 'Old Town',
    games: 2,
    image: '/src/assets/images/map_old_town_1796875808836.jpg',
    brief: 'Tight street corridors and archway choke points. Games 5 & 6.',
  },
];

export const SCRIMMAGE_RULES: string[] = [
  'NO MEDIC',
  'NO SWORD',
  'FULL TEAM MIC ONLY',
  'NO PLANK (DAGHAN BUGO ANI DILI KASABOT)',
  'NO MACRO/UNAUTHORIZED SOFTWARE (IF CAUGHT, BAN FROM FUTURE SCRIMMAGES)',
  'NO GHILLIE SUIT (AYAW MO PAG BINAYOT)',
  'DO NOT GET THE HEAL FROM SUPPLY (BAWAL INJECT SA SUPPLY BOX)',
  'NO TRASHTALK',
  'COMPLETE THE 6 GAMES (WAY MANG QUIT)',
  'STRICTLY NO SPECTATORS TO PROTECT PRIVACY FOR BOTH TEAMS (BISAN PAG I-LIVE NINYU, BAWAL SPECTATE!)',
];

export interface ScrimmageScheduleItem {
  id: string;
  crew: string;
  contactPersonName: string;
  contactPersonFb: string;
  scheduleDate: string;
  scheduleTime: string;
  lineup: string[];
  evilSquad: string;
  maps: string;
  rulesAgreed: boolean;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes: string;
  createdByUid: string;
}

export type MemberRoleGroup =
  | 'founder'
  | 'leadership'
  | 'division'
  | 'moderator'
  | 'boys'
  | 'girls';

export interface MemberPhotoItem {
  id: string;
  ign: string;
  roleGroup: MemberRoleGroup;
  roleLabel: string;
  imageUrl: string;
  caption: string;
  displayOrder: number;
}

export interface GalleryMemberEntry {
  memberId: string;
  ign: string;
  roleGroup: MemberRoleGroup;
  roleLabel: string;
  squads: string[];
  fbUrl?: string;
  displayOrder: number;
}

export function toSafeMemberId(prefix: string, ign: string): string {
  const clean = ign
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${prefix}-${clean || 'member'}`.slice(0, 80);
}

export function buildMemberGalleryDirectory(rosters: TeamfightSquadItem[]): GalleryMemberEntry[] {
  const squadLookup = new Map<string, string[]>();
  for (const r of rosters) {
    if (r.category !== 'squad') continue;
    for (const p of r.players) {
      const key = p.trim().toUpperCase();
      const existing = squadLookup.get(key) || [];
      if (!existing.includes(r.squadName)) {
        squadLookup.set(key, [...existing, r.squadName]);
      }
    }
  }

  const entries: GalleryMemberEntry[] = [];
  let order = 1;

  // 1. Founder & Leadership
  for (const leader of LEADERSHIP) {
    const isFounder = leader.id === 'evil-boss';
    entries.push({
      memberId: `lead-${leader.id}`,
      ign: leader.ign,
      roleGroup: isFounder ? 'founder' : 'leadership',
      roleLabel: leader.title,
      squads: squadLookup.get(leader.ign.toUpperCase()) || [],
      fbUrl: leader.fbUrl,
      displayOrder: order++,
    });
  }

  // 2. Division Leaders
  for (const div of DIVISION_LEADERS) {
    entries.push({
      memberId: `div-${div.id}`,
      ign: div.ign,
      roleGroup: 'division',
      roleLabel: div.division,
      squads: squadLookup.get(div.ign.toUpperCase()) || [],
      displayOrder: order++,
    });
  }

  // 3. Moderators
  for (const mod of MODERATORS) {
    entries.push({
      memberId: `mod-${mod.id}`,
      ign: mod.ign,
      roleGroup: 'moderator',
      roleLabel: mod.scope,
      squads: squadLookup.get(mod.ign.toUpperCase()) || [],
      fbUrl: mod.fbUrl,
      displayOrder: order++,
    });
  }

  // 4. Teamfight Boys Pool
  const boysPool = rosters.find((r) => r.id === 'pool-boys')?.players || [];
  for (const player of boysPool) {
    entries.push({
      memberId: toSafeMemberId('boys', player),
      ign: player,
      roleGroup: 'boys',
      roleLabel: 'Teamfight Boys',
      squads: squadLookup.get(player.trim().toUpperCase()) || [],
      displayOrder: order++,
    });
  }

  // 5. Teamfight Girls Pool
  const girlsPool = rosters.find((r) => r.id === 'pool-girls')?.players || [];
  for (const player of girlsPool) {
    entries.push({
      memberId: toSafeMemberId('girls', player),
      ign: player,
      roleGroup: 'girls',
      roleLabel: 'Teamfight Girls',
      squads: squadLookup.get(player.trim().toUpperCase()) || [],
      displayOrder: order++,
    });
  }

  return entries;
}

export interface UploadedGalleryPortrait {
  id: string;
  label: string;
  imageUrl: string;
}

export const GALLERY_UPLOADED_PORTRAITS: UploadedGalleryPortrait[] = [
  { id: 'portrait-1', label: 'Evil Nation Portrait #1', imageUrl: '/assets/aistudio/1_0e497bed.jpg' },
  { id: 'portrait-2', label: 'Evil Nation Portrait #2', imageUrl: '/assets/aistudio/2_44c60317.jpg' },
  { id: 'portrait-3', label: 'Evil Nation Portrait #3', imageUrl: '/assets/aistudio/3_17a8ea62.jpg' },
  { id: 'portrait-4', label: 'Evil Nation Portrait #4', imageUrl: '/assets/aistudio/4_4f4d4e7a.jpg' },
  { id: 'portrait-5', label: 'Evil Nation Portrait #5', imageUrl: '/assets/aistudio/5_b9b16f37.jpg' },
  { id: 'portrait-6', label: 'Evil Nation Portrait #6', imageUrl: '/assets/aistudio/6_70b6df35.jpg' },
  { id: 'portrait-7', label: 'Evil Nation Portrait #7', imageUrl: '/assets/aistudio/7_a1c58de9.jpg' },
  { id: 'portrait-8', label: 'Evil Nation Portrait #8', imageUrl: '/assets/aistudio/8_c885a39d.jpg' },
  { id: 'portrait-9', label: 'Evil Nation Portrait #9', imageUrl: '/assets/aistudio/9_da4d266e.jpg' },
  { id: 'portrait-10', label: 'Evil Nation Portrait #10', imageUrl: '/assets/aistudio/10_c6429e2d.jpg' },
  { id: 'portrait-11', label: 'EVIL•BOSS', imageUrl: '/assets/aistudio/BOSS_9d655425.jpg' },
  { id: 'portrait-12', label: 'Evil Nation Portrait #12', imageUrl: '/assets/aistudio/12_e89bbca1.jpg' },
  { id: 'portrait-13', label: 'Evil Nation Portrait #13', imageUrl: '/assets/aistudio/13_f322b6ae.jpg' },
  { id: 'portrait-14', label: 'Evil Nation Portrait #14', imageUrl: '/assets/aistudio/14_fbd4e905.jpg' },
  { id: 'portrait-15', label: 'Evil Nation Portrait #15', imageUrl: '/assets/aistudio/15_3479e42f.jpg' },
  { id: 'portrait-16', label: 'Evil Nation Portrait #16', imageUrl: '/assets/aistudio/16_c796d405.jpg' },
  { id: 'portrait-17', label: 'EVIL•CLAIR', imageUrl: '/assets/aistudio/CLAIR_1ead9c72.jpg' },
  { id: 'portrait-18', label: 'Evil Nation Portrait #18', imageUrl: '/assets/aistudio/18_a31821eb.jpg' },
  { id: 'portrait-19', label: 'Evil Nation Portrait #19', imageUrl: '/assets/aistudio/19_b9d78612.jpg' },
  { id: 'portrait-20', label: 'Evil Nation Portrait #20', imageUrl: '/assets/aistudio/20_5af9710a.jpg' },
  { id: 'portrait-21', label: 'Evil Nation Portrait #21', imageUrl: '/assets/aistudio/21_a33f214f.jpg' },
  {
    id: 'portrait-unnie',
    label: 'EVIL•UNNIE',
    imageUrl: '/assets/aistudio/233f013fd1e34ecb951a66f2a640b41c_4d72ac8a.png',
  },
  {
    id: 'portrait-tian',
    label: 'EVIL•TIAN',
    imageUrl: '/assets/aistudio/TIAN_bfce21e3.png',
  },
];

export const DEFAULT_MEMBER_PHOTOS: Record<string, string> = {
  'lead-evil-boss': '/assets/aistudio/BOSS_9d655425.jpg',
  'lead-evil-clair': '/assets/aistudio/CLAIR_1ead9c72.jpg',
  'lead-evil-tian': '/assets/aistudio/TIAN_bfce21e3.png',
  'girls-evil-clair': '/assets/aistudio/CLAIR_1ead9c72.jpg',
  'mod-unnie': '/assets/aistudio/233f013fd1e34ecb951a66f2a640b41c_4d72ac8a.png',
  'girls-evil-unnie': '/assets/aistudio/233f013fd1e34ecb951a66f2a640b41c_4d72ac8a.png',
};

export const RANK_OPTIONS = [
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Master',
  'Grandmaster',
  'Legend',
] as const;

export type GenderOption = 'Male' | 'Female';
export type PlaystyleOption = 'CUSTOM' | 'RANKED' | 'TEAMFIGHT';
export type AvailabilityOption = 'EVERYDAY' | 'OTHERS';

export interface CrewApplicationItem {
  id: string;
  ign: string;
  playerId: string;
  rank: string;
  facebookLink: string;
  age: number;
  gender: GenderOption;
  playstyle: PlaystyleOption;
  availability: AvailabilityOption;
  formerCrew: string;
  accountLevel: number;
  hasDiscord: boolean;
  withMic: boolean;
  accountViolations: boolean;
  cnAvailability: boolean;
  status: 'pending' | 'accepted' | 'declined';
  adminNotes: string;
  createdByUid: string;
}

export interface AchievementItem {
  id: string;
  title: string;
  opponentCrew: string;
  teamScore: string;
  roundsScore: string;
  mvpIgn: string;
  mvpStats: string;
  matchDate: string;
  lineup: string[];
  imageUrl: string;
  displayOrder: number;
}

export const OFFICIAL_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'win-ord-18-15',
    title: 'Teamfight Victory vs ORD',
    opponentCrew: 'ORD',
    teamScore: '18 - 15',
    roundsScore: '3 - 2',
    mvpIgn: 'EVIL•AK4N3',
    mvpStats: '6 Kills · 3 Assists · 1379 Damage',
    matchDate: 'Dec 09 · 19:55',
    lineup: ['EVIL•AK4N3', 'EVIL•KNOX', "EVIL•K'YOS", 'EVIL•DREYY', 'EVIL•1NEL'],
    imageUrl: '/assets/aistudio/image_918ad6e1.png',
    displayOrder: 1,
  },
  {
    id: 'win-ord-19-13',
    title: 'Teamfight Victory vs ORD',
    opponentCrew: 'ORD',
    teamScore: '19 - 13',
    roundsScore: '3 - 2',
    mvpIgn: 'EVIL•KNOX',
    mvpStats: '9 Kills · 1 Assist · 1742 Damage',
    matchDate: 'Dec 09 · 19:38',
    lineup: ['EVIL•KNOX', 'EVIL•DREYY', "EVIL•K'YOS", 'EVIL•1NEL', 'EVIL•HYU1'],
    imageUrl: '/assets/aistudio/image_13a5f4f5.png',
    displayOrder: 2,
  },
  {
    id: 'win-ord-15-3',
    title: 'Clean Sweep Victory vs ORD',
    opponentCrew: 'ORD',
    teamScore: '15 - 3',
    roundsScore: '3 - 0',
    mvpIgn: 'EVIL•DREYY',
    mvpStats: '6 Kills · 3 Assists · 1323 Damage',
    matchDate: 'Dec 09 · 19:21',
    lineup: ['EVIL•DREYY', 'EVIL•HYU1', 'EVIL•KNOX', "EVIL•K'YOS", 'EVIL•1NEL'],
    imageUrl: '/assets/aistudio/image_c8e37ee7.png',
    displayOrder: 3,
  },
  {
    id: 'win-lam-13-11',
    title: 'Teamfight Victory vs LAM',
    opponentCrew: 'LAM',
    teamScore: '13 - 11',
    roundsScore: '2 - 1',
    mvpIgn: 'EVIL•000',
    mvpStats: '6 Kills · 2 Assists · 1071 Damage',
    matchDate: 'Dec 08',
    lineup: ['EVIL•000', 'EVIL•DΛIKI', 'EVIL•SHINN', 'EVIL•AK4N3', 'EVIL•MAXXX'],
    imageUrl: '/assets/aistudio/image_dc9b901e.png',
    displayOrder: 4,
  },
  {
    id: 'win-lam-16-11',
    title: 'Teamfight Victory vs LAM',
    opponentCrew: 'LAM',
    teamScore: '16 - 11',
    roundsScore: '3 - 2',
    mvpIgn: 'EVIL•000',
    mvpStats: '5 Kills · 4 Assists · 857 Damage',
    matchDate: 'Dec 08 · 20:19',
    lineup: ['EVIL•000', 'EVIL•DΛIKI', 'EVIL•AK4N3', 'EVIL•SHINN', 'EVIL•MAXXX'],
    imageUrl: '/assets/aistudio/image_0cb99f0c.png',
    displayOrder: 5,
  },
  {
    id: 'win-nbyx-17-6',
    title: 'Dominant Victory vs NBYX',
    opponentCrew: 'NBYX',
    teamScore: '17 - 6',
    roundsScore: '3 - 1',
    mvpIgn: 'EVIL•UNNIE',
    mvpStats: '7 Kills · 1 Assist · 978 Damage',
    matchDate: 'Dec 07 · 22:44',
    lineup: ['EVIL•UNNIE', 'EVIL•AK4N3', 'EVIL•ANOY', 'EVIL•HOWL'],
    imageUrl: '/assets/aistudio/image_5d335c7e.png',
    displayOrder: 6,
  },
  {
    id: 'win-nbyx-13-7',
    title: 'Teamfight Victory vs NBYX',
    opponentCrew: 'NBYX',
    teamScore: '13 - 7',
    roundsScore: '2 - 0',
    mvpIgn: 'EVIL•HOWL',
    mvpStats: '6 Kills · 2 Assists · 1135 Damage',
    matchDate: 'Dec 07 · 22:27',
    lineup: ['EVIL•HOWL', 'EVIL•MNTΛS', 'EVIL•ANOY', 'EVIL•AK4N3', 'EVIL•UNNIE'],
    imageUrl: '/assets/aistudio/image_63565c5d.png',
    displayOrder: 7,
  },
  {
    id: 'win-nbyx-20-13',
    title: 'High-Kill Victory vs NBYX',
    opponentCrew: 'NBYX',
    teamScore: '20 - 13',
    roundsScore: '2 - 2',
    mvpIgn: 'EVIL•ANOY',
    mvpStats: '6 Kills · 1 Assist · 1568 Damage',
    matchDate: 'Dec 07 · 06:14',
    lineup: ['EVIL•ANOY', 'EVIL•HOWL', 'EVIL•AK4N3', 'EVIL•UNNIE', 'EVIL•MAXXX'],
    imageUrl: '/assets/aistudio/image_f71652f4.png',
    displayOrder: 8,
  },
  {
    id: 'win-astr-18-11',
    title: 'Teamfight Victory vs ASTR',
    opponentCrew: 'ASTR',
    teamScore: '18 - 11',
    roundsScore: '2 - 1',
    mvpIgn: 'EVIL•DA1KI',
    mvpStats: '9 Kills · 3 Assists · 1745 Damage',
    matchDate: 'Dec 07 · 20:11',
    lineup: ['EVIL•DA1KI', 'EVIL•SORA', 'EVIL•XAB', 'EVIL•UNNIE', 'EVIL•—KURT'],
    imageUrl: '/assets/aistudio/image_395a2863.png',
    displayOrder: 9,
  },
  {
    id: 'win-pom-13-7-aina',
    title: 'Teamfight Victory vs POM',
    opponentCrew: 'POM',
    teamScore: '13 - 7',
    roundsScore: '3 - 1',
    mvpIgn: 'EVIL•YSHA',
    mvpStats: '4 Kills · 2 Assists · 995 Damage',
    matchDate: 'Dec 07 · 20:27',
    lineup: ['EVIL•YSHA', 'EVIL•HOWL', 'EVIL•AINA', 'EVIL•`000', 'EVIL•444何'],
    imageUrl: '/assets/aistudio/image_3451fafe.png',
    displayOrder: 10,
  },
  {
    id: 'win-pom-13-7-444',
    title: 'Teamfight Victory vs POM (POV)',
    opponentCrew: 'POM',
    teamScore: '13 - 7',
    roundsScore: '3 - 1',
    mvpIgn: 'EVIL•YSHA',
    mvpStats: '4 Kills · 2 Assists · 995 Damage',
    matchDate: 'Dec 07 · 00:25',
    lineup: ['EVIL•YSHA', 'EVIL•HOWL', 'EVIL•AINA', 'EVIL•`000', 'EVIL•444何'],
    imageUrl: '/assets/aistudio/image_48aae0e5.png',
    displayOrder: 11,
  },
  {
    id: 'win-pom-21-13',
    title: 'Teamfight Victory vs POM',
    opponentCrew: 'POM',
    teamScore: '21 - 13',
    roundsScore: '2 - 2',
    mvpIgn: 'EVIL•YSHA',
    mvpStats: '6 Kills · 2 Assists · 1543 Damage',
    matchDate: 'Dec 07 · 00:43',
    lineup: ['EVIL•YSHA', 'EVIL•`000', 'EVIL•444何', 'EVIL•HOWL', 'EVIL•AINA'],
    imageUrl: '/assets/aistudio/image_1537ac5a.png',
    displayOrder: 12,
  },
];




