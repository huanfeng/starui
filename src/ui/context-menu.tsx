import * as C from '@radix-ui/react-context-menu'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../lib/cn'

export const ContextMenu = C.Root
export const ContextMenuTrigger = C.Trigger

export function ContextMenuContent({ className, ...p }: ComponentProps<typeof C.Content>) {
  return (
    <C.Portal>
      <C.Content
        className={cn(
          'z-[60] min-w-48 origin-[var(--radix-context-menu-content-transform-origin)] rounded-xl border border-border bg-surface p-1.5 shadow-lg data-[state=open]:animate-[pop_0.14s_ease-out]',
          className,
        )}
        {...p}
      />
    </C.Portal>
  )
}

export function ContextMenuItem({
  icon,
  danger,
  shortcut,
  className,
  children,
  ...p
}: ComponentProps<typeof C.Item> & { icon?: ReactNode; danger?: boolean; shortcut?: string }) {
  return (
    <C.Item
      className={cn(
        'flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        danger ? 'text-danger data-[highlighted]:bg-danger-soft' : 'data-[highlighted]:bg-surface-hover',
        className,
      )}
      {...p}
    >
      <span className="grid size-4 place-items-center text-muted [&>svg]:size-4">{icon}</span>
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-xs text-muted">{shortcut}</span>}
    </C.Item>
  )
}

export const ContextMenuSeparator = ({ className }: { className?: string }) => <C.Separator className={cn('my-1 h-px bg-border', className)} />
