import { describe, expect, it } from 'vitest'
import { installPolyfills } from './polyfills'

// 在缺失这些 API 的环境里加载补丁,验证行为与原生一致
describe('旧浏览器补丁', () => {
  it('缺失时补上 AbortSignal.any、Object.hasOwn、Array.at/findLast、crypto.randomUUID', () => {
    const saved = {
      any: Object.getOwnPropertyDescriptor(AbortSignal, 'any'),
      hasOwn: Object.getOwnPropertyDescriptor(Object, 'hasOwn'),
      at: Object.getOwnPropertyDescriptor(Array.prototype, 'at'),
      findLast: Object.getOwnPropertyDescriptor(Array.prototype, 'findLast'),
      findLastIndex: Object.getOwnPropertyDescriptor(Array.prototype, 'findLastIndex'),
      uuid: Object.getOwnPropertyDescriptor(crypto, 'randomUUID') ?? Object.getOwnPropertyDescriptor(Object.getPrototypeOf(crypto), 'randomUUID'),
    }
    const proto = Object.getPrototypeOf(crypto)
    for (const [o, k] of [
      [AbortSignal, 'any'],
      [Object, 'hasOwn'],
      [Array.prototype, 'at'],
      [Array.prototype, 'findLast'],
      [Array.prototype, 'findLastIndex'],
      [crypto, 'randomUUID'],
      [proto, 'randomUUID'],
    ] as const)
      Reflect.deleteProperty(o, k)
    const missing = !('any' in AbortSignal)
    installPolyfills()
    try {
      expect(missing).toBe(true)
      const a = new AbortController()
      const b = new AbortController()
      const s = AbortSignal.any([a.signal, b.signal])
      expect(s.aborted).toBe(false)
      b.abort('stop')
      expect(s.aborted).toBe(true)
      expect(s.reason).toBe('stop')
      expect(AbortSignal.any([AbortSignal.abort('x')]).aborted).toBe(true)

      expect(Object.hasOwn({ a: 1 }, 'a')).toBe(true)
      expect(Object.hasOwn({ a: 1 }, 'toString')).toBe(false)
      expect([1, 2, 3].at(-1)).toBe(3)
      expect([1, 2, 3, 4].findLast((x) => x % 2 === 1)).toBe(3)
      expect([1, 2, 3, 4].findLastIndex((x) => x > 9)).toBe(-1)
      expect(crypto.randomUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    } finally {
      if (saved.any) Object.defineProperty(AbortSignal, 'any', saved.any)
      if (saved.hasOwn) Object.defineProperty(Object, 'hasOwn', saved.hasOwn)
      if (saved.at) Object.defineProperty(Array.prototype, 'at', saved.at)
      if (saved.findLast) Object.defineProperty(Array.prototype, 'findLast', saved.findLast)
      if (saved.findLastIndex) Object.defineProperty(Array.prototype, 'findLastIndex', saved.findLastIndex)
      Reflect.deleteProperty(crypto, 'randomUUID')
      if (saved.uuid) Object.defineProperty(proto, 'randomUUID', saved.uuid)
    }
  })
})
