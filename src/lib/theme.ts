import { useSyncExternalStore } from 'react'
import { syncFavicon } from './favicon'

export type ThemeMode = 'light' | 'dark' | 'system'

// 本地存储 key 的前缀由应用决定(如 starpanel-theme),避免同一域名下多个 Star 应用互相覆盖。
// 在 initTheme / initAccent 之前调用 configureTheme;未配置时用 star-。
let prefix = 'star'
const themeKey = () => `${prefix}-theme`
const accentKey = () => `${prefix}-accent`
const storage = () => (typeof localStorage === 'undefined' ? null : localStorage)

/** 设置本地存储 key 的前缀并重新读取已保存的主题与主题色。 */
export function configureTheme({ storagePrefix }: { storagePrefix: string }) {
  prefix = storagePrefix
  current = read()
  currentAccent = readAccent()
}

/**
 * 首帧前执行的内联脚本(放进 index.html 或 public 下的 theme-init.js),避免深色模式下闪白。
 * 内容与 configureTheme 的前缀保持一致。
 */
export function themeInitScript(storagePrefix: string): string {
  const p = JSON.stringify(storagePrefix)
  return `try{var t=localStorage.getItem(${p}+'-theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);var a=localStorage.getItem(${p}+'-accent');if(a&&a!=='blue')document.documentElement.setAttribute('data-accent',a)}catch(e){}`
}

const listeners = new Set<() => void>()

function read(): ThemeMode {
  const v = storage()?.getItem(themeKey())
  return v === 'light' || v === 'dark' ? v : 'system'
}

function apply(mode: ThemeMode) {
  const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  syncFavicon()
}

let current: ThemeMode = read()

export function initTheme() {
  apply(current)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => current === 'system' && apply('system'))
  // 首帧之后才开启颜色过渡,避免加载时闪动
  requestAnimationFrame(() => document.documentElement.classList.add('theme-ready'))
}

export function setTheme(mode: ThemeMode) {
  current = mode
  if (mode === 'system') storage()?.removeItem(themeKey())
  else storage()?.setItem(themeKey(), mode)
  apply(mode)
  listeners.forEach((l) => l())
}

export function useTheme(): ThemeMode {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => current,
  )
}

// ───── 主题色 ─────
export const ACCENTS = [
  { id: 'blue', label: '蓝色', swatch: 'oklch(0.57 0.2 258)' },
  { id: 'violet', label: '紫色', swatch: 'oklch(0.585 0.2 285)' },
  { id: 'teal', label: '青色', swatch: 'oklch(0.6 0.12 195)' },
  { id: 'emerald', label: '绿色', swatch: 'oklch(0.6 0.15 155)' },
  { id: 'rose', label: '玫红', swatch: 'oklch(0.6 0.21 10)' },
  { id: 'orange', label: '橙色', swatch: 'oklch(0.67 0.18 50)' },
] as const
export type AccentId = (typeof ACCENTS)[number]['id']

const accentListeners = new Set<() => void>()

function readAccent(): AccentId {
  const v = storage()?.getItem(accentKey())
  return ACCENTS.some((a) => a.id === v) ? (v as AccentId) : 'blue'
}
let currentAccent: AccentId = readAccent()

function applyAccent(id: AccentId) {
  if (id === 'blue') document.documentElement.removeAttribute('data-accent')
  else document.documentElement.setAttribute('data-accent', id)
  syncFavicon()
}

export function initAccent() {
  applyAccent(currentAccent)
}

export function setAccent(id: AccentId) {
  currentAccent = id
  if (id === 'blue') storage()?.removeItem(accentKey())
  else storage()?.setItem(accentKey(), id)
  applyAccent(id)
  accentListeners.forEach((l) => l())
}

export function useAccent(): AccentId {
  return useSyncExternalStore(
    (cb) => {
      accentListeners.add(cb)
      return () => accentListeners.delete(cb)
    },
    () => currentAccent,
  )
}
