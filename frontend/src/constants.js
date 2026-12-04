export const SERVICE_OPTIONS = [
  'Software Development',
  'Website Building',
  'Digital Marketing',
  'Meta Ads Management',
  'SEO',
  'UI/UX Design',
  'E-commerce'
];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Won',
  'Lost'
];

export const PRIORITIES = ['High', 'Medium', 'Low'];

export const LEAD_SOURCES = [
  'Website',
  'Meta Ad',
  'Referral',
  'LinkedIn',
  'Cold Outreach',
  'Other'
];

export const ACTIVITY_TYPES = ['Call', 'Email', 'Meeting', 'Note'];

export const CALL_OUTCOMES = [
  'Interested',
  'Callback Requested',
  'No Answer',
  'Voicemail',
  'Sent Proposal',
  'Not Interested'
];

export const STATUS_DOTS = {
  New: 'bg-sky-500',
  Contacted: 'bg-indigo-500',
  Qualified: 'bg-violet-500',
  'Proposal Sent': 'bg-amber-500',
  Negotiation: 'bg-orange-500',
  Won: 'bg-emerald-600',
  Lost: 'bg-rose-500'
};

export const STATUS_COLORS = {
  New: 'bg-sky-50/80 text-sky-800 border-sky-200/80',
  Contacted: 'bg-indigo-50/80 text-indigo-800 border-indigo-200/80',
  Qualified: 'bg-violet-50/80 text-violet-800 border-violet-200/80',
  'Proposal Sent': 'bg-amber-50/80 text-amber-800 border-amber-200/80',
  Negotiation: 'bg-orange-50/80 text-orange-800 border-orange-200/80',
  Won: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80',
  Lost: 'bg-rose-50/80 text-rose-800 border-rose-200/80'
};

export const PRIORITY_COLORS = {
  High: 'text-[#C84B31] bg-[#C84B31]/8 border-[#C84B31]/25',
  Medium: 'text-amber-800 bg-amber-50 border-amber-200/80',
  Low: 'text-[#68635B] bg-[#F1EDE4] border-[#E6E2D8]'
};

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(Number(amount || 0));
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso.includes('T') ? iso : `${iso.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
