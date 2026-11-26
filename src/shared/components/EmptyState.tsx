// Messages shown when a list has nothing in it yet.
import type { ReactNode } from 'react'

const emptyBox =
  'grid place-items-center gap-2 rounded-xl border border-dashed border-[#ccd4c6] px-5 py-[55px] text-center [&>svg]:size-[30px] [&>svg]:text-[#728667]'

export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div className={emptyBox}>
      {icon}
      <h2>{title}</h2>
      <p className="text-muted">{children}</p>
    </div>
  )
}

export function EmptyText({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-[0.6rem] py-3.5 text-muted">{children}</p>
}
