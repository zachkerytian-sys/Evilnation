import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { EVIL_NATION_LOGO } from '../data/evilNationData';

export type ActivePage = 'home' | 'gallery' | 'achievements' | 'scrimmage' | 'join' | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  user: User | null;
  isAdmin: boolean;
  onSignIn: () => void;
}

export function Navbar({ activePage, onNavigate, user, isAdmin, onSignIn }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (page: ActivePage, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(page, sectionId);
  };

  const primaryActionLabel = isAdmin
    ? 'Admin Console'
    : user
      ? 'Account'
      : 'Admin Sign In';

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (user) {
      onNavigate('admin');
    } else {
      onSignIn();
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#09090B]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand mark & single-line wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('home', 'top')}
          className="inline-flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-red-500 transition-colors cursor-pointer"
        >
          <img
            src={EVIL_NATION_LOGO}
            alt="Evil Nation emblem"
            referrerPolicy="no-referrer"
            className="w-9 h-9 object-contain shrink-0"
          />
          <span>EVIL NATION</span>
        </button>

        {/* Zone 2: Concise single-line text links */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-zinc-400">
          <button
            type="button"
            onClick={() => handleNavClick('home', 'leadership')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white cursor-pointer ${
              activePage === 'home' ? 'text-zinc-200' : ''
            }`}
          >
            Leadership
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'teamfight')}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white cursor-pointer"
          >
            Teamfight
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('achievements')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePage === 'achievements'
                ? 'text-red-500 underline underline-offset-8 decoration-2'
                : 'hover:text-white'
            }`}
          >
            Achievements
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('gallery')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePage === 'gallery'
                ? 'text-red-500 underline underline-offset-8 decoration-2'
                : 'hover:text-white'
            }`}
          >
            Gallery
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('scrimmage')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePage === 'scrimmage'
                ? 'text-red-500 underline underline-offset-8 decoration-2'
                : 'hover:text-white'
            }`}
          >
            Scrimmages
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('join')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePage === 'join'
                ? 'text-red-500 underline underline-offset-8 decoration-2'
                : 'hover:text-white'
            }`}
          >
            Join Crew
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className={`hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'admin'
                ? 'bg-zinc-100 text-zinc-950 hover:bg-white'
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            {primaryActionLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-700 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-[#0D0D10] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNavClick('home', 'leadership')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Leadership & Divisions
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'sponsors')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Major Sponsors
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'teamfight')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Teamfight Rosters
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('achievements')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Achievements
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('gallery')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Member Gallery
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('scrimmage')}
            className="block w-full text-left px-3 py-2.5 text-sm font-semibold text-red-400 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Scrimmage Schedule
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('join')}
            className="block w-full text-left px-3 py-2.5 text-sm font-semibold text-red-400 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Join Crew
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('home', 'support')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-800/60 rounded-md cursor-pointer"
          >
            Contact Support
          </button>
          <div className="pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full px-4 py-2.5 text-sm font-semibold bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors cursor-pointer"
            >
              {primaryActionLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
