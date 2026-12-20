import { describe, expect, it } from 'vitest'
import { formatSize } from './format'

describe('formatSize', () => {
  it('各量级', () => {
    expect(formatSize(0)).toBe('0 B')
    expect(formatSize(1023)).toBe('1023 B')
    expect(formatSize(1024)).toBe('1.0 KB')
    expect(formatSize(1536)).toBe('1.5 KB')
    expect(formatSize(5 * 1024 * 1024)).toBe('5.0 MB')
    expect(formatSize(300 * 1024 ** 3)).toBe('300 GB')
  })
})

import { formatTime as ft } from './format'
it('没有有效时间(Go 零值)不显示', () => {
  expect(ft('0001-01-01T00:00:00Z')).toBe('')
  expect(ft('')).toBe('')
  expect(ft('2026-12-01T10:05:00Z')).not.toBe('')
})
