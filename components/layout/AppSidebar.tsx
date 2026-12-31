'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  Plus, PanelLeftClose, PanelLeftOpen, Settings, Sun, Moon, Monitor,
  MessageSquare, Check, Loader2, MoreHorizontal, Pencil, Trash2, Menu, X,
  FileText, HelpCircle, Lightbulb, Search, Layout, Palette, Users, GitBranch, AlertTriangle,
  History, ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { HoverCard, HoverCardTrigger, HoverCardContent } from '@/components/ui/hover-card';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { useProjects } from '@/hooks/useProjects';
import { useWorkspaceContext } from '@/lib/workspace-context';
import { SECTION_META, SectionMeta } from '@/lib/constants';
import { Project, SectionStatus, SectionType } from '@/lib/types';
import * as storage from '@/lib/storage';

const SECTION_ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  FileText, HelpCircle, Lightbulb, Search, Layout, Palette, Users, GitBranch, AlertTriangle,
};

function getTimeAgo(dateString: string): string {
  const diffMs = Date.now() - new Date(dateString).getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString();
}

function StatusDot({ status, outdated }: { status?: SectionStatus; outdated?: boolean }) {
  if (outdated) return <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />;
  if (status === 'done') return <Check className="h-3 w-3 text-green-500 shrink-0" />;
  if (status === 'generating') return <Loader2 className="h-3 w-3 animate-spin shrink-0" />;
  return <div className="h-1.5 w-1.5 rounded-full border border-muted-foreground/40 shrink-0" />;
}

export function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { projects, deleteProject, renameProject, refresh } = useProjects();
  const workspace = useWorkspaceContext();

  useEffect(() => {
    refresh();
  }, [pathname, refresh]);

  const [collapsed, setCollapsed] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  useEffect(() => {
    setCollapsed(storage.getSidebarCollapsed());
    setMounted(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // On mobile the sidebar is an off-canvas drawer, not a persistent rail, so
  // it should always render fully expanded regardless of the desktop collapse preference.
  const effectiveCollapsed = isMobile ? false : collapsed;

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      storage.setSidebarCollapsed(next);
      return next;
    });
  }, []);

  const activeProjectId = pathname?.startsWith('/project/') ? pathname.split('/')[2] : null;

  // Auto-expand whichever project you open - but this only ever *sets* the
  // expanded id, it never clears it, so navigating away (e.g. to Settings)
  // doesn't collapse it. That's the actual fix for the reported bug: the
  // section list used to be derived straight from the URL (`project.id ===
  // activeProjectId`), so it vanished the instant the URL didn't match any
  // project - independent state here means it just stays where you left it.
  useEffect(() => {
    if (activeProjectId) setExpandedProjectId(activeProjectId);
  }, [activeProjectId]);

  const toggleExpanded = useCallback((id: string) => {
    setExpandedProjectId((prev) => (prev === id ? null : id));
  }, []);

  const sorted = [...projects].sort(
    (a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
  );

  // Warm /project/[id] route in the background while on /settings or /
  useEffect(() => {
    if (!mounted || projects.length === 0) return;
    const recent = [...projects]
      .sort((a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime())
      .slice(0, 3);
    recent.forEach((p) => router.prefetch(`/project/${p.id}`));
  }, [mounted, projects, router]);

  const handleRenameCommit = useCallback((id: string) => {
    const trimmed = editValue.trim();
    if (trimmed) renameProject(id, trimmed);
    setEditingId(null);
  }, [editValue, renameProject]);

  const handleDelete = useCallback((id: string) => {
    if (!confirm('Delete this project? This cannot be undone.')) return;
    deleteProject(id);
    if (activeProjectId === id) router.push('/');
  }, [deleteProject, activeProjectId, router]);

  const handleNavigateToProject = useCallback((id: string) => {
    router.push(`/project/${id}`);
    setMobileOpen(false);
  }, [router]);

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false);
  }, []);

  const handleSelectSection = useCallback((project: Project, key: SectionType | 'general') => {
    if (project.id === activeProjectId) {
      workspace.setActiveTab(key);
    } else {
      setPendingHref(`/project/${project.id}`);
    }
    setMobileOpen(false);
  }, [activeProjectId, workspace]);

  const cycleTheme = useCallback(() => {
    const order = ['light', 'dark', 'system'];
    const next = order[(order.indexOf(theme ?? 'system') + 1) % order.length];
    setTheme(next);
  }, [theme, setTheme]);

  const ThemeIcon = !mounted ? Monitor : theme === 'light' ? Sun : theme === 'dark' ? Moon : Monitor;

  const currentProject = projects.find((p) => p.id === activeProjectId) ?? null;

  const projectRowProps = {
    activeProjectId,
    expandedProjectId,
    editingId,
    editValue,
    setEditingId,
    setEditValue,
    onRenameCommit: handleRenameCommit,
    onDelete: handleDelete,
    onNavigate: handleNavigateToProject,
    onCloseMobile: handleCloseMobile,
    onToggleExpanded: toggleExpanded,
    onSelectSection: handleSelectSection,
    activeTab: workspace.activeTab,
  };

  return (
    <>
      {pendingHref && (
        <div className="fixed top-0 inset-x-0 h-0.5 bg-foreground/10 overflow-hidden z-[60] pointer-events-none">
          <div className="h-full w-1/3 bg-foreground/75 animate-[loading-slide_1.1s_ease-in-out_infinite]" />
        </div>
      )}
      <button
        className="md:hidden fixed top-3 left-3 z-30 h-9 w-9 flex items-center justify-center rounded-xl bg-background border border-border shadow-sm"
        onClick={() => setMobileOpen(true)}
      >
        <Menu className="h-4 w-4" />
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'flex flex-col h-screen shrink-0 border-r border-border bg-muted/40 dark:bg-[#101011] transition-[width,transform] duration-200 z-50',
          'fixed md:sticky md:top-0 inset-y-0 left-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
          effectiveCollapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className="flex items-center h-14 px-3 shrink-0 gap-2">
          {!effectiveCollapsed && (
            <div className="flex-1 min-w-0 flex items-center gap-2 px-1">
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className="h-4 w-4 shrink-0 text-foreground"
                aria-hidden="true"
              >
                <path d="M2 5V2H5M11 2H14V5M14 11V14H11M5 14H2V11" stroke="currentColor" strokeWidth="1.25" />
                <circle cx="8" cy="8" r="2.25" stroke="currentColor" strokeWidth="1.25" />
              </svg>
              <span className="font-medium text-sm truncate">UX Lens</span>
            </div>
          )}
          <button
            className={cn(
              'hidden md:flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0',
              effectiveCollapsed && 'mx-auto'
            )}
            onClick={toggleCollapsed}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} /> : <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />}
          </button>
          <button
            className="md:hidden h-9 w-9 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="px-2 space-y-1.5">
          <IconRailButton
            icon={Plus}
            label="New project"
            href="/"
            collapsed={effectiveCollapsed}
            onClick={() => {
              if (pathname !== '/') setPendingHref('/');
              setMobileOpen(false);
            }}
          />
          {effectiveCollapsed && (
            <HoverCard openDelay={150} closeDelay={100}>
              <HoverCardTrigger asChild>
                <div>
                  <IconRailButton icon={History} label="Recent Projects" collapsed onClick={() => {}} />
                </div>
              </HoverCardTrigger>
              <HoverCardContent side="right" align="start">
                <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Recent Projects</p>
                <div className="space-y-0.5 max-h-80 overflow-y-auto">
                  {sorted.length === 0 && (
                    <p className="px-2 py-2 text-xs text-muted-foreground">No projects yet</p>
                  )}
                  {sorted.map((project) => (
                    <ProjectRow key={project.id} project={project} {...projectRowProps} />
                  ))}
                </div>
              </HoverCardContent>
            </HoverCard>
          )}
        </div>

        {(currentProject || !effectiveCollapsed) && (
          <div className="border-t border-border mx-2 my-2 shrink-0" />
        )}

        <div className="flex-1 overflow-y-auto px-2 space-y-4">
          {effectiveCollapsed && currentProject && (
            <nav className="space-y-1.5">
              <SectionsNavItems
                project={currentProject}
                isActiveProject
                activeTab={workspace.activeTab}
                collapsed
                onSelectSection={(key) => handleSelectSection(currentProject, key)}
              />
            </nav>
          )}

          {!effectiveCollapsed && (
            <div>
              <p className="px-2 text-xs font-medium text-muted-foreground mb-2">Recent projects</p>
              <nav className="space-y-1">
                {sorted.length === 0 && (
                  <p className="px-2 py-2 text-xs text-muted-foreground">No projects yet</p>
                )}
                {sorted.map((project) => (
                  <div
                    key={project.id}
                    className={cn(
                      'rounded-lg transition-colors',
                      expandedProjectId === project.id && 'bg-foreground/5'
                    )}
                  >
                    <div className={cn(expandedProjectId === project.id && 'px-2 pt-2')}>
                      <ProjectRow project={project} {...projectRowProps} />
                    </div>
                    {expandedProjectId === project.id && (
                      <nav className="space-y-1 px-2 pb-2">
                        <SectionsNavItems
                          project={project}
                          isActiveProject={project.id === activeProjectId}
                          activeTab={workspace.activeTab}
                          collapsed={false}
                          onSelectSection={(key) => handleSelectSection(project, key)}
                        />
                      </nav>
                    )}
                  </div>
                ))}
              </nav>
            </div>
          )}
        </div>

        <div className="p-2 border-t border-border space-y-1.5 shrink-0">
          <SidebarNavItem
            icon={Settings}
            label="Settings"
            href="/settings"
            active={pathname === '/settings'}
            collapsed={effectiveCollapsed}
            onClick={() => {
              if (pathname !== '/settings') setPendingHref('/settings');
              setMobileOpen(false);
            }}
          />
          <SidebarNavItem
            icon={ThemeIcon}
            label={mounted ? `Theme: ${theme ?? 'system'}` : 'Theme'}
            active={false}
            collapsed={effectiveCollapsed}
            onClick={cycleTheme}
          />
        </div>
      </aside>
    </>
  );
}

interface ProjectRowProps {
  project: Project;
  activeProjectId: string | null;
  expandedProjectId: string | null;
  editingId: string | null;
  editValue: string;
  setEditingId: (id: string | null) => void;
  setEditValue: (value: string) => void;
  onRenameCommit: (id: string) => void;
  onDelete: (id: string) => void;
  onNavigate: (id: string) => void;
  onCloseMobile: () => void;
  onToggleExpanded: (id: string) => void;
}

function ProjectRow({
  project,
  activeProjectId,
  expandedProjectId,
  editingId,
  editValue,
  setEditingId,
  setEditValue,
  onRenameCommit,
  onDelete,
  onNavigate,
  onCloseMobile,
  onToggleExpanded,
}: ProjectRowProps) {
  const isActive = project.id === activeProjectId;
  const isExpanded = project.id === expandedProjectId;

  return (
    <div
      className={cn(
        'group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm cursor-pointer',
        isActive && !isExpanded ? 'bg-foreground/10 text-foreground' : 'hover:bg-accent text-foreground'
      )}
      onClick={() => onNavigate(project.id)}
    >
      {editingId === project.id ? (
        <Input
          autoFocus
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onRenameCommit(project.id);
            if (e.key === 'Escape') setEditingId(null);
          }}
          onBlur={() => onRenameCommit(project.id)}
          className="h-6 px-1.5 py-0 text-sm"
        />
      ) : (
        <>
          <button
            className="shrink-0 h-5 w-5 flex items-center justify-center rounded hover:bg-black/10"
            onClick={(e) => { e.stopPropagation(); onToggleExpanded(project.id); }}
            title={isExpanded ? 'Collapse' : 'Expand'}
          >
            <ChevronDown className={cn('h-3.5 w-3.5 text-muted-foreground transition-transform', !isExpanded && '-rotate-90')} />
          </button>
          <Link
            href={`/project/${project.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onCloseMobile();
            }}
            className="flex-1 min-w-0 truncate active:opacity-70 transition-opacity"
          >
            {project.name}
          </Link>
          <span className="font-mono text-xs tabular-nums shrink-0 text-muted-foreground">
            {getTimeAgo(project.lastOpenedAt)}
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="opacity-0 group-hover:opacity-100 shrink-0 h-6 w-6 flex items-center justify-center rounded hover:bg-black/10"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(e) => e.stopPropagation()}
              onCloseAutoFocus={(e) => e.preventDefault()}
            >
              <DropdownMenuItem onClick={() => { setEditingId(project.id); setEditValue(project.name); }}>
                <Pencil className="h-3.5 w-3.5" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem destructive onClick={() => onDelete(project.id)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </div>
  );
}

interface IconRailButtonProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  href?: string;
  collapsed: boolean;
  onClick: () => void;
}

function IconRailButton({ icon: Icon, label, href, collapsed, onClick }: IconRailButtonProps) {
  const className = cn(
    'flex items-center gap-2.5 rounded-lg text-sm transition-[transform,colors] duration-100 active:scale-[0.98] hover:bg-accent text-foreground',
    collapsed ? 'h-9 w-9 mx-auto justify-center' : 'w-full h-9 px-2.5'
  );
  const inner = (
    <>
      <span className="flex items-center justify-center w-4 shrink-0 text-muted-foreground">
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </span>
      {!collapsed && <span className="flex-1 min-w-0 truncate text-left">{label}</span>}
    </>
  );
  const content = href ? (
    <Link href={href} onClick={onClick} className={className}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={className}>
      {inner}
    </button>
  );

  if (!collapsed) return content;

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

interface SectionsNavItemsProps {
  project: Project;
  isActiveProject: boolean;
  activeTab: string;
  collapsed: boolean;
  onSelectSection: (key: SectionType | 'general') => void;
}

function SectionsNavItems({ project, isActiveProject, activeTab, collapsed, onSelectSection }: SectionsNavItemsProps) {
  return (
    <>
      <SidebarNavItem
        icon={MessageSquare}
        label="Chat"
        href={!isActiveProject ? `/project/${project.id}` : undefined}
        active={isActiveProject && activeTab === 'general'}
        collapsed={collapsed}
        status="done"
        onClick={() => onSelectSection('general')}
      />
      {SECTION_META.map((meta: SectionMeta) => {
        const sectionInfo = project.sections[meta.key];
        return (
          <SidebarNavItem
            key={meta.key}
            icon={SECTION_ICON_MAP[meta.icon] || FileText}
            label={meta.label}
            href={!isActiveProject ? `/project/${project.id}` : undefined}
            active={isActiveProject && activeTab === meta.key}
            collapsed={collapsed}
            status={sectionInfo?.status}
            outdated={sectionInfo?.outdated}
            onClick={() => onSelectSection(meta.key)}
          />
        );
      })}
    </>
  );
}

interface SidebarNavItemProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  label: string;
  href?: string;
  active: boolean;
  collapsed: boolean;
  status?: SectionStatus;
  outdated?: boolean;
  onClick: () => void;
}

function SidebarNavItem({ icon: Icon, label, href, active, collapsed, status, outdated, onClick }: SidebarNavItemProps) {
  const className = cn(
    'flex items-center gap-2.5 rounded-lg text-sm transition-[transform,colors] duration-100 active:scale-[0.98]',
    collapsed ? 'h-9 w-9 mx-auto justify-center' : 'w-full h-8 px-2.5',
    active
      ? 'bg-accent text-foreground font-medium dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
  );
  const inner = (
    <>
      <span className={cn('flex items-center justify-center w-4 shrink-0', active ? 'text-foreground' : 'text-muted-foreground')}>
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </span>
      {!collapsed && <span className="flex-1 min-w-0 truncate text-left">{label}</span>}
      {!collapsed && status && <StatusDot status={status} outdated={outdated} />}
    </>
  );
  const content = href ? (
    <Link href={href} onClick={onClick} className={className}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={className}>
      {inner}
    </button>
  );

  if (!collapsed) return content;

  return (
    <Tooltip delayDuration={200}>
      <TooltipTrigger asChild>{content}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}
