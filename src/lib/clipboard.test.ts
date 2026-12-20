import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText } from './clipboard'

afterEach(() => {
  vi.unstubAllGlobals()
  delete (document as unknown as Record<string, unknown>).execCommand
})

describe('copyText', () => {
  it('安全上下文使用 Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    vi.stubGlobal('isSecureContext', true)
    expect(await copyText('abc')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('abc')
  })

  it('非安全上下文(无 clipboard)退回 execCommand', async () => {
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('isSecureContext', false)
    let copied = ''
    document.execCommand = vi.fn(() => {
      copied = (document.activeElement as HTMLTextAreaElement).value
      return true
    })
    expect(await copyText('http://x/s/abc')).toBe(true)
    expect(copied).toBe('http://x/s/abc')
    expect(document.querySelector('textarea')).toBeNull() // 临时节点已清理
  })

  it('Clipboard API 被拒时也退回,且全部失败返回 false', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } })
    vi.stubGlobal('isSecureContext', true)
    document.execCommand = vi.fn(() => false)
    expect(await copyText('x')).toBe(false)
    expect(document.execCommand).toHaveBeenCalledWith('copy')
  })

  it('焦点被右键菜单(role=menu)捕获时,临时节点挂进菜单里才能聚焦', async () => {
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('isSecureContext', false)
    const menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    const item = document.createElement('div')
    item.setAttribute('role', 'menuitem')
    item.tabIndex = 0
    menu.appendChild(item)
    document.body.appendChild(menu)
    item.focus()
    let parentRole: string | null = null
    let copied = ''
    document.execCommand = vi.fn(() => {
      const ta = document.activeElement as HTMLTextAreaElement
      parentRole = ta.parentElement?.getAttribute('role') ?? null
      copied = ta.value
      return true
    })
    expect(await copyText('http://x/d/abc')).toBe(true)
    expect(parentRole).toBe('menu')
    expect(copied).toBe('http://x/d/abc')
    menu.remove()
  })

  it('临时节点没拿到焦点时不能谎报成功', async () => {
    vi.stubGlobal('navigator', {})
    vi.stubGlobal('isSecureContext', false)
    const real = HTMLTextAreaElement.prototype.focus
    HTMLTextAreaElement.prototype.focus = () => {} // 模拟焦点被陷阱抢走
    document.execCommand = vi.fn(() => true)
    try {
      expect(await copyText('x')).toBe(false)
    } finally {
      HTMLTextAreaElement.prototype.focus = real
    }
  })
})
