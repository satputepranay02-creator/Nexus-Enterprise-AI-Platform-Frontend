// Page frame, page title, and shared Tailwind class names used across pages.
import type { ReactNode } from 'react'

export function Page({ children, chat }: { children: ReactNode; chat?: boolean }) {
  return (
    <div
      className={
        'mx-auto flex w-[min(100%,1240px)] flex-col px-[clamp(24px,3.4vw,59px)] pt-[34px] pb-12 max-md:px-5 max-md:pt-[22px] max-md:pb-9 max-sm:gap-[21px] max-sm:px-3.5 max-sm:pt-4 max-sm:pb-7 ' +
        (chat ? 'gap-6' : 'gap-[27px]')
      }
    >
      {children}
    </div>
  )
}

export const overline = 'font-mono text-[0.73rem] leading-[1.3] font-semibold tracking-[0.12em]'

export function PageTitle({
  kicker,
  title,
  description,
}: {
  kicker: string
  title: string
  description: string
}) {
  return (
    <header className="mt-3 mb-[3px]">
      <span className={overline + ' text-[#5e7852]'}>{kicker}</span>
      <h1 className="mt-[0.4rem] mb-[0.6rem] text-[clamp(1.8rem,3vw,3rem)]">{title}</h1>
      <p className="text-muted">{description}</p>
    </header>
  )
}

export const panel = 'overflow-hidden rounded-xl border border-line bg-white'
export const backLink = 'self-start text-[0.9rem] underline'
export const listPanel = panel + ' divide-y divide-[#e7eae3]'
export const recordClass =
  'flex min-h-[58px] items-center gap-[13px] px-[17px] py-2.5 text-ink hover:bg-[#f6f8f1] max-sm:flex-wrap max-sm:gap-2 max-sm:p-[11px] [&>svg]:text-[#788370]'
export const recordIcon =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f1f4ed] text-[#66765e]'
export const recordTitle = 'flex-1 text-[0.91rem] max-sm:[overflow-wrap:anywhere]'
export const detailPanel = panel + ' mt-3 p-[22px] max-sm:p-3.5'
export const detailList = 'mb-5 grid grid-cols-[minmax(110px,1fr)_3fr] gap-x-5 gap-y-3'
export const codeBlock =
  'rounded-lg bg-[#f1f4ec] p-3.5 font-mono text-sm whitespace-pre-wrap [overflow-wrap:anywhere]'
