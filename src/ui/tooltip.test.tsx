import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './button'
import { Dialog } from './dialog'
import { Popover } from './popover'
import { Tooltip, TooltipProvider, TruncateText } from './tooltip'

const wrap = (ui: React.ReactNode) => render(<TooltipProvider delayDuration={0}>{ui}</TooltipProvider>)
const tip = (text: string) => screen.findByRole('tooltip', { name: text })

describe('Tooltip', () => {
  it('悬停显示提示;不再使用原生 title', async () => {
    const user = userEvent.setup()
    wrap(
      <Tooltip content="刷新列表">
        <button>刷新</button>
      </Tooltip>,
    )
    const btn = screen.getByRole('button', { name: '刷新' })
    expect(btn).not.toHaveAttribute('title')
    await user.hover(btn)
    expect(await tip('刷新列表')).toBeInTheDocument()
  })

  it('内容为空时只渲染子元素', () => {
    wrap(
      <Tooltip content="">
        <span>正文</span>
      </Tooltip>,
    )
    expect(screen.getByText('正文')).toBeInTheDocument()
  })

  it('放在 Popover 的触发器里:点击仍能打开浮层', async () => {
    const user = userEvent.setup()
    wrap(
      <Popover
        trigger={
          <Tooltip content="账号菜单">
            <button>账号</button>
          </Tooltip>
        }
      >
        浮层内容
      </Popover>,
    )
    await user.click(screen.getByRole('button', { name: '账号' }))
    expect(await screen.findByText('浮层内容')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '账号' })).toHaveAttribute('aria-expanded', 'true')
  })
})

describe('Tooltip 键盘与 Esc', () => {
  it('键盘聚焦时显示,并通过 aria-describedby 关联', async () => {
    const user = userEvent.setup()
    wrap(
      <Tooltip content="上传文件">
        <button>上传</button>
      </Tooltip>,
    )
    await user.tab()
    const t = await tip('上传文件')
    expect(screen.getByRole('button', { name: '上传' })).toHaveAttribute('aria-describedby', t.id)
  })

  it('对话框里按 Esc 只关闭提示,不关闭对话框', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    wrap(
      <Dialog open onOpenChange={onOpenChange} title="编辑">
        <Tooltip content="保存修改">
          <button>保存</button>
        </Tooltip>
      </Dialog>,
    )
    await user.hover(screen.getByRole('button', { name: '保存' }))
    await tip('保存修改')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
    expect(onOpenChange).not.toHaveBeenCalled()
  })
})

describe('Button tooltip', () => {
  it('普通按钮悬停显示提示', async () => {
    const user = userEvent.setup()
    wrap(<Button tooltip="上一级(Backspace)" aria-label="上一级" />)
    await user.hover(screen.getByRole('button', { name: '上一级' }))
    expect(await tip('上一级(Backspace)')).toBeInTheDocument()
  })

  it('禁用的按钮也能显示提示(由外层承接悬停)', async () => {
    const user = userEvent.setup()
    wrap(
      <Button tooltip="没有权限" disabled>
        编辑
      </Button>,
    )
    const btn = screen.getByRole('button', { name: '编辑' })
    expect(btn).toBeDisabled()
    await user.hover(btn.parentElement!)
    expect(await tip('没有权限')).toBeInTheDocument()
  })
})

describe('TruncateText', () => {
  const sized = (el: HTMLElement, scroll: number, client: number) => {
    Object.defineProperty(el, 'scrollWidth', { configurable: true, value: scroll })
    Object.defineProperty(el, 'clientWidth', { configurable: true, value: client })
  }

  it('文字被截断时悬停显示全文', async () => {
    const user = userEvent.setup()
    wrap(<TruncateText className="truncate">一个很长很长的文件名.mkv</TruncateText>)
    const el = screen.getByText('一个很长很长的文件名.mkv')
    sized(el, 300, 120)
    await user.hover(el)
    expect(await tip('一个很长很长的文件名.mkv')).toBeInTheDocument()
  })

  it('完整显示时不弹提示', async () => {
    const user = userEvent.setup()
    wrap(<TruncateText className="truncate">短名.txt</TruncateText>)
    const el = screen.getByText('短名.txt')
    sized(el, 60, 120)
    await user.hover(el)
    await new Promise((r) => setTimeout(r, 50))
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
  })
})
