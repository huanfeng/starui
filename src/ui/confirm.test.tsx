import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './dialog'
import { ConfirmPrompt, useConfirm } from './confirm'

describe('ConfirmPrompt', () => {
  it('渲染标题/正文/按钮,点确认与取消分别回调', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmPrompt open title="删除?" body="不可恢复" confirmLabel="删除" onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByRole('dialog', { name: '删除?' })).toBeInTheDocument()
    expect(screen.getByText('不可恢复')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '删除' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '取消' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('Esc 视为取消', async () => {
    const onCancel = vi.fn()
    render(<ConfirmPrompt open title="T" onConfirm={() => {}} onCancel={onCancel} />)
    await userEvent.setup().keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalled()
  })

  it('点击外部视为取消', async () => {
    const onCancel = vi.fn()
    render(<ConfirmPrompt open title="T" onConfirm={() => {}} onCancel={onCancel} />)
    await new Promise((r) => setTimeout(r, 20))
    const overlay = document.querySelector('.fixed.inset-0.z-\\[60\\].grid') as HTMLElement
    fireEvent.pointerDown(overlay)
    fireEvent.pointerUp(overlay)
    fireEvent.click(overlay)
    await waitFor(() => expect(onCancel).toHaveBeenCalled())
  })

  it('初始焦点:普通确认聚焦确认按钮,danger 聚焦取消', async () => {
    const { rerender } = render(<ConfirmPrompt open title="T" confirmLabel="好" onConfirm={() => {}} onCancel={() => {}} />)
    await waitFor(() => expect(screen.getByRole('button', { name: '好' })).toHaveFocus())
    rerender(<ConfirmPrompt open={false} title="T" onConfirm={() => {}} onCancel={() => {}} />)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    rerender(<ConfirmPrompt open danger title="T" confirmLabel="好" onConfirm={() => {}} onCancel={() => {}} />)
    await waitFor(() => expect(screen.getByRole('button', { name: '取消' })).toHaveFocus())
  })
})

function Harness({ log }: { log: (v: boolean) => void }) {
  const { confirm, confirmNode } = useConfirm()
  return (
    <>
      <button onClick={() => void confirm({ title: '第一个' }).then(log)}>a</button>
      <button onClick={() => void confirm({ title: '第二个', confirmLabel: '好的' }).then(log)}>b</button>
      {confirmNode}
    </>
  )
}

describe('useConfirm', () => {
  it('确认 resolve true,取消 resolve false', async () => {
    const user = userEvent.setup()
    const log = vi.fn()
    render(<Harness log={log} />)
    await user.click(screen.getByText('a'))
    await user.click(await screen.findByRole('button', { name: '确定' }))
    await waitFor(() => expect(log).toHaveBeenLastCalledWith(true))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.click(screen.getByText('a'))
    await user.click(await screen.findByRole('button', { name: '取消' }))
    await waitFor(() => expect(log).toHaveBeenLastCalledWith(false))
  })

  it('Esc 解析为 false', async () => {
    const user = userEvent.setup()
    const log = vi.fn()
    render(<Harness log={log} />)
    await user.click(screen.getByText('a'))
    await screen.findByRole('dialog', { name: '第一个' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(log).toHaveBeenCalledWith(false))
  })

  it('新调用覆盖旧的:旧的 resolve false,新的正常', async () => {
    const log = vi.fn()
    const results: boolean[] = []
    function H() {
      const { confirm, confirmNode } = useConfirm()
      return (
        <>
          <button
            onClick={() => {
              void confirm({ title: '一' }).then((v) => results.push(v))
              void confirm({ title: '二', confirmLabel: '好的' }).then((v) => {
                results.push(v)
                log()
              })
            }}
          >
            go
          </button>
          {confirmNode}
        </>
      )
    }
    const user = userEvent.setup()
    render(<H />)
    await user.click(screen.getByText('go'))
    expect(await screen.findByRole('dialog', { name: '二' })).toBeInTheDocument()
    expect(results).toEqual([false])
    await user.click(screen.getByRole('button', { name: '好的' }))
    await waitFor(() => expect(results).toEqual([false, true]))
  })

  it('卸载时 pending 解析为 false', async () => {
    const user = userEvent.setup()
    const log = vi.fn()
    const { unmount } = render(<Harness log={log} />)
    await user.click(screen.getByText('a'))
    await screen.findByRole('dialog')
    unmount()
    await waitFor(() => expect(log).toHaveBeenCalledWith(false))
  })
})

describe('useConfirm pending/dismiss', () => {
  it('pending 反映是否有待确认;dismiss() 把挂起的确认解析为 false 并关闭', async () => {
    const user = userEvent.setup()
    const log = vi.fn()
    function H() {
      const { confirm, confirmNode, pending, dismiss } = useConfirm()
      return (
        <>
          <span data-testid="p">{String(pending)}</span>
          <button onClick={() => void confirm({ title: '确认?' }).then(log)}>ask</button>
          <button onClick={dismiss}>dismiss</button>
          {confirmNode}
        </>
      )
    }
    render(<H />)
    expect(screen.getByTestId('p')).toHaveTextContent('false')
    await user.click(screen.getByText('ask'))
    await screen.findByRole('dialog', { name: '确认?' })
    expect(screen.getByTestId('p')).toHaveTextContent('true')
    fireEvent.click(screen.getByText('dismiss'))
    await waitFor(() => expect(log).toHaveBeenCalledWith(false))
    expect(screen.getByTestId('p')).toHaveTextContent('false')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('Dialog 关闭时清掉挂起的确认', () => {
  it('dirty 对话框点 X 弹出确认后,外部把 open 置为 false,再打开不会残留确认框', async () => {
    const user = userEvent.setup()
    function H() {
      const [open, setOpen] = useState(true)
      return (
        <>
          <button onClick={() => setOpen((v) => !v)}>toggle</button>
          <Dialog open={open} onOpenChange={setOpen} title="底层" dirty>
            <p>内容</p>
          </Dialog>
        </>
      )
    }
    render(<H />)
    await user.click(screen.getByRole('button', { name: '关闭' }))
    await screen.findByRole('dialog', { name: '放弃未保存的修改?' })
    fireEvent.click(screen.getByText('toggle', { selector: 'button' }), {}) // 外部关闭
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.click(screen.getByText('toggle'))
    await screen.findByRole('dialog', { name: '底层' })
    expect(screen.queryByRole('dialog', { name: '放弃未保存的修改?' })).toBeNull()
  })
})

describe('叠在 Dialog 之上', () => {
  it('确认框 Esc 只关确认框,底下的 Dialog 保持打开', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    function H() {
      const [show, setShow] = useState(false)
      return (
        <>
          <Dialog open onOpenChange={onOpenChange} title="底层">
            <button onClick={() => setShow(true)}>弹出</button>
          </Dialog>
          <ConfirmPrompt open={show} title="上层" onConfirm={() => {}} onCancel={() => setShow(false)} />
        </>
      )
    }
    render(<H />)
    await user.click(screen.getByText('弹出'))
    await screen.findByRole('dialog', { name: '上层' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog', { name: '上层' })).toBeNull())
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: '底层' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('弹出')).toHaveFocus()) // 焦点回到触发按钮
  })
})
