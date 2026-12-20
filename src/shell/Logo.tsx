import { cn } from '../lib/cn'

/** 默认图形:Star 系列的五角星(24x24 视口)。 */
export const STAR_PATH = 'M12 2.5l2.7 6.6 7.1.6-5.4 4.6 1.7 6.9L12 17.6 5.9 21.2l1.7-6.9L2.2 9.7l7.1-.6z'

export interface LogoProps {
  /** 应用名称 */
  name: string
  className?: string
  withText?: boolean
  /** 应用自己的图形(24x24 视口的 path);stroke>0 时按线宽描边,否则填充。默认五角星。 */
  glyph?: { d: string; stroke?: number }
  /** 名称过长时换行显示(默认单行截断) */
  wrap?: boolean
}

export function Logo({ name, className, withText = true, glyph, wrap = false }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-semibold tracking-tight', wrap && 'min-w-0', className)}>
      <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-brand shadow-md">
        {glyph?.stroke ? (
          <svg
            viewBox="0 0 24 24"
            className="size-[19px]"
            fill="none"
            stroke="white"
            strokeWidth={glyph.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d={glyph.d} />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-[18px] fill-white" aria-hidden>
            <path transform={glyph ? undefined : 'translate(0 -0.35)'} d={glyph?.d ?? STAR_PATH} />
          </svg>
        )}
      </span>
      {withText && (
        <span data-logo-text className={cn('text-[17px]', wrap ? 'min-w-0 [overflow-wrap:anywhere] leading-tight' : 'truncate')}>
          {name}
        </span>
      )}
    </span>
  )
}
