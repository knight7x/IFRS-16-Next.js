'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator, ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { AccountMenu } from './Account';
import Wordmark from './Wordmark';

const resources = [
  {
    label: 'Guides',
    links: [
      ['Worked examples', '/examples'],
      ['Calculator guide', '/resources/documentation'],
      ['Standards guide', '/resources/standards-guide'],
      ['IFRS 16 overview', '/standards/ifrs-16'],
      ['Student practice', '/capabilities/students'],
    ],
  },
  {
    label: 'Lease accounting',
    links: [
      ['Lessee accounting', '/solutions/lessee'],
      ['Lessor accounting', '/solutions/lessor'],
      ['Sale & leaseback', '/solutions/sale-and-leaseback'],
      ['Branch leases', '/capabilities/banks'],
    ],
  },
  {
    label: 'In practice',
    links: [
      ['Finance teams', '/capabilities/accountants'],
      ['Audit firms', '/capabilities/auditors'],
      ['Validation centre', '/validation'],
      ['About the calculator', '/about/the-architect'],
    ],
  },
];
const feedback = [
  {
    label: 'Feedback',
    links: [
      ['Report a calculation difference', '/feedback?topic=findings'],
      ['Request a feature', '/feedback?topic=feature'],
      ['Report a bug', '/feedback?topic=bug'],
    ],
  },
];

function ThemeButton() {
  function toggle(button: HTMLButtonElement) {
    const root = document.documentElement;
    const change = () => {
      const dark = root.classList.toggle('dark');
      try {
        localStorage.setItem('theme', dark ? 'dark' : 'light');
      } catch {
        // The switch also works for this page when storage is unavailable.
      }
    };
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change();
      return;
    }
    const bounds = button.getBoundingClientRect();
    root.style.setProperty(
      '--theme-origin',
      `${bounds.left + bounds.width / 2}px ${bounds.top + bounds.height / 2}px`,
    );
    root.classList.add('switching-theme');
    const transition = document.startViewTransition(change);
    transition.finished.finally(() => {
      root.classList.remove('switching-theme');
      root.style.removeProperty('--theme-origin');
    });
  }

  return (
    <button type="button" className="nav-icon" onClick={(event) => toggle(event.currentTarget)}>
      <span className="dark:hidden">
        <Moon size={21} aria-hidden />
        <span className="sr-only">Dark mode</span>
      </span>
      <span className="hidden dark:block">
        <Sun size={21} aria-hidden />
        <span className="sr-only">Light mode</span>
      </span>
    </button>
  );
}

type MenuName = 'Resources' | 'Feedback' | 'Mobile';

export default function Header() {
  const pathname = usePathname();
  const [menu, setMenu] = useState<MenuName>();
  const header = useRef<HTMLElement>(null);
  const close = () => setMenu(undefined);

  useEffect(() => {
    if (!menu) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      header.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
      close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);

  const showLinks = (groups: typeof resources) =>
    groups.map((group) => (
      <div key={group.label}>
        <div className="nav-group">{group.label}</div>
        {group.links.map(([label, href]) => (
          <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={close}>
            {label}
          </Link>
        ))}
      </div>
    ));

  const dropdown = (name: 'Resources' | 'Feedback', groups: typeof resources) => (
    <div
      className="nav-dropdown"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        className="nav-item"
        data-current={
          groups.some((group) =>
            group.links.some(
              ([, href]) =>
                href.split('?')[0] === pathname ||
                (href === '/examples' && pathname.startsWith('/examples/')),
            ),
          ) || undefined
        }
        aria-expanded={menu === name}
        aria-controls={name + '-links'}
        onClick={() => setMenu(menu === name ? undefined : name)}
      >
        {name} <ChevronDown size={16} aria-hidden />
      </button>
      <div
        id={name + '-links'}
        hidden={menu !== name}
        className={'panel nav-popup ' + (name === 'Resources' ? 'resource-links' : 'feedback-links')}
      >
        {showLinks(groups)}
      </div>
    </div>
  );

  const calculator = (
    <Link href="/" className="nav-item" aria-current={pathname === '/' ? 'page' : undefined} onClick={close}>
      <Calculator size={18} aria-hidden /> Calculator
    </Link>
  );
  const pricing = (
    <Link
      href="/pricing"
      className="nav-item"
      aria-current={pathname === '/pricing' ? 'page' : undefined}
      onClick={close}
    >
      Pricing
    </Link>
  );
  const community = (
    <Link
      href="/community/discussions"
      className="nav-item"
      onClick={close}
      aria-current={pathname.startsWith('/community/') ? 'page' : undefined}
    >
      Community
    </Link>
  );

  return (
    <header
      id="top-menu"
      tabIndex={-1}
      ref={header}
      className="site-nav glass"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <Wordmark onClick={close} />
      <nav aria-label="Main" className="nav-desktop">
        {calculator}
        {dropdown('Resources', resources)}
        {pricing}
        {community}
        {dropdown('Feedback', feedback)}
      </nav>
      <div className="nav-actions">
        <ThemeButton />
        <div className="nav-account">
          <AccountMenu />
        </div>
        <button
          type="button"
          className="nav-icon nav-mobile-button"
          aria-label="Menu"
          aria-controls={menu === 'Mobile' ? 'mobile-links' : undefined}
          aria-expanded={menu === 'Mobile'}
          onClick={() => setMenu(menu === 'Mobile' ? undefined : 'Mobile')}
        >
          {menu === 'Mobile' ? <X /> : <Menu />}
        </button>
      </div>
      {menu === 'Mobile' && (
        <nav id="mobile-links" aria-label="Main" className="nav-mobile panel">
          <div className="nav-account">
            <AccountMenu />
          </div>
          {calculator}
          {pricing}
          {community}
          {showLinks([...resources, ...feedback])}
        </nav>
      )}
    </header>
  );
}
