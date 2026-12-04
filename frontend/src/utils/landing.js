export const ANNUAL_DISCOUNT_RATE = 0.2;

export function formatPlanPrice(monthlyUsd, billingCycle) {
  if (monthlyUsd === null || monthlyUsd === undefined) {
    return { amount: 'Custom', cadence: 'tailored SLA & VPC deployment' };
  }
  if (monthlyUsd === 0) {
    return { amount: '$0', cadence: 'free forever for core workspaces' };
  }
  if (billingCycle === 'annual') {
    const discounted = Math.round(monthlyUsd * (1 - ANNUAL_DISCOUNT_RATE));
    return { amount: `$${discounted}`, cadence: 'per workspace / month, billed annually' };
  }
  return { amount: `$${monthlyUsd}`, cadence: 'per workspace / month, billed monthly' };
}

export function validateWorkEmail(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter your work email address.' };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, error: 'Enter a valid email address (e.g. finance@company.com).' };
  }
  return { valid: true, email: trimmed.toLowerCase(), error: null };
}

export function filterFaqItems(items, query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return items;
  return items.filter(
    (item) =>
      item.question.toLowerCase().includes(normalized) ||
      item.answer.toLowerCase().includes(normalized) ||
      item.topic.toLowerCase().includes(normalized)
  );
}
