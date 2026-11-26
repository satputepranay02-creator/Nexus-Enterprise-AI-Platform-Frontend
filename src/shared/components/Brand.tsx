// The Nexus logo and name.
export function Brand({ dark }: { dark?: boolean }) {
  return (
    <span
      className={
        'inline-flex items-center gap-2.5 text-[1.65rem] leading-none font-[650] tracking-[-0.065em] ' +
        (dark ? 'text-ink' : 'text-[#f7faf3]')
      }
    >
      <img src="/nexus.svg" alt="" className="size-8" />
      Nexus<span className="-ml-2.5 text-accent">.</span>
    </span>
  )
}
