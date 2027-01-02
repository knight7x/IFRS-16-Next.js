'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { ArrowRight, Calculator, Check, FileSpreadsheet, Layers3 } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import PlanPreview, { BillingChoice } from '@/components/PlanPreview';
import { monthlyEquivalent, proposed, yearlySaving, type Interval } from '@/lib/pricing';

const plans = [
  {
    key: 'free',
    name: 'Free',
    icon: Calculator,
    purpose: 'Calculate and check a lease on screen.',
    includes: 'Included',
    features: [
      'Lessee, lessor and sale & leaseback',
      'Schedules, changes and journals',
      '48 worked examples',
      'Values-only Excel with sign-in',
    ],
  },
  {
    key: 'single',
    name: 'Single lease',
    icon: FileSpreadsheet,
    purpose: 'Prepare an Excel workpaper for one lease.',
    includes: 'Everything in Free, plus',
    features: [
      'One formula-linked Excel workbook',
      'Editable inputs and linked schedules',
      'Debit and credit checks by entry',
      'Reconciliation to the original figures',
    ],
  },
  {
    key: 'professional',
    name: 'Professional',
    icon: Layers3,
    purpose: 'Manage leases across reporting periods.',
    includes: 'Everything in Single lease, plus',
    features: [
      'Unlimited formula workpapers',
      'Saved lease portfolios',
      'Version history and comparisons',
      'Combined disclosure notes',
    ],
  },
] as const;

export default function Plans({ children }: { children: ReactNode }) {
  const [interval, setBilling] = useState<Interval>('monthly');
  const annual = interval === 'annual';
  return (
    <SitePage
      group="Pricing preview"
      title="Plans and pricing"
      intro="These are proposed prices in USD. All current features remain free during the preview."
      action={
        <div className="price-controls">
          <span>Professional billing</span>
          <BillingChoice interval={interval} change={setBilling} />
        </div>
      }
    >
      <section aria-label="Proposed plans" className="price-list site-rim">
        {plans.map(({ key, name, purpose, icon: Icon, includes, features }) => {
          const pro = key === 'professional',
            single = key === 'single';
          return (
            <article key={key} className={'site-panel price-card price-' + key}>
              <div className="price-name">
                <span>
                  <Icon size={21} aria-hidden />
                </span>
                <h2>{name}</h2>
              </div>
              <p className="price-purpose">{purpose}</p>
              <div
                className="price-tag"
                aria-live={pro ? 'polite' : undefined}
                aria-atomic={pro || undefined}
              >
                <div>
                  <strong>${pro ? proposed[interval] : single ? proposed.single : 0}</strong>
                  <span>{pro ? (annual ? ' / year' : ' / month') : single ? ' one time' : ''}</span>
                </div>
                <p>
                  {pro ? (
                    annual ? (
                      <>Equivalent to ${monthlyEquivalent} per month</>
                    ) : (
                      <>
                        Or ${proposed.annual} per year, saving ${yearlySaving}
                      </>
                    )
                  ) : single ? (
                    'One lease, no subscription'
                  ) : (
                    'Calculate without an account'
                  )}
                </p>
              </div>
              <p className="price-includes">{includes}</p>
              <ul>
                {features.map((feature) => (
                  <li key={feature}>
                    <Check size={17} strokeWidth={2.4} aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              {key === 'free' ? (
                <Link href="/" className="secondary">
                  Open calculator <ArrowRight size={16} aria-hidden />
                </Link>
              ) : (
                <PlanPreview plan={key} interval={interval} className={pro ? 'primary' : 'secondary'}>
                  {single ? 'Preview single lease' : 'Preview Professional'}{' '}
                  <ArrowRight size={16} aria-hidden />
                </PlanPreview>
              )}
            </article>
          );
        })}
      </section>
      <noscript>
        <p className="price-js">
          Enable JavaScript for plan previews. The sample workpaper is available below.
        </p>
      </noscript>
      {children}
    </SitePage>
  );
}
