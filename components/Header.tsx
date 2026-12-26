'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

import { Menu, X, Sun, Moon, ChevronDown, BookOpen } from 'lucide-react';
import { AccountMenu } from './Account';

const NAV_ITEMS = [
  {
    label: 'Solutions',
    links: [
      { name: 'IFRS 16 Lessee', href: '/solutions/lessee', desc: 'ROU Asset & Liability Schedules' },
      { name: 'IFRS 16 Lessor', href: '/solutions/lessor', desc: 'Finance & Operating Leases' },
      { name: 'Sale & Leaseback', href: '/solutions/sale-and-leaseback', desc: 'Disposal & Rights Retained' },
    ],
  },
  {
    label: 'Capabilities',
    links: [
      { name: 'For Students', href: '/capabilities/students', desc: 'Practise exam scenarios' },
      { name: 'For Auditors', href: '/capabilities/auditors', desc: 'Check balances and entries' },
      { name: 'For Accountants', href: '/capabilities/accountants', desc: 'Automated Amortization' },
      { name: 'For Banks', href: '/capabilities/banks', desc: 'Review finance leases' },
    ],
  },
  {
    label: 'Resources',
    links: [
      { name: 'Documentation', href: '/resources/documentation', desc: 'How the calculation engine works' },
      { name: 'Standards Guide', href: '/resources/standards-guide', desc: 'IFRS 16 framework breakdown' },
    ],
  },
  {
    label: 'Community',
    links: [
      {
        name: 'Discussions',
        href: '/community/discussions',
        desc: 'Ask questions and connect with other IFRS 16 practitioners',
      },
    ],
  },
  {
    label: 'Feedback',
    links: [
      {
        name: 'Communicate Findings',
        href: '/feedback?topic=findings',
        desc: 'Share discrepancies or edge cases',
      },
      { name: 'Request a Feature', href: '/feedback?topic=feature', desc: 'Tell us what to build next' },
      { name: 'Report a Bug', href: '/feedback?topic=bug', desc: 'Submit technical UI/UX issues' },
    ],
  },
];

export default function Header() {
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState('');

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDark(document.documentElement.classList.contains('dark')));
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu('');
    };
    const outside = (e: PointerEvent) => {
      if (e.target instanceof Element && !e.target.closest('#top-menu')) setMenu('');
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', outside);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', outside);
    };
  }, []);

  const toggle = () => {
    document.documentElement.classList.toggle('dark', !dark);
    try {
      localStorage.setItem('theme', dark ? 'light' : 'dark');
    } catch {}
    setDark(!dark);
  };
  return (
    <header id="top-menu" className="relative z-40 text-white bg-[#0b1e31]">
      <div className="max-w-7xl mx-auto px-4 md:px-8 flex justify-between gap-3 items-center h-16 sm:h-[72px]">
        <Link
          href="/"
          onClick={() => setMenu('')}
          className="flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight"
        >
          <BookOpen className="text-[#5fe0cc]" size={25} strokeWidth={2.3} />
          LeaseAccounting
        </Link>
        <nav aria-label="Main" className="hidden xl:flex items-stretch gap-1 h-full">
          {NAV_ITEMS.map((item, i) => (
            <div
              key={item.label}
              className="relative flex items-center"
              onMouseEnter={() => setMenu(item.label)}
              onMouseLeave={() => setMenu('')}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setMenu('');
              }}
            >
              <button
                aria-expanded={menu === item.label}
                onClick={() => setMenu(item.label)}
                className="inline-flex gap-1 items-center text-sm text-slate-200 hover:text-white px-3 py-3"
              >
                {item.label} <ChevronDown size={15} />
              </button>
              {menu === item.label && (
                <div
                  className={
                    'panel absolute top-full p-2 w-[300px] shadow-xl ' + (i >= 3 ? 'right-0' : 'left-0')
                  }
                >
                  {item.links.map((l) => (
                    <Link
                      key={l.name}
                      href={l.href}
                      onClick={() => setMenu('')}
                      className="block p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
                    >
                      <span className="block text-sm font-semibold">{l.name}</span>
                      <span className="block text-[13px] muted mt-1">{l.desc}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <div className="flex items-center sm:gap-3">
          <button
            onClick={toggle}
            className="p-2.5 hover:bg-white/10 rounded-lg"
            aria-label={dark ? 'Light mode' : 'Dark mode'}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <div className="hidden xl:flex items-center gap-3">
            <AccountMenu />
          </div>
          <button
            className="xl:hidden p-2"
            aria-label="Menu"
            aria-expanded={menu === 'mobile'}
            onClick={() => setMenu(menu === 'mobile' ? '' : 'mobile')}
          >
            {menu === 'mobile' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu === 'mobile' && (
        <nav className="xl:hidden absolute inset-x-0 top-full bg-[#0b1e31] max-h-[78dvh] overflow-auto p-5 shadow-xl">
          <div className="flex flex-wrap items-center gap-2">
            <AccountMenu />
          </div>
          {NAV_ITEMS.map((item) => (
            <div key={item.label} className="mt-5 pt-4 border-t border-white/20">
              <div className="text-sm font-semibold text-[#5fe0cc] mb-2">{item.label}</div>
              {item.links.map((l) => (
                <Link key={l.name} className="block py-2.5" onClick={() => setMenu('')} href={l.href}>
                  {l.name}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      )}
    </header>
  );
}
