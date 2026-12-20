/**
 * Star 系列的界面规则检查,供各应用在自己的测试里调用(本文件不依赖 vitest)。
 *
 * 用法(应用的 src/test-guards.test.ts):
 *   const files = import.meta.glob('/src/**\/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
 *   expect(findNativeDialogs(files)).toEqual([])
 *   expect(findNativeTitles(files)).toEqual([])
 */

const WINDOW_CALL = /\bwindow\.(confirm|alert|prompt)\(/
const BARE_CALL = /(?<![.\w])(alert|prompt)\(/
const BARE_CONFIRM = /(?<![.\w])confirm\(/

const isTest = (path: string) => /\.test\.(ts|tsx)$/.test(path)

/**
 * 规则:不使用浏览器自带的 confirm/alert/prompt,一律用应用内对话框(useConfirm / Dialog)。
 * 返回违规文件的路径;allow 里的路径后缀允许直接调用名为 confirm 的函数(如实现确认框本身的文件)。
 */
export function findNativeDialogs(files: Record<string, string>, { allow = ['/ui/confirm.tsx'] }: { allow?: string[] } = {}): string[] {
  const bad: string[] = []
  for (const [path, src] of Object.entries(files)) {
    if (isTest(path)) continue
    const code = src
      .split('\n')
      .map((l) => l.replace(/\/\/.*$/, ''))
      .join('\n')
    const confirmAllowed = allow.some((a) => path.endsWith(a))
    if (WINDOW_CALL.test(code) || BARE_CALL.test(code) || (BARE_CONFIRM.test(code) && !confirmAllowed)) bad.push(path)
  }
  return bad
}

/** title 有其他用途、允许保留的原生元素:iframe 的 title 是给读屏软件的框架名称。 */
const ALLOWED_INTRINSIC = new Set(['iframe'])
/** 会把 title 透传到 DOM、从而变成原生提示的组件 */
const PASS_THROUGH = new Set(['Button', 'Badge', 'Input', 'Link', 'NavLink'])

/** 跳过字符串/模板字符串,返回结束位置之后的下标 */
function skipString(src: string, i: number): number {
  const q = src[i]
  i++
  while (i < src.length && src[i] !== q) {
    if (src[i] === '\\') i++
    else if (q === '`' && src[i] === '$' && src[i + 1] === '{') i = skipBraces(src, i + 1)
    i++
  }
  return i + 1
}

/** 从 '{' 开始跳过一段配对的花括号表达式,返回 '}' 的下标 */
function skipBraces(src: string, i: number): number {
  let depth = 0
  for (; i < src.length; i++) {
    const c = src[i]
    if (c === '"' || c === "'" || c === '`') {
      i = skipString(src, i) - 1
      continue
    }
    if (c === '{') depth++
    else if (c === '}' && --depth === 0) return i
  }
  return i
}

/** 找出源码里所有 JSX 开标签及其属性名:[{ tag, attrs, line }] */
export function jsxTags(src: string) {
  const code = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, (m, p) => p + ' '.repeat(m.length - p.length))
  const out: { tag: string; attrs: string[]; line: number }[] = []
  const re = /<([A-Za-z][\w.]*)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(code))) {
    // 前一个非空白字符是标识符/右括号时,这是泛型或比较运算(如 useState<T>、a < b),不是 JSX
    const before = code.slice(0, m.index).trimEnd()
    if (/[\w)\]]$/.test(before) && !/\breturn$/.test(before)) continue
    const tag = m[1]!
    const attrs: string[] = []
    let i = m.index + m[0].length
    for (; i < code.length; i++) {
      const c = code[i]!
      if (c === '>' || (c === '/' && code[i + 1] === '>')) break
      if (c === '{') i = skipBraces(code, i)
      else if (c === '"' || c === "'") i = skipString(code, i) - 1
      else if (/[\w-]/.test(c) && /\s/.test(code[i - 1]!)) {
        const name = /^[\w-]+/.exec(code.slice(i))![0]
        attrs.push(name)
        i += name.length - 1
      }
    }
    out.push({ tag, attrs, line: code.slice(0, m.index).split('\n').length })
  }
  return out
}

/**
 * 规则:悬停提示统一用 Tooltip(Tooltip / TruncateText / Button 的 tooltip 属性),不用浏览器原生的 title 提示。
 * 返回「路径:行 <标签 title>」列表;allow 里的路径后缀跳过(如实现 Tooltip 本身的文件)。
 */
export function findNativeTitles(files: Record<string, string>, { allow = ['/ui/tooltip.tsx'] }: { allow?: string[] } = {}): string[] {
  const bad: string[] = []
  for (const [path, src] of Object.entries(files)) {
    if (!path.endsWith('.tsx') || isTest(path) || allow.some((a) => path.endsWith(a))) continue
    const lucide = new Set(
      [...src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'lucide-react'/g)].flatMap((m) =>
        m[1]!.split(',').map((s) =>
          s
            .trim()
            .split(/\s+as\s+/)
            .pop()!,
        ),
      ),
    )
    for (const t of jsxTags(src)) {
      if (!t.attrs.includes('title')) continue
      const intrinsic = /^[a-z]/.test(t.tag) && !ALLOWED_INTRINSIC.has(t.tag)
      if (intrinsic || t.tag.startsWith('motion.') || PASS_THROUGH.has(t.tag) || lucide.has(t.tag)) bad.push(`${path}:${t.line} <${t.tag} title>`)
    }
  }
  return bad
}
