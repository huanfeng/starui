import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './dialog'

function setup(dirty?: boolean) {
  const onOpenChange = vi.fn()
  render(
    <Dialog open onOpenChange={onOpenChange} title="T" dirty={dirty}>
      <input aria-label="x" />
    </Dialog>,
  )
  return { onOpenChange }
}

describe('Dialog dirty 保护', () => {
  it('dirty=false:Esc 关闭', async () => {
    const { onOpenChange } = setup(false)
    await userEvent.setup().keyboard('{Escape}')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('dirty=false:点击外部关闭', async () => {
    const { onOpenChange } = setup(false)
    await new Promise((r) => setTimeout(r, 20)) // Radix 延后一拍才挂 pointerdown 监听
    const overlay = document.querySelector('.fixed.inset-0.z-50.grid') as HTMLElement
    fireEvent.pointerDown(overlay)
    fireEvent.pointerUp(overlay)
    fireEvent.click(overlay)
    // 新版 Radix 在 click 之后异步触发外部关闭,旧版同步;统一等一下
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  })

  it('dirty=true:Esc 与点击外部都不关闭', async () => {
    const { onOpenChange } = setup(true)
    await userEvent.setup().keyboard('{Escape}')
    await new Promise((r) => setTimeout(r, 20)) // Radix 延后一拍才挂 pointerdown 监听
    const overlay = document.querySelector('.fixed.inset-0.z-50.grid') as HTMLElement
    fireEvent.pointerDown(overlay)
    fireEvent.pointerUp(overlay)
    fireEvent.click(overlay)
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('dirty=true:点 X 弹出应用内确认,继续编辑则保持打开', async () => {
    const user = userEvent.setup()
    const a = setup(true)
    await user.click(screen.getByRole('button', { name: '关闭' }))
    expect(await screen.findByRole('dialog', { name: '放弃未保存的修改?' })).toBeInTheDocument()
    expect(a.onOpenChange).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: '继续编辑' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '放弃未保存的修改?' })).toBeNull())
    expect(a.onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'T' })).toBeInTheDocument()
  })

  it('dirty=true:确认「放弃修改」后才关闭', async () => {
    const user = userEvent.setup()
    const a = setup(true)
    await user.click(screen.getByRole('button', { name: '关闭' }))
    await user.click(await screen.findByRole('button', { name: '放弃修改' }))
    await waitFor(() => expect(a.onOpenChange).toHaveBeenCalledWith(false))
  })

  it('dirty=false:点 X 直接关闭,不确认', async () => {
    const { onOpenChange } = setup(false)
    await userEvent.setup().click(screen.getByRole('button', { name: '关闭' }))
    expect(screen.queryByRole('dialog', { name: '放弃未保存的修改?' })).toBeNull()
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('bodyClassName 覆盖默认的整体滚动', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="T" bodyClassName="overflow-hidden">
        <i data-testid="c" />
      </Dialog>,
    )
    expect(screen.getByTestId('c').parentElement).toHaveClass('overflow-hidden')
    expect(screen.getByTestId('c').parentElement).not.toHaveClass('overflow-y-auto')
  })
})
