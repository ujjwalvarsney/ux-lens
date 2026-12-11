'use client';

import { Button } from '@/components/ui/button';

interface QuickActionsProps {
  actions: string[];
  onAction: (action: string) => void;
  disabled?: boolean;
}

export function QuickActions({ actions, onAction, disabled }: QuickActionsProps) {
  if (actions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
      {actions.map((action) => (
        <Button
          key={action}
          variant="secondary"
          size="sm"
          className="text-xs h-7"
          onClick={() => onAction(action)}
          disabled={disabled}
        >
          {action}
        </Button>
      ))}
    </div>
  );
}
