import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Gauge, Settings } from 'lucide-react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { TooltipProvider } from '../ui/tooltip'
import { AppShell, SidebarAccount, type NavGroup } from './AppShell'
import { Logo } from './Logo'
import { TopBar } from './TopBar'

const nav: NavGroup[] = [
  { items: [{ to: '/', label: '概览', icon: Gauge, end: true }] },
  { title: '系统', items: [{ to: '/settings', label: '设置', icon: Settings }] },
]

function Where() {
  return (
    <>
      <TopBar title="当前页" actions={<button>页面操作</button>} />
      <div data-testid="where">{useLocation().pathname}</div>
    </>
  )
}

function setup(onLogout = vi.fn()) {
  render(
    <TooltipProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            element={
              <AppShell
                brand={<Logo name="TestApp" />}
                nav={nav}
                sidebarFooter={<SidebarAccount username="alice" onLogout={onLogout} />}
                banner={<div>横幅</div>}
              />
            }
          >
            <Route path="/" element={<Where />} />
            <Route path="/settings" element={<Where />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </TooltipProvider>,
  )
  return onLogout
}

it('渲染品牌、分组导航、横幅,页面标题与操作投递到顶栏', async () => {
  setup()
  expect(screen.getAllByText('TestApp').length).toBeGreaterThan(0)
  expect(screen.getByText('系统')).toBeInTheDocument()
  expect(screen.getByText('横幅')).toBeInTheDocument()
  expect(await screen.findByRole('heading', { name: '当前页' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '页面操作' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /概览/ })).toHaveClass('text-accent')
})

it('手机抽屉:打开后点导航跳转并关闭', async () => {
  const user = userEvent.setup()
  setup()
  await user.click(screen.getByRole('button', { name: '打开菜单' }))
  const drawer = await screen.findByRole('dialog')
  await user.click(within(drawer).getByRole('link', { name: /设置/ }))
  expect(screen.getByTestId('where')).toHaveTextContent('/settings')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

it('退出登录先经应用内确认,取消不退出,确认后才调用 onLogout', async () => {
  const user = userEvent.setup()
  const onLogout = setup()
  await user.click(screen.getByRole('button', { name: '退出登录' }))
  await user.click(await screen.findByRole('button', { name: '取消' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(onLogout).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: '退出登录' }))
  await user.click(await screen.findByRole('button', { name: '退出' }))
  expect(onLogout).toHaveBeenCalledOnce()
})
