'use client';

import React, { useState } from 'react';
import { Calendar, Clock, Plus, RefreshCw, X } from 'lucide-react';
import {
  ADMIN_FULL_DAYS,
  ADMIN_SHORT_DAYS,
  BranchScheduleConfig,
  DoctorBranchScheduleForm,
  formatMonthlyRule,
  formatScheduleSummary,
  formatTimeRange12h,
  generateScheduleSlots,
  MonthlyRule,
} from '@/lib/scheduleUtils';

interface BranchOptionWithSchedule {
  _id: string;
  name: string;
  code: string;
  opdTimings?: string;
  scheduleConfig?: BranchScheduleConfig;
}

interface BranchScheduleEditorProps {
  branch: BranchOptionWithSchedule;
  schedule: DoctorBranchScheduleForm;
  onChange: (updated: DoctorBranchScheduleForm) => void;
}

export function createDefaultScheduleForBranch(
  branch: BranchOptionWithSchedule
): DoctorBranchScheduleForm {
  const cfg = branch.scheduleConfig;
  const openDays =
    Array.isArray(cfg?.openDays) && cfg.openDays.length > 0
      ? [...cfg.openDays]
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const startTime = cfg?.startTime || '09:00';
  const endTime = cfg?.endTime || '19:00';
  const breakStart = cfg?.breakStart || '';
  const breakEnd = cfg?.breakEnd || '';
  const slotDurationMinutes = cfg?.slotDurationMinutes || 30;
  const timeSlots = generateScheduleSlots(
    startTime,
    endTime,
    slotDurationMinutes,
    breakStart,
    breakEnd
  );

  return {
    branchId: branch._id,
    branchCode: branch.code,
    branchName: branch.name,
    days: openDays,
    monthlyRules: [],
    useBranchTimings: true,
    startTime,
    endTime,
    breakStart,
    breakEnd,
    slotDurationMinutes,
    timings: formatTimeRange12h(startTime, endTime) || branch.opdTimings || '09:00 AM - 07:00 PM',
    scheduleSummary: formatScheduleSummary(openDays, []),
    timeSlots,
    blockedDates: [],
    maxPatientsPerSlot: 1,
  };
}

export function BranchScheduleEditor({ branch, schedule, onChange }: BranchScheduleEditorProps) {
  const [monthlyNth, setMonthlyNth] = useState<number>(1);
  const [monthlyDay, setMonthlyDay] = useState<string>('Sunday');
  const [leaveDateInput, setLeaveDateInput] = useState<string>('');
  const [showSlotGrid, setShowSlotGrid] = useState<boolean>(false);

  const emit = (patch: Partial<DoctorBranchScheduleForm>) => {
    const next: DoctorBranchScheduleForm = { ...schedule, ...patch };
    if (next.useBranchTimings && branch.scheduleConfig) {
      next.startTime = branch.scheduleConfig.startTime || '09:00';
      next.endTime = branch.scheduleConfig.endTime || '19:00';
      next.breakStart = branch.scheduleConfig.breakStart || '';
      next.breakEnd = branch.scheduleConfig.breakEnd || '';
      next.slotDurationMinutes = branch.scheduleConfig.slotDurationMinutes || 30;
      next.timeSlots = generateScheduleSlots(
        next.startTime,
        next.endTime,
        next.slotDurationMinutes,
        next.breakStart,
        next.breakEnd
      );
    } else if (
      'startTime' in patch ||
      'endTime' in patch ||
      'breakStart' in patch ||
      'breakEnd' in patch ||
      'slotDurationMinutes' in patch ||
      'useBranchTimings' in patch
    ) {
      next.timeSlots = generateScheduleSlots(
        next.startTime,
        next.endTime,
        next.slotDurationMinutes,
        next.breakStart,
        next.breakEnd
      );
    }
    next.timings = formatTimeRange12h(next.startTime, next.endTime) || next.timings;
    next.scheduleSummary = formatScheduleSummary(next.days, next.monthlyRules);
    onChange(next);
  };

  const toggleDay = (day: string) => {
    const exists = schedule.days.includes(day);
    emit({
      days: exists ? schedule.days.filter((d) => d !== day) : [...schedule.days, day],
    });
  };

  const addMonthlyRule = () => {
    const exists = schedule.monthlyRules.some(
      (r) => r.nth === monthlyNth && r.day.toLowerCase() === monthlyDay.toLowerCase()
    );
    if (exists) return;
    emit({
      monthlyRules: [...schedule.monthlyRules, { nth: monthlyNth, day: monthlyDay }],
    });
  };

  const removeMonthlyRule = (rule: MonthlyRule) => {
    emit({
      monthlyRules: schedule.monthlyRules.filter(
        (r) => !(r.nth === rule.nth && r.day === rule.day)
      ),
    });
  };

  const generatedAllSlots = generateScheduleSlots(
    schedule.startTime,
    schedule.endTime,
    schedule.slotDurationMinutes,
    schedule.breakStart,
    schedule.breakEnd
  );

  const toggleIndividualSlot = (slotLabel: string) => {
    const exists = schedule.timeSlots.includes(slotLabel);
    const updated = exists
      ? schedule.timeSlots.filter((s) => s !== slotLabel)
      : generatedAllSlots.filter((s) => s === slotLabel || schedule.timeSlots.includes(s));
    emit({ timeSlots: updated });
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {branch.name}
          </span>
          <span className="ml-2 rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-200">
            {branch.code}
          </span>
        </div>
        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
          {formatScheduleSummary(schedule.days, schedule.monthlyRules)} • {schedule.timings}
        </span>
      </div>

      {/* Use Branch Default Timings Toggle */}
      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          checked={schedule.useBranchTimings}
          onChange={(e) => emit({ useBranchTimings: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-susrutha-brand focus:ring-susrutha-brand"
        />
        <span className="font-medium text-slate-700 dark:text-slate-300">
          Use Branch Default Hours ({branch.opdTimings || '09:00 AM - 07:00 PM'})
        </span>
      </label>

      {!schedule.useBranchTimings && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Start Time</label>
            <input
              type="time"
              value={schedule.startTime}
              onChange={(e) => emit({ startTime: e.target.value })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">End Time</label>
            <input
              type="time"
              value={schedule.endTime}
              onChange={(e) => emit({ endTime: e.target.value })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Slot Interval</label>
            <select
              value={schedule.slotDurationMinutes}
              onChange={(e) => emit({ slotDurationMinutes: Number(e.target.value) })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            >
              <option value={15}>15 mins</option>
              <option value={20}>20 mins</option>
              <option value={30}>30 mins</option>
              <option value={45}>45 mins</option>
              <option value={60}>60 mins</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Patients / Slot</label>
            <input
              type="number"
              min={1}
              max={10}
              value={schedule.maxPatientsPerSlot}
              onChange={(e) => emit({ maxPatientsPerSlot: Math.max(1, parseInt(e.target.value, 10) || 1) })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
          <div className="space-y-1 col-span-1 sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Break Start (Opt.)</label>
            <input
              type="time"
              value={schedule.breakStart}
              onChange={(e) => emit({ breakStart: e.target.value })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
          <div className="space-y-1 col-span-1 sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase text-slate-500">Break End (Opt.)</label>
            <input
              type="time"
              value={schedule.breakEnd}
              onChange={(e) => emit({ breakEnd: e.target.value })}
              className="w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
            />
          </div>
        </div>
      )}

      {/* Weekly Recurring Days */}
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
          <Clock className="h-3 w-3 text-susrutha-brand" /> Weekly Repeat Days (Every week)
        </label>
        <div className="flex flex-wrap gap-1.5">
          {ADMIN_SHORT_DAYS.map((day) => {
            const active = schedule.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-susrutha-brand text-white border-susrutha-brand'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-600'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      {/* Monthly Recurring Nth Weekday Rules (e.g. 1st Sunday) */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
          <Calendar className="h-3 w-3 text-susrutha-brand" /> Monthly Repeat Rules (e.g. 1st Sunday)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={monthlyNth}
            onChange={(e) => setMonthlyNth(Number(e.target.value))}
            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
          >
            <option value={1}>1st</option>
            <option value={2}>2nd</option>
            <option value={3}>3rd</option>
            <option value={4}>4th</option>
            <option value={5}>5th</option>
            <option value={-1}>Last</option>
          </select>
          <select
            value={monthlyDay}
            onChange={(e) => setMonthlyDay(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
          >
            {ADMIN_FULL_DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addMonthlyRule}
            className="inline-flex items-center gap-1 rounded border border-susrutha-brand/40 bg-susrutha-brand/10 px-2.5 py-1 text-xs font-semibold text-susrutha-brand hover:bg-susrutha-brand/20"
          >
            <Plus className="h-3 w-3" /> Add Monthly Rule
          </button>
        </div>

        {schedule.monthlyRules.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {schedule.monthlyRules.map((rule) => (
              <span
                key={`${rule.nth}-${rule.day}`}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300"
              >
                {formatMonthlyRule(rule)} of every month
                <button type="button" onClick={() => removeMonthlyRule(rule)} aria-label="Remove monthly rule">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Time Slots Toggle Preview */}
      <div className="pt-1 border-t border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-600 dark:text-slate-400">
            Active Consultation Slots: <strong>{schedule.timeSlots.length}</strong> slots
          </span>
          <button
            type="button"
            onClick={() => setShowSlotGrid((v) => !v)}
            className="text-susrutha-brand font-semibold hover:underline"
          >
            {showSlotGrid ? 'Hide Slots' : 'Customize Slots'}
          </button>
        </div>

        {showSlotGrid && (
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-1">
              {generatedAllSlots.map((slot) => {
                const enabled = schedule.timeSlots.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleIndividualSlot(slot)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                      enabled
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-300 dark:border-slate-700 line-through'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => emit({ timeSlots: generatedAllSlots })}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-susrutha-brand"
            >
              <RefreshCw className="h-3 w-3" /> Reset all slots from hours
            </button>
          </div>
        )}
      </div>

      {/* Doctor Specific Off Dates */}
      <div className="space-y-1">
        <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">
          Specific Unavailable / Leave Dates (Optional)
        </label>
        <div className="flex gap-2">
          <input
            type="date"
            value={leaveDateInput}
            onChange={(e) => setLeaveDateInput(e.target.value)}
            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              if (leaveDateInput && !schedule.blockedDates.includes(leaveDateInput)) {
                emit({ blockedDates: [...schedule.blockedDates, leaveDateInput].sort() });
                setLeaveDateInput('');
              }
            }}
            className="rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
          >
            + Block Date
          </button>
        </div>
        {schedule.blockedDates.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {schedule.blockedDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1 rounded-full bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:text-red-300"
              >
                {d}
                <button
                  type="button"
                  onClick={() => emit({ blockedDates: schedule.blockedDates.filter((x) => x !== d) })}
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
