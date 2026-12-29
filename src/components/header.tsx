"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";

import { usePathname } from "next/navigation";

const descriptions: Record<string,string> = {
  "/pessoa-juridica": "Gestão patrimonial e inteligência de mercado.",
  "/pessoa-fisica": "Pesquisa quantitativa e análise de ações.",
};

type MenuItem = { href: string; label: string; product: string };

const solutions: MenuItem[] = [
  { href: "/pessoa-juridica", label: "Para Pessoa Jurídica", product: "Django Wealth" },
  { href: "/pessoa-fisica", label: "Para Pessoa Física", product: "Django AI" },
];

// Planos por produto. Django AI entra aqui quando a página de planos dele existir.
const plans: MenuItem[] = [
  { href: "/pessoa-juridica/planos", label: "Para Pessoa Jurídica", product: "Django Wealth" },
];

const planDescriptions: Record<string, string> = {
  "/pessoa-juridica/planos": "Monte sua assinatura e simule o valor mensal.",
};

const demoHref = "/pessoa-juridica/demonstracao";

const productLinks = [
  { href: "/pessoa-fisica#produto", label: "Produto", product: "" },
  { href: "/pessoa-fisica#research", label: "Research", product: "" },
  { href: "/pessoa-fisica#tecnologia", label: "Tecnologia", product: "" },

];

const DOWNLOAD_HREF = "/pessoa-fisica#download";

function MenuIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M4 9h16" />
      <path d="M4 15h16" />
    </svg>
  );
}

function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6l-12 12" />
    </svg>
  );
}

function DownArrow() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3v9M4 8.5 8 12l4-3.5" />
    </svg>
  );
}

/** Menu suspenso do cabeçalho (Soluções, Planos): mesmo visual e comportamento. */
function Dropdown({ id, label, items, home, pathname }: { id: string; label: string; items: MenuItem[]; home: boolean; pathname: string }) {
  const [expanded, setExpanded] = useState(false);
  const dropdown = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!expanded) return;
    function dismiss(event: PointerEvent) {
      if (!dropdown.current?.contains(event.target as Node)) setExpanded(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [expanded]);

  return (
    <div ref={dropdown} className="relative text-sm font-medium"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          setExpanded(false);
          dropdown.current?.querySelector("button")?.focus();
        }
      }}>
      <button type="button" aria-expanded={expanded} aria-controls={id}
        className="flex cursor-pointer items-center gap-2 py-2"
        onClick={() => setExpanded(!expanded)}>
        {label}
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className={expanded ? "rotate-180" : ""}>
          <path d="m2 4 4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" />
        </svg>
      </button>
      <div id={id} inert={!expanded} className={`absolute left-0 top-full mt-2 ${home ? "w-[352px]" : "w-64"} rounded-xl border border-black/10 bg-white p-2 shadow-sm transition duration-200 motion-reduce:transition-none ${expanded ? "opacity-100" : "pointer-events-none -translate-y-1 opacity-0"}`}>
        {items.map(item => (
          <Link key={item.href} href={item.href} onClick={() => setExpanded(false)}
            aria-current={pathname === item.href ? "page" : undefined}
            className="group relative block rounded-lg px-4 py-3 transition-colors hover:bg-black/[.035] aria-current:bg-green-50">
            <span className="block text-xs text-black/60">{item.label}</span>
            <span className="mt-1 block font-display text-lg">{item.product}</span>
            {home && <>
              <span className="mt-1 block text-[13px] font-normal text-black/65">{descriptions[item.href] ?? planDescriptions[item.href]}</span>
              <span aria-hidden="true" className="absolute right-5 top-5 text-lg transition-transform group-hover:translate-x-1 group-hover:text-green-700">→</span>
            </>}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function Header() {
  const pathname = usePathname();
  const home = pathname === "/";
  const personal = pathname.startsWith("/pessoa-fisica");
  const links = [...(personal ? productLinks : []), { href: "/about", label: "Sobre", product: "" }];
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function closeMenu(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) toggleRef.current?.focus();
  }

  return (
    <>
      <header
        className={[
          home ? "sticky top-0 z-50 border-b backdrop-blur-md transition-colors duration-300" : "sticky top-0 z-50 border-b backdrop-blur-xl transition-[background-color,border-color] duration-300",
          scrolled || open
            ? "border-[color:var(--color-border)] bg-[color:rgb(255_255_255_/_90%)]"
            : home ? "border-black/[.07] bg-[#fcf9f5]" : "border-transparent bg-[#fcf9f5]",
        ].join(" ")}
      >
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm"
        >
          Pular para o conteúdo
        </a>

        <div className={home ? "mx-auto flex h-16 max-w-[1520px] items-center justify-between gap-3 px-5 md:px-[4%] lg:h-[82px]" : "mx-auto flex h-16 max-w-[1580px] lg:px-[3.5%] items-center justify-between gap-3 px-5 md:px-8 lg:h-[5.5rem]"}>
          <Link href="/" aria-label="Django Technologies — início" className={home ? "relative -ml-1 block h-9 w-[152px] shrink-0 lg:h-[42px] lg:w-[188px]" : "relative block h-9 w-[9.5rem] shrink-0 lg:h-12 lg:w-[14rem]"}>
            <Image
              src="/logo_djangotech_horizontal_transparent.png"
              alt="Django Technologies"
              fill
              priority
              sizes="224px"
              className="object-contain object-left"
            />
          </Link>

          <nav aria-label="Principal" className="ml-auto hidden items-center gap-8 lg:mr-6 lg:flex">
            <Dropdown id="solutions" label="Soluções" items={solutions} home={home} pathname={pathname} />
            <Dropdown id="plans" label="Planos" items={plans} home={home} pathname={pathname} />
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="relative py-2 text-[14px] font-medium text-[color:rgb(5_5_5_/_72%)] transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-[var(--brand-green)] after:transition-transform after:duration-300 hover:text-[var(--brand-black)] hover:after:scale-x-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {personal ? <Link
              href={DOWNLOAD_HREF}
              className="group hidden h-10 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--brand-black)] px-5 text-[14px] font-medium text-white transition-colors duration-200 hover:bg-[#1d201d] focus-visible:ring-4 focus-visible:ring-[color:var(--focus-ring)] sm:inline-flex"
            >
              Baixar o app
              <DownArrow />
            </Link> : <Link href={demoHref} className="hidden items-center gap-3 rounded-full bg-black px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-green)] hover:text-black sm:flex">Agendar demonstração <span aria-hidden="true">↗</span></Link>}

            <button
              ref={toggleRef}
              type="button"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => (open ? closeMenu(false) : setOpen(true))}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[color:rgb(5_5_5_/_10%)] bg-white text-[var(--brand-black)] transition-colors duration-200 hover:border-[color:rgb(5_5_5_/_24%)] focus-visible:ring-4 focus-visible:ring-[color:var(--focus-ring)] lg:hidden"
            >
              {open ? <XIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Fora do <header>: o backdrop-filter do header faria os elementos fixed se posicionarem nele. */}
      {open ? (
        <div className="lg:hidden">
          <div
            className="fixed inset-0 z-40 bg-[color:rgb(5_5_5_/_45%)] backdrop-blur-[2px]"
            onClick={() => closeMenu(true)}
            aria-hidden="true"
          />
          <div className="fixed inset-x-0 top-16 z-[45] max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-[color:var(--color-border)] bg-white shadow-[0_24px_60px_rgba(5,5,5,0.16)]">
            <nav id="mobile-navigation" aria-label="Menu" className="mx-auto flex max-w-screen-xl flex-col px-5 pb-6 pt-2 md:px-8">
              <p className="pt-4 font-mono text-xs uppercase tracking-widest">Soluções</p>
              {[...solutions, ...links, ...plans].map((item, index) => (
                <React.Fragment key={item.href}>
                {item === plans[0] && <p className="pt-6 font-mono text-xs uppercase tracking-widest">Planos</p>}
                <Link
                  ref={index === 0 ? firstLinkRef : undefined}
                  href={item.href}
                  onClick={() => closeMenu(false)}
                  className="flex items-center justify-between border-b border-[color:var(--color-border)] py-4 font-display text-xl font-medium tracking-[-0.02em] text-[var(--brand-black)]"
                >
                  <span>{item.product && <span className="block text-xs text-black/60">{item.label}</span>}{item.product || item.label}
                    {home && item.product && <span className="mt-1 block font-sans text-[13px] font-normal tracking-normal text-black/65">{descriptions[item.href] ?? planDescriptions[item.href]}</span>}
                  </span>
                  <span className="text-[color:rgb(5_5_5_/_30%)]" aria-hidden="true">→</span>
                </Link>
                </React.Fragment>
              ))}
              {personal ? <Link
                href={DOWNLOAD_HREF}
                onClick={() => closeMenu(false)}
                className="mt-5 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--brand-black)] text-[15px] font-medium text-white"
              >
                Baixar o app
                <DownArrow />
              </Link> : <Link href={demoHref} onClick={() => closeMenu(false)} className="mt-5 rounded-full bg-black p-4 text-center text-white sm:hidden">Agendar demonstração ↗</Link>}
            </nav>
          </div>
        </div>
      ) : null}
    </>
  );
}
