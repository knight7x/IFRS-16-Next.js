import { ReadingPage } from './ReadingPage';
import type { Mode } from '@/lib/types';
import { modes } from '@/lib/workspace';

type Section = [title: string, body: string, id?: string];
export default function Guide({
  group,
  title,
  intro,
  mode,
  sections,
  reference,
}: {
  group: string;
  title: string;
  intro: string;
  mode: Mode;
  sections: Section[];
  reference: string;
}) {
  return (
    <ReadingPage
      group={group}
      title={title}
      intro={intro}
      action={['Open ' + modes[mode].toLowerCase() + ' calculator', '/?tab=' + mode]}
      reference={reference}
      chapters={sections.map(([heading, body, id], i) => ({
        heading,
        id: id || 'section-' + i,
        body: body.split('\n').map((line) => <p key={line}>{line}</p>),
      }))}
    />
  );
}
