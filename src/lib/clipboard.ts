/**
 * 复制文本。navigator.clipboard 只在安全上下文(HTTPS / localhost)可用,
 * 普通 HTTP 访问时退回到隐藏 textarea + execCommand('copy')。
 * 成功返回 true;两种方式都失败返回 false(调用方应提示用户手动复制)。
 */
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 权限被拒等情况,继续尝试兜底方案
    }
  }
  const prevFocus = document.activeElement as HTMLElement | null
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  // 放在可视区域外但保持可聚焦;fixed 避免页面滚动。
  ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;'
  // 对话框、右键/下拉菜单(Radix)会捕获焦点,挂在当前焦点所在的容器里才能成功聚焦;
  // 否则 focus() 会被焦点陷阱吞掉,execCommand 复制的是空选区(却返回 true)。
  const host = (prevFocus?.closest('[role="dialog"],[role="alertdialog"],[role="menu"]') as HTMLElement | null) ?? document.body
  host.appendChild(ta)
  ta.focus()
  ta.select()
  ta.setSelectionRange(0, text.length)
  let ok = false
  try {
    // 没拿到焦点就不可能复制到内容,不要把空复制谎报成功,让调用方提示手动复制。
    ok = document.activeElement === ta && document.execCommand('copy')
  } catch {
    ok = false
  }
  host.removeChild(ta)
  prevFocus?.focus?.()
  return ok
}
