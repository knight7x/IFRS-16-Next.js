import { Bug, Building2, Lightbulb, Calculator } from 'lucide-react';
import { ContactEmail, SitePage, TopicList } from '@/components/SitePage';
import { feedbackTopics } from '@/lib/feedbackTopics';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata('/about/contact');

export default function ContactPage() {
  const icons = { findings: Calculator, bug: Bug, feature: Lightbulb, business: Building2 };
  return (
    <SitePage
      group="About"
      title="Get in touch"
      intro="Choose a topic to open the right form, or email us directly."
      action={<ContactEmail />}
    >
      <TopicList
        topics={feedbackTopics.map(({ key, title, desc }) => {
          const Icon = icons[key];
          return { title, desc, icon: <Icon size={22} />, href: '/feedback?topic=' + key };
        })}
      />
    </SitePage>
  );
}
