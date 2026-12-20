import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { LogOut, Menu } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { cn } from '../lib/cn'
import { Button } from '../ui/button'
import { useConfirm } from '../ui/confirm'
import { AccentPicker } from './AccentPicker'
import { MobileDrawer } from './MobileDrawer'
import { ThemeToggle } from './ThemeToggle'
import { TopBarContext } from './TopBar'

export interface NavItem {
  to: string
  label: string
  icon: ComponentType<{ className?: string }>
  /** 只在路径完全相同时高亮(首页用) */
  end?: boolean
}
export interface NavGroup {
  /** 分组标题;第一组通常不写 */
  title?: string
  items: NavItem[]
}

export interface AppShellProps {
  /** 侧栏顶部的品牌,通常是 <Logo name="…" /> */
  brand: ReactNode
  nav: NavGroup[]
  /** 侧栏底部(如 <SidebarAccount />) */
  sidebarFooter?: ReactNode
  /** 顶栏下方的全宽提示条(如「有未应用的更改」) */
  banner?: ReactNode
  /** 内容区;默认渲染路由的 <Outlet /> */
  children?: ReactNode
}

function Sidebar({ brand, nav, footer, onNavigate }: { brand: ReactNode; nav: NavGroup[]; footer?: ReactNode; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-3 pb-4 pt-1">{brand}</div>
      <nav className="grid gap-1">
        {nav.map((g, gi) =>
          g.items.length === 0 ? null : (
            <div key={g.title ?? gi} className="grid gap-1">
              {g.title && <div className="px-3 pb-1 pt-4 text-xs font-medium text-muted">{g.title}</div>}
              {g.items.map((i) => (
                <NavLink
                  key={i.to}
                  to={i.to}
                  end={i.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                      isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-hover hover:text-text',
                    )
                  }
                >
                  <i.icon className="size-[18px]" />
                  {i.label}
                </NavLink>
              ))}
            </div>
          ),
        )}
      </nav>
      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </div>
  )
}

/** 侧栏底部的账号区:账号名 + 退出登录(先用应用内确认框确认)。 */
export function SidebarAccount({
  username,
  onLogout,
  pending,
  confirmBody = '确定退出当前账号吗?',
}: {
  username: string
  onLogout: () => void
  pending?: boolean
  confirmBody?: string
}) {
  const { confirm: ask, confirmNode } = useConfirm()
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 px-3 py-2">
      <span className="truncate text-sm">{username}</span>
      <Button
        variant="ghost"
        size="icon"
        aria-label="退出登录"
        tooltip="退出登录"
        loading={pending}
        onClick={async () => {
          if (await ask({ title: '退出登录', body: confirmBody, confirmLabel: '退出' })) onLogout()
        }}
      >
        <LogOut className="size-4" />
      </Button>
      {confirmNode}
    </div>
  )
}

/**
 * 应用外壳:桌面端左侧导航 + 顶栏(页面通过 <TopBar> 投递标题与操作),手机端导航收进抽屉。
 * 导航、品牌、账号区都由应用传入,外壳本身不含业务逻辑。
 */
export function AppShell({ brand, nav, sidebarFooter, banner, children }: AppShellProps) {
  const location = useLocation()
  const [titleEl, setTitleEl] = useState<HTMLElement | null>(null)
  const [actionsEl, setActionsEl] = useState<HTMLElement | null>(null)
  const [drawer, setDrawer] = useState(false)
  useEffect(() => setDrawer(false), [location.pathname])
  return (
    <TopBarContext.Provider value={{ title: titleEl, actions: actionsEl }}>
      <div className="flex h-dvh">
        <aside className="theme-fade hidden w-60 shrink-0 border-r border-border bg-surface px-3 py-4 md:block">
          <Sidebar brand={brand} nav={nav} footer={sidebarFooter} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="glass theme-fade flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-2 sm:px-4 md:px-6">
            <div className="flex shrink-0 items-center gap-1 md:hidden">
              <Button variant="ghost" size="icon" aria-label="打开菜单" onClick={() => setDrawer(true)}>
                <Menu className="size-5" />
              </Button>
            </div>
            <div ref={setTitleEl} className="min-w-[5rem] flex-1 max-md:truncate md:min-w-0" />
            <div className="flex min-w-0 shrink items-center gap-1">
              <div ref={setActionsEl} className="flex min-w-0 shrink items-center gap-2" />
              <div className="hidden items-center gap-1 md:flex">
                <AccentPicker />
                <ThemeToggle />
              </div>
            </div>
          </header>
          {banner}
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children ?? <Outlet />}</main>
        </div>
        <MobileDrawer open={drawer} onOpenChange={setDrawer}>
          <Sidebar brand={brand} nav={nav} footer={sidebarFooter} onNavigate={() => setDrawer(false)} />
          <div className="mt-2 flex items-center justify-between rounded-xl px-1">
            <span className="px-2 text-xs text-muted">外观</span>
            <div className="flex items-center gap-1">
              <AccentPicker />
              <ThemeToggle />
            </div>
          </div>
        </MobileDrawer>
      </div>
    </TopBarContext.Provider>
  )
}
