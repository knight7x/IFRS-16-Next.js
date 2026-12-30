'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

// Keep the actual table and inputs mounted. Moving them between two trees would
// discard scroll position, selections and unsaved edits.
export function useReviewFocus(title: string) {
  const [active, setActive] = useState(false);
  const node = useRef<HTMLElement>(null);
  const enter = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  useLayoutEffect(() => {
    if (!active) {
      if (restore.current) enter.current?.focus({ preventScroll: true });
      restore.current = false;
      return;
    }
    const host = node.current!;
    restore.current = true;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const muted: HTMLElement[] = [];
    for (let el: HTMLElement | null = host; el && el !== document.body; el = el.parentElement) {
      for (const sibling of Array.from(el.parentElement!.children)) {
        if (
          sibling !== el &&
          sibling instanceof HTMLElement &&
          !sibling.inert &&
          !sibling.matches('script,style,link')
        ) {
          sibling.inert = true;
          muted.push(sibling);
        }
      }
    }
    host.scrollTop = 0;
    exit.current?.focus({ preventScroll: true });
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      if (document.querySelector('dialog[open]')) return;
      if (event.target instanceof HTMLInputElement && event.target.type === 'search' && event.target.value)
        return;
      if (event.target instanceof Element && !host.contains(event.target) && event.target !== document.body)
        return;
      event.preventDefault();
      setActive(false);
    }
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('keydown', escape);
      document.body.style.overflow = previous;
      for (const sibling of muted) sibling.inert = false;
    };
  }, [active]);
  return {
    frame: {
      ref: node,
      'data-focus-view': active,
      role: active ? 'dialog' : undefined,
      'aria-modal': active || undefined,
      'aria-label': active ? title : undefined,
    },
    active,
    leave: () => setActive(false),
    button: (
      <button
        type="button"
        className="secondary review-enter non-printable"
        ref={enter}
        onClick={() => setActive(true)}
      >
        <Maximize2 size={16} aria-hidden />
        Focus mode
      </button>
    ),
    bar: active && (
      <div className="focus-bar non-printable">
        <strong>{title}</strong>
        <button type="button" className="secondary" ref={exit} onClick={() => setActive(false)}>
          <Minimize2 size={16} aria-hidden />
          Exit focus <kbd>Esc</kbd>
        </button>
      </div>
    ),
  };
}
