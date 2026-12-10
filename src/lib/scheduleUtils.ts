export const ADMIN_SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const ADMIN_FULL_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export interface MonthlyRule {
  nth: number; // 1..5 or -1 (Last)
  day: string; // 'Sunday'..'Saturday'
}

export interface BranchScheduleConfig {
  openDays: string[];
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
  slotDurationMinutes: number;
  blockedDates?: string[];
}

export interface DoctorBranchScheduleForm {
  branchId: string;
  branchCode: string;
  branchName: string;
  days: string[];
  monthlyRules: MonthlyRule[];
  useBranchTimings: boolean;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  slotDurationMinutes: number;
  timings: string;
  scheduleSummary: string;
  timeSlots: string[];
  blockedDates: string[];
  maxPatientsPerSlot: number;
}

export function parseTimeToMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const amPm = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (amPm) {
    let h = parseInt(amPm[1], 10);
    const m = parseInt(amPm[2], 10);
    const mer = amPm[3].toUpperCase();
    if (mer === 'AM' && h === 12) h = 0;
    else if (mer === 'PM' && h !== 12) h += 12;
    return h * 60 + m;
  }
  const h24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (h24) {
    return parseInt(h24[1], 10) * 60 + parseInt(h24[2], 10);
  }
  return null;
}

export function formatMinutes12h(minutes: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, minutes));
  let h = Math.floor(safe / 60);
  const m = safe % 60;
  const mer = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${mer}`;
}

export function formatTimeRange12h(startTime?: string, endTime?: string): string {
  const s = parseTimeToMinutes(startTime);
  const e = parseTimeToMinutes(endTime);
  if (s === null || e === null || e <= s) return '';
  return `${formatMinutes12h(s)} - ${formatMinutes12h(e)}`;
}

export function generateScheduleSlots(
  startTime: string,
  endTime: string,
  intervalMinutes = 30,
  breakStart?: string,
  breakEnd?: string
): string[] {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  const step = Math.max(10, Math.min(180, Number(intervalMinutes) || 30));
  if (start === null || end === null || end <= start) return [];

  const bStart = parseTimeToMinutes(breakStart);
  const bEnd = parseTimeToMinutes(breakEnd);
  const hasBreak = bStart !== null && bEnd !== null && bEnd > bStart;

  const slots: string[] = [];
  for (let m = start; m < end; m += step) {
    if (hasBreak && bStart !== null && bEnd !== null && m >= bStart && m < bEnd) continue;
    slots.push(formatMinutes12h(m));
  }
  return slots;
}

export function formatMonthlyRule(rule: MonthlyRule): string {
  const ordMap: Record<number, string> = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: '5th', [-1]: 'Last' };
  const ord = ordMap[rule.nth] || `${rule.nth}th`;
  const short = rule.day.slice(0, 3);
  return `${ord} ${short}`;
}

export function formatScheduleSummary(days: string[] = [], monthlyRules: MonthlyRule[] = []): string {
  const tokens = [
    ...days.map((d) => d.slice(0, 3)),
    ...monthlyRules.map(formatMonthlyRule),
  ];
  return tokens.length > 0 ? tokens.join(', ') : 'On Appointment';
}
