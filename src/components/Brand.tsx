import { Clapperboard } from 'lucide-react'

export function Brand() {
  return (
    <a
      href="#top"
      className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card sm:gap-3"
      aria-label="CineVault, về đầu trang"
    >
      <span className="grid size-10 place-items-center rounded-xl bg-primary text-on-primary shadow-md shadow-primary/20 transition-colors duration-200 group-hover:bg-secondary">
        <Clapperboard aria-hidden="true" size={21} strokeWidth={1.8} />
      </span>
      <span className="hidden text-lg font-bold tracking-tight text-foreground min-[390px]:inline">
        Cine<span className="text-accent">Vault</span>
      </span>
    </a>
  )
}
