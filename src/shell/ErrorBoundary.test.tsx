import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Suspense, lazy } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

describe('ErrorBoundary', () => {
  it('子组件抛错时显示 fallback,reset 后重新渲染子树', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    let boom = true
    function Child() {
      if (boom) throw new Error('炸了')
      return <p>正常</p>
    }
    render(
      <ErrorBoundary fallback={(e, reset) => <button onClick={reset}>出错:{e.message}</button>}>
        <Child />
      </ErrorBoundary>,
    )
    boom = false
    await userEvent.setup().click(screen.getByRole('button', { name: '出错:炸了' }))
    expect(screen.getByText('正常')).toBeInTheDocument()
    err.mockRestore()
  })

  it('lazy 组件加载失败(reject)被捕获而不是崩溃', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const Lazy = lazy<() => null>(() => Promise.reject(new Error('Failed to fetch dynamically imported module')))
    render(
      <ErrorBoundary fallback={() => <p>回退</p>}>
        <Suspense fallback={<p>加载中</p>}>
          <Lazy />
        </Suspense>
      </ErrorBoundary>,
    )
    expect(await screen.findByText('回退')).toBeInTheDocument()
    err.mockRestore()
  })
})
