import { describe, expect, it } from 'vitest'
import { findNativeDialogs, findNativeTitles, jsxTags } from './index'

const own = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

describe('starui 自身遵守界面规则', () => {
  it('没有原生对话框与原生 title', () => {
    expect(findNativeDialogs(own)).toEqual([])
    expect(findNativeTitles(own)).toEqual([])
  })

  it('扫描确实读到了源码', () => {
    expect(Object.keys(own).length).toBeGreaterThan(20)
  })
})

describe('findNativeDialogs', () => {
  it('识别 window.confirm、裸 alert/prompt/confirm,忽略注释、方法调用与允许的文件', () => {
    const files = {
      '/src/a.tsx': 'if (window.confirm("x")) go()',
      '/src/b.ts': 'alert(1)',
      '/src/c.ts': '// alert(1)\nconst x = obj.prompt(1)',
      '/src/d.tsx': 'await confirm({ title })',
      '/src/ui/confirm.tsx': 'await confirm({ title })',
      '/src/e.test.ts': 'alert(1)',
    }
    expect(findNativeDialogs(files)).toEqual(['/src/a.tsx', '/src/b.ts', '/src/d.tsx'])
  })
})

describe('findNativeTitles', () => {
  it('原生元素与透传组件上的 title 判为违规,iframe 与自有组件放行', () => {
    const files = {
      '/src/a.tsx': `import { Info } from 'lucide-react'
export const A = () => (
  <div>
    <span title="x">a</span>
    <Button title="b" />
    <Info title="c" />
    <iframe title="预览" />
    <Card title="标题" />
  </div>
)`,
    }
    expect(findNativeTitles(files)).toEqual(['/src/a.tsx:4 <span title>', '/src/a.tsx:5 <Button title>', '/src/a.tsx:6 <Info title>'])
  })

  it('扫描器能识别多行属性、表达式里的 > 与泛型', () => {
    const tags = jsxTags(`
      const a = useState<string | null>(null)
      const ok = x < y
      return (
        <div
          onClick={() => a > b}
          title={\`\${n}>\`}
        >
          <Button tooltip="x" aria-label="y" />
          <iframe title="预览" />
        </div>
      )`)
    expect(tags.map((t) => [t.tag, t.attrs])).toEqual([
      ['div', ['onClick', 'title']],
      ['Button', ['tooltip', 'aria-label']],
      ['iframe', ['title']],
    ])
  })
})
