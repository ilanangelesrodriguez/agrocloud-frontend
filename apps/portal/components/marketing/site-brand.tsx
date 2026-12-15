import Image from "next/image";
import Link from "next/link";

export function SiteBrand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      aria-label="AgroCloud AI · Inicio"
      className="inline-flex min-w-0 items-center gap-1.5 focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:gap-2"
      href="/"
    >
      <Image
        priority
        alt=""
        aria-hidden="true"
        className="size-8 shrink-0 rounded-xl sm:size-9"
        height={38}
        src="/agrocloud/logo-mark.svg"
        width={38}
      />
      <span
        className={`whitespace-nowrap font-sans text-base font-bold tracking-tight text-foreground sm:text-lg ${compact ? "sm:hidden" : ""}`}
      >
        Agro<span className="text-accent">Cloud</span>
        <span className="ml-1 align-top text-[10px] font-semibold text-muted">AI</span>
      </span>
    </Link>
  );
}
