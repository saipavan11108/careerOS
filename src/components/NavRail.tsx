import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  FileText,
  Hammer,
  Map as MapIcon,
  Sparkles,
  X,
} from 'lucide-react';
import { CAREER_TRACKS } from '../data/mockProfiles';
import { ModuleId, ReadinessBreakdown, StudentState } from '../types/careeros';
import { getModuleBadgeText } from '../utils/readiness';

interface NavRailProps {
  profile: StudentState;
  activeModule: ModuleId;
  breakdown: ReadinessBreakdown;
  agentOpen: boolean;
  mobileOpen: boolean;
  onSelectModule: (id: ModuleId) => void;
  onToggleAgent: () => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ModuleId;
  index: string;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  {
    id: 'discover',
    index: '01',
    label: 'Discover',
    subtitle: 'Clarity Engine',
    icon: Compass,
  },
  {
    id: 'roadmap',
    index: '02',
    label: 'Roadmap',
    subtitle: 'Dynamic Milestones',
    icon: MapIcon,
  },
  {
    id: 'learn',
    index: '03',
    label: 'Learn & Upskill',
    subtitle: 'Targeted Queue',
    icon: BookOpen,
  },
  {
    id: 'build',
    index: '04',
    label: 'Build & Showcase',
    subtitle: 'Proof-of-Work',
    icon: Hammer,
  },
  {
    id: 'opportunities',
    index: '05',
    label: 'Opportunities',
    subtitle: 'Hackathons & Events',
    icon: Calendar,
  },
  {
    id: 'identity',
    index: '06',
    label: 'Identity',
    subtitle: 'Auto-Sync Resume',
    icon: FileText,
  },
  {
    id: 'jobs',
    index: '07',
    label: 'Internships & Jobs',
    subtitle: 'Readiness-Matched',
    icon: Briefcase,
  },
];

export const NavRail: React.FC<NavRailProps> = ({
  profile,
  activeModule,
  breakdown,
  agentOpen,
  mobileOpen,
  onSelectModule,
  onToggleAgent,
  onCloseMobile,
}) => {
  const activeTrack = CAREER_TRACKS.find((t) => t.id === profile.targetTrack);

  const railContent = (
    <div className="h-full flex flex-col justify-between bg-[#FAF9F6] dark:bg-[#111113] border-r border-[#E4E4E7] dark:border-[#27272A] w-[252px] select-none">
      <div className="p-3 overflow-y-auto">
        <div className="flex items-center justify-between px-2.5 pb-2 mb-1">
          <span className="text-[11px] font-medium text-[#52525B] dark:text-[#A1A1AA]">
            Connected Stages
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 text-[#52525B] dark:text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-[#FAFAFA] rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="space-y-0.5" aria-label="CareerOS Modules">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const badgeText = getModuleBadgeText(item.id, profile, breakdown);

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectModule(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-md text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                  isActive
                    ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#27272A]'
                    : 'text-[#52525B] dark:text-[#A1A1AA] border border-transparent hover:bg-[#F4F2ED] dark:hover:bg-[#222226] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    aria-hidden={true}
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#B45309] dark:text-[#F59E0B]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium leading-tight truncate">
                      <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] mr-1.5 tabular-nums">
                        {item.index}
                      </span>
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    isActive ? 'text-[#B45309] dark:text-[#F59E0B] font-semibold' : 'text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                >
                  {badgeText}
                </span>
              </button>
            );
          })}

          {/* Stage 08: Career Agent Drawer link */}
          <div className="pt-2 mt-2 border-t border-[#E4E4E7] dark:border-[#27272A]">
            <button
              type="button"
              aria-expanded={agentOpen}
              aria-label={`08 AI Career Agent — ${agentOpen ? 'Open' : 'Hidden'}. Toggle AI Career Agent drawer`}
              onClick={() => {
                onToggleAgent();
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-md text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:focus-visible:outline-amber-400 ${
                agentOpen
                  ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#18181B] dark:text-[#FAFAFA] border border-[#E4E4E7] dark:border-[#27272A]'
                  : 'text-[#52525B] dark:text-[#A1A1AA] border border-transparent hover:bg-[#F4F2ED] dark:hover:bg-[#222226] hover:text-[#18181B] dark:hover:text-[#FAFAFA]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles
                  aria-hidden="true"
                  className={`w-4 h-4 shrink-0 ${
                    agentOpen ? 'text-[#B45309] dark:text-[#F59E0B]' : 'text-[#52525B] dark:text-[#A1A1AA]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium leading-tight truncate">
                    <span className="font-mono text-[11px] text-[#52525B] dark:text-[#A1A1AA] mr-1.5 tabular-nums">
                      08
                    </span>
                    AI Career Agent
                  </div>
                  <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] truncate mt-0.5">
                    Central Nervous System
                  </div>
                </div>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#52525B] dark:text-[#A1A1AA] shrink-0">
                {agentOpen ? 'Open' : 'Hidden'}
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Student Context Footer */}
      <div className="p-3.5 border-t border-[#E4E4E7] dark:border-[#27272A] bg-[#FFFFFF] dark:bg-[#18181B]">
        <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mb-1">Active Focus Track</div>
        <div className="text-xs font-semibold text-[#18181B] dark:text-[#FAFAFA] truncate">
          {activeTrack?.name ?? 'Select Track'}
        </div>
        <div className="text-[11px] text-[#52525B] dark:text-[#A1A1AA] mt-1 flex items-center gap-1.5 truncate">
          <span>{profile.name}</span>
          <span aria-hidden="true">·</span>
          <span>{profile.calibration.trackLocked ? 'Locked' : 'Exploring'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-full" aria-label="Primary Module Sidebar">
        {railContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
        >
          <div
            className="fixed inset-0 bg-[#18181B]/30 dark:bg-black/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full" aria-label="Mobile Module Sidebar">
            {railContent}
          </aside>
        </div>
      )}
    </>
  );
};
