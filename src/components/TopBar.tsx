import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  FastForward,
  Loader2,
  Menu,
  Monitor,
  Moon,
  PanelRightClose,
  PanelRightOpen,
  Sun,
} from 'lucide-react';
import {
  BackendMode,
  ConnectionStatus,
  ModuleId,
  ProfileId,
  ReadinessBreakdown,
  StudentState,
  ThemeMode,
} from '../types/careeros';

interface TopBarProps {
  profile: StudentState;
  allProfiles: StudentState[];
  activeModule: ModuleId;
  breakdown: ReadinessBreakdown;
  agentOpen: boolean;
  mobileNavOpen: boolean;
  n8nMode: BackendMode;
  n8nUrl: string;
  n8nStatus: ConnectionStatus;
  isSimulating30Days: boolean;
  simulationDayLabel: string | null;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  onCycleTheme: () => void;
  onSimulate30Days: () => void;
  onOpenN8nModal: () => void;
  onSelectProfile: (id: ProfileId) => void;
  onToggleAgent: () => void;
  onToggleMobileNav: () => void;
  onNavigateModule: (id: ModuleId) => void;
}

const MODULE_TITLES: Record<ModuleId, string> = {
  discover: '01. Discover',
  roadmap: '02. Roadmap',
  learn: '03. Learn & Upskill',
  build: '04. Build & Showcase',
  opportunities: '05. Opportunities',
  identity: '06. Professional Identity',
  jobs: '07. Internships & Jobs',
};

export const TopBar: React.FC<TopBarProps> = ({
  profile,
  allProfiles,
  activeModule,
  breakdown,
  agentOpen,
  mobileNavOpen,
  n8nMode,
  n8nUrl,
  n8nStatus,
  isSimulating30Days,
  simulationDayLabel,
  themeMode,
  resolvedTheme,
  onCycleTheme,
  onSimulate30Days,
  onOpenN8nModal,
  onSelectProfile,
  onToggleAgent,
  onToggleMobileNav,
  onNavigateModule,
}) => {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [scoreBreakdownOpen, setScoreBreakdownOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (scoreRef.current && !scoreRef.current.contains(e.target as Node)) {
        setScoreBreakdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isN8nConnected =
    n8nMode === 'live' && Boolean(n8nUrl.trim()) && n8nStatus === 'connected';
  const isN8nLiveReady =
    n8nMode === 'live' && Boolean(n8nUrl.trim()) && n8nStatus !== 'error';

  const breakdownRows: Array<{ id: ModuleId; label: string; score: number }> = [
    { id: 'discover', label: '01. Track Clarity', score: breakdown.discover },
    { id: 'roadmap', label: '02. Roadmap Execution', score: breakdown.roadmap },
    { id: 'learn', label: '03. Skill Mastery', score: breakdown.learn },
    { id: 'build', label: '04. Proof-of-Work', score: breakdown.build },
    { id: 'opportunities', label: '05. Events & Sprints', score: breakdown.opportunities },
    { id: 'identity', label: '06. Identity Sync', score: breakdown.identity },
    { id: 'jobs', label: '07. Role Match Avg', score: breakdown.jobs },
  ];

  const themeLabel =
    themeMode === 'system' ? 'Auto' : themeMode === 'dark' ? 'Dark' : 'Light';

  const themeTitle =
    themeMode === 'system'
      ? `Theme: Auto (following device ${resolvedTheme} mode) — click to switch to Light`
      : themeMode === 'light'
      ? 'Theme: Light — click to switch to Dark'
      : 'Theme: Dark — click to switch to Auto device sync';

  const n8nStatusLabel = isN8nConnected
    ? 'Connected'
    : n8nMode === 'live' && n8nStatus === 'error'
    ? 'Error'
    : isN8nLiveReady
    ? 'Live (Unverified)'
    : 'Demo Mode';

  return (
    <header className="h-14 bg-[#FFFFFF] dark:bg-[#18181B] border-b border-[#E4E4E7] dark:border-[#27272A] px-4 lg:px-6 flex items-center justify-between gap-4 shrink-0 z-30">
      {/* Left Zone: Mobile menu + Brand + Active Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onToggleMobileNav}
          className="lg:hidden p-2 -ml-2 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded-md hover:bg-[#F4F2ED] dark:hover:bg-[#222226] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
          aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileNavOpen}
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('discover')}
          aria-label="CareerOS home — Go to Discover module"
          className="font-display text-base font-bold tracking-tight text-[#18181B] dark:text-[#FAFAFA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 rounded"
        >
          CareerOS
        </button>

        <span className="hidden sm:inline text-[#52525B] dark:text-[#A1A1AA]" aria-hidden="true">
          /
        </span>

        <span className="hidden sm:inline text-sm font-medium text-[#52525B] dark:text-[#A1A1AA] truncate">
          {MODULE_TITLES[activeModule]}
        </span>
      </div>

      {/* Right Zone: Theme Toggle + Simulate 30 Days + n8n Backend Status Pill + Live Readiness Score + Demo Student Profile Switcher + Agent Toggle */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onCycleTheme}
          title={themeTitle}
          aria-label={themeTitle}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] hover:border-[#B45309] dark:hover:border-[#F59E0B] text-xs font-medium text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
        >
          {themeMode === 'system' ? (
            <Monitor className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
          ) : themeMode === 'dark' ? (
            <Moon className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
          ) : (
            <Sun className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B] shrink-0" aria-hidden="true" />
          )}
          <span className="hidden xl:inline">{themeLabel}</span>
        </button>

        <button
          type="button"
          onClick={onSimulate30Days}
          disabled={isSimulating30Days}
          title="Animate 30 days of cross-module progress across Learn, Build, Identity, and Jobs"
          aria-label={
            isSimulating30Days && simulationDayLabel
              ? `Simulating 30 days of progress: ${simulationDayLabel}`
              : 'Simulate 30 days of progress'
          }
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
            isSimulating30Days
              ? 'bg-[#FAF9F6] dark:bg-[#222226] border-[#B45309] dark:border-[#F59E0B] text-[#B45309] dark:text-[#F59E0B]'
              : 'bg-[#FAF9F6] dark:bg-[#111113] border-[#E4E4E7] dark:border-[#27272A] text-[#52525B] dark:text-[#A1A1AA] hover:border-[#B45309] dark:hover:border-[#F59E0B] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
          }`}
        >
          {isSimulating30Days ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
          ) : (
            <FastForward className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B]" aria-hidden="true" />
          )}
          <span className="hidden md:inline font-mono tabular-nums">
            {isSimulating30Days && simulationDayLabel
              ? simulationDayLabel
              : 'Simulate 30 Days'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenN8nModal}
          aria-haspopup="dialog"
          aria-label={`n8n Backend Status: ${n8nStatusLabel}. Open configuration`}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
            isN8nConnected
              ? 'bg-[#F0FDF4] dark:bg-emerald-950/50 border-[#BBF7D0] dark:border-emerald-700/50 text-[#166534] dark:text-emerald-300 hover:bg-[#DCFCE7] dark:hover:bg-emerald-950/80'
              : n8nMode === 'live' && n8nStatus === 'error'
              ? 'bg-[#FEF2F2] dark:bg-red-950/50 border-[#FECACA] dark:border-red-800/60 text-[#991B1B] dark:text-red-300 hover:bg-[#FEE2E2]'
              : 'bg-[#FFFBEB] dark:bg-amber-950/40 border-[#FDE68A] dark:border-amber-700/50 text-[#92400E] dark:text-amber-300 hover:bg-[#FEF3C7] dark:hover:bg-amber-950/70'
          }`}
          title="Configure n8n Production Webhook backend"
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isN8nConnected
                ? 'bg-[#16A34A] dark:bg-emerald-400'
                : n8nMode === 'live' && n8nStatus === 'error'
                ? 'bg-[#DC2626] dark:bg-red-400'
                : 'bg-[#B45309] dark:bg-[#F59E0B]'
            }`}
            aria-hidden="true"
          />
          <span className="hidden xl:inline">n8n Backend:</span>
          <span>{n8nStatusLabel}</span>
        </button>

        {/* Live Clarity & Readiness Score */}
        <div className="relative" ref={scoreRef}>
          <button
            type="button"
            onClick={() => setScoreBreakdownOpen((prev) => !prev)}
            className="flex items-center gap-3 px-3 py-1.5 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF9F6] dark:bg-[#111113] hover:border-[#D4D4D8] dark:hover:border-[#3F3F46] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            aria-expanded={scoreBreakdownOpen}
            aria-haspopup="true"
            aria-label={`Clarity and Readiness Score: ${breakdown.overall}%. Toggle readiness breakdown`}
          >
            <span className="text-xs text-[#52525B] dark:text-[#A1A1AA] hidden md:inline">
              Clarity &amp; Readiness
            </span>
            <div
              className="w-16 h-1.5 bg-[#E4E4E7] dark:bg-[#27272A] rounded-full overflow-hidden hidden sm:block"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[#D97706] transition-all duration-300"
                style={{ width: `${breakdown.overall}%` }}
              />
            </div>
            <span className="font-mono text-xs font-medium tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
              {breakdown.overall}%
            </span>
          </button>

          {scoreBreakdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg shadow-lg p-4 z-50">
              <div className="flex items-baseline justify-between pb-3 mb-3 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <span className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA]">
                  Live Readiness Breakdown
                </span>
                <span className="font-mono text-sm font-medium tabular-nums text-[#B45309] dark:text-[#F59E0B]">
                  {breakdown.overall}%
                </span>
              </div>
              <div className="space-y-2.5">
                {breakdownRows.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => {
                      onNavigateModule(row.id);
                      setScoreBreakdownOpen(false);
                    }}
                    className="w-full text-left group rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[#52525B] dark:text-[#A1A1AA] group-hover:text-[#18181B] dark:group-hover:text-[#FAFAFA] transition-colors">
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#18181B] dark:text-[#FAFAFA]">
                        {row.score}%
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#F4F2ED] dark:bg-[#222226] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#18181B] dark:bg-[#FAFAFA] group-hover:bg-[#D97706] transition-all duration-200"
                        style={{ width: `${row.score}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Demo Student Profile Switcher */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-md border border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#111113] hover:bg-[#FAF9F6] dark:hover:bg-[#222226] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 whitespace-nowrap shrink-0"
            aria-expanded={profileMenuOpen}
            aria-haspopup="true"
            aria-label={`Active student profile: ${profile.shortLabel}. Switch demo student profile`}
          >
            <img
              src={profile.avatarPath}
              alt={`Profile photo of ${profile.name}`}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded object-cover border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-[#F4F2ED] dark:bg-[#222226]"
            />
            <span className="text-xs font-medium text-[#18181B] dark:text-[#FAFAFA] hidden sm:inline max-w-[190px] truncate">
              {profile.shortLabel}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#52525B] dark:text-[#A1A1AA] shrink-0" aria-hidden="true" />
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-[#FFFFFF] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] rounded-lg shadow-lg p-2 z-50">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA] border-b border-[#E4E4E7] dark:border-[#27272A] mb-1">
                Switch Demo Student Profile
              </div>
              {allProfiles.map((p) => {
                const isSelected = p.id === profile.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectProfile(p.id);
                      setProfileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-md text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-[#FAF9F6] dark:bg-[#222226]'
                        : 'hover:bg-[#FAF9F6] dark:hover:bg-[#222226]'
                    }`}
                  >
                    <img
                      src={p.avatarPath}
                      alt={`Profile photo of ${p.name}`}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded object-cover border border-[#E4E4E7] dark:border-[#27272A] shrink-0 bg-[#F4F2ED] dark:bg-[#222226]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] truncate">
                        {p.shortLabel}
                      </div>
                      <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate">
                        {p.name} · {p.year}
                      </div>
                    </div>
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F59E0B] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Career Agent Drawer Toggle */}
        <button
          type="button"
          onClick={onToggleAgent}
          aria-expanded={agentOpen}
          aria-label={agentOpen ? 'Collapse AI Career Agent drawer' : 'Open AI Career Agent drawer'}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
            agentOpen
              ? 'bg-[#18181B] dark:bg-[#FAFAFA] text-[#FFFFFF] dark:text-[#111113] border-[#18181B] dark:border-[#FAFAFA]'
              : 'bg-[#FFFFFF] dark:bg-[#111113] text-[#18181B] dark:text-[#FAFAFA] border-[#E4E4E7] dark:border-[#27272A] hover:bg-[#FAF9F6] dark:hover:bg-[#222226]'
          }`}
        >
          {agentOpen ? (
            <PanelRightClose className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <PanelRightOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden md:inline">Career Agent</span>
        </button>
      </div>
    </header>
  );
};
