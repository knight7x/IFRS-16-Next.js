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
      title="Contact LeaseAccounting"
      intro="Report a difference in a schedule, ask about using the calculator in your practice or suggest a feature. Use sample figures and leave out client details."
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
