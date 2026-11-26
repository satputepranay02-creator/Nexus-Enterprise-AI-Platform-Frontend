// The shared button and its style variants (default, primary, danger, icon).
import type { ButtonHTMLAttributes } from 'react'

const variants = {
  default: 'border border-line bg-white text-ink px-[0.85rem] py-[0.55rem]',
  primary:
    'border border-[#b4d98d] bg-accent text-[#233c23] font-semibold px-4 py-[0.62rem] disabled:opacity-55',
  danger: 'border border-line bg-[#864330] text-white px-[0.85rem] py-[0.55rem]',
  icon: 'p-[0.4rem] text-ink',
}
export type Variant = keyof typeof variants

export function buttonClass(variant: Variant = 'default', extra = '') {
  return `inline-flex items-center justify-center gap-2 rounded-lg font-[550] no-underline hover:enabled:brightness-96 ${variants[variant]} ${extra}`
}

export function Button({
  variant,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={buttonClass(variant, className)} {...props} />
}
