'use client';

import { WorkspaceProvider } from '@/lib/workspace-context';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppSidebar } from './AppSidebar';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <TooltipProvider delayDuration={200}>
        <div className="flex min-h-screen">
          <AppSidebar />
          <main className="flex-1 min-w-0 pt-12 md:pt-0">{children}</main>
        </div>
      </TooltipProvider>
    </WorkspaceProvider>
  );
}
