export interface UrgencyBadge {
  labelKey: string;
  vars?: Record<string, string | number>;
  cls: string;
  days: number;
}

export function getUrgencyBadge(dueDate: string): UrgencyBadge {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate + "T00:00:00");
  const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);

  if (days < -1)   return { days, labelKey: "statementCard.urgency.overdueMany",    vars: { n: Math.abs(days) }, cls: "bg-red-600 text-white" };
  if (days === -1) return { days, labelKey: "statementCard.urgency.overdueYesterday",                             cls: "bg-red-600 text-white" };
  if (days === 0)  return { days, labelKey: "statementCard.urgency.today",                                        cls: "bg-red-500 text-white" };
  if (days === 1)  return { days, labelKey: "statementCard.urgency.tomorrow",                                     cls: "bg-[#090957] text-white" };
  if (days <= 5)   return { days, labelKey: "statementCard.urgency.soonDays",        vars: { n: days },           cls: "bg-[#090957] text-white" };
  return            { days, labelKey: "statementCard.urgency.remainingDays",          vars: { n: days },           cls: "bg-[#090957] text-white" };
}
