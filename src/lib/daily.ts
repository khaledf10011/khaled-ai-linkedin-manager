const categories = [
  ['الإدارة والسكرتارية التنفيذية', 'Administration & executive support'],
  ['الإدارة المالية والمحاسبة', 'Finance & accounting'],
  ['الموارد البشرية', 'Human resources'],
  ['التحول الرقمي والذكاء الاصطناعي', 'Digital transformation & AI'],
  ['الإدارة الرياضية والحوكمة', 'Sports management & governance'],
] as const;

export function riyadhDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(date);
}

export function dailyCategory(date: string) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return categories[weekday] ?? null;
}
