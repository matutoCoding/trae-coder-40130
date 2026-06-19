export function formatDate(date: string | Date, format = 'YYYY-MM-DD'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', String(year))
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
}

export function formatDateTime(date: string | Date): string {
  return formatDate(date, 'YYYY-MM-DD HH:mm');
}

export function formatMoney(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function getMonthRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function getQuarterRange(): { start: string; end: string } {
  const now = new Date();
  const quarter = Math.floor(now.getMonth() / 3);
  const start = new Date(now.getFullYear(), quarter * 3, 1);
  const end = new Date(now.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function getYearRange(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function getCycleRangeByType(cycleType: 'monthly' | 'quarterly' | 'yearly'): { start: string; end: string } {
  switch (cycleType) {
    case 'monthly':
      return getMonthRange();
    case 'quarterly':
      return getQuarterRange();
    case 'yearly':
      return getYearRange();
  }
}

export function isDateInCycle(date: string | Date, cycleType: 'monthly' | 'quarterly' | 'yearly'): boolean {
  const target = typeof date === 'string' ? new Date(date) : new Date(date);
  const { start, end } = getCycleRangeByType(cycleType);
  const startTime = new Date(start).getTime();
  const endTime = new Date(end).getTime();
  const targetTime = target.getTime();
  return targetTime >= startTime && targetTime <= endTime;
}
