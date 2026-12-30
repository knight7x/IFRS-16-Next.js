export const feedbackTopics = [
  {
    key: 'findings',
    subject: 'Communicate Findings',
    title: 'Share a calculation finding',
    desc: 'Tell us where a result differs from your working.',
    hint: 'Include the payment dates, rate and timing. Compare the result you expected with the amount shown.',
  },
  {
    key: 'bug',
    subject: 'Report a Bug',
    title: 'Report a bug',
    desc: 'Let us know what went wrong on your device.',
    hint: 'Tell us which page you used, the steps to reproduce the problem and your browser or device.',
  },
  {
    key: 'feature',
    subject: 'Request a Feature',
    title: 'Request a feature',
    desc: 'Suggest a lease scenario, report or export option.',
    hint: 'Describe the task you want to complete, what you do today and what would make it easier.',
  },
  {
    key: 'business',
    subject: 'Business Inquiries',
    title: 'Business inquiries',
    desc: 'Ask about licensing, partnerships or integrations.',
    hint: 'Describe your team, how you plan to use the calculator and any integration requirements.',
  },
] as const;
