import { beforeEach, expect, it } from 'vitest'
import { configureTheme, setAccent, setTheme, themeInitScript } from './theme'

beforeEach(() => {
  localStorage.clear()
  document.documentElement.className = ''
  document.documentElement.removeAttribute('data-accent')
})

it('按应用配置的前缀保存主题与主题色,默认值不写入', () => {
  configureTheme({ storagePrefix: 'demo' })
  setTheme('dark')
  setAccent('rose')
  expect(localStorage.getItem('demo-theme')).toBe('dark')
  expect(localStorage.getItem('demo-accent')).toBe('rose')
  expect(document.documentElement).toHaveClass('dark')
  expect(document.documentElement.getAttribute('data-accent')).toBe('rose')
  setTheme('system')
  setAccent('blue')
  expect(localStorage.getItem('demo-theme')).toBeNull()
  expect(localStorage.getItem('demo-accent')).toBeNull()
})

it('首帧脚本读取同一前缀', () => {
  localStorage.setItem('demo-theme', 'dark')
  localStorage.setItem('demo-accent', 'teal')
  new Function(themeInitScript('demo'))()
  expect(document.documentElement).toHaveClass('dark')
  expect(document.documentElement.getAttribute('data-accent')).toBe('teal')
})
