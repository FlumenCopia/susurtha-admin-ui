'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, AlertTriangle, Clock, Loader2, Users } from 'lucide-react';
import { apiClient } from '@/lib/api-client';

export interface AvailabilitySlotItem {
  time: string;
  period: string;
  bookedCount: number;
  confirmedCount: number;
  pendingCount: number;
  maxPerSlot: number;
  isBooked: boolean;
  status: 'AVAILABLE' | 'PENDING_HOLD' | 'BOOKED';
  bookings?: {
    _id: string;
    appointmentNumber: string;
    patientName: string;
    patientPhone: string;
    status: string;
    consultationType: string;
  }[];
}

export interface AvailabilityCheckResult {
  found: boolean;
  date: string;
  dayName?: string;
  isAvailable: boolean;
  reason: string;
  scheduleSummary?: string;
  timings?: string;
  branch?: { _id: string; name: string; code: string; opdTimings?: string } | null;
  doctor?: { _id: string; name: string; slug: string; status: string } | null;
  slots: AvailabilitySlotItem[];
  nextAvailableDates: { date: string; dayName: string; timings: string; label: string }[];
  dayBookingsCount: number;
  dayAppointments: {
    _id: string;
    appointmentNumber: string;
    patientName: string;
    patientPhone: string;
    preferredTimeSlot: string;
    status: string;
    consultationType: string;
  }[];
  branchDayTotal: number;
}

interface BranchRef {
  _id: string;
  name: string;
  code: string;
}

interface DoctorRef {
  _id: string;
  name: string;
  assignedBranchIds?: ({ _id: string; code: string } | string)[];
}

interface CheckerProps {
  branches: BranchRef[];
  doctors: DoctorRef[];
  onQuickBookSlot?: (params: { branchId: string; branchCode: string; doctorId: string; doctorName: string; date: string; timeSlot: string }) => void;
}

export function DoctorAvailabilityCheckerPanel({ branches, doctors, onQuickBookSlot }: CheckerProps) {
  const [branchId, setBranchId] = useState<string>('');
  const [doctorId, setDoctorId] = useState<string>('');
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<AvailabilityCheckResult | null>(null);

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      setBranchId(branches[0]._id);
    }
  }, [branches, branchId]);

  const doctorsForBranch = React.useMemo(() => {
    if (!branchId) return doctors;
    const matched = doctors.filter((d) =>
      (d.assignedBranchIds || []).some((b) => (typeof b === 'object' ? b._id : b) === branchId)
    );
    return matched.length > 0 ? matched : doctors;
  }, [doctors, branchId]);

  useEffect(() => {
    if (doctorsForBranch.length > 0 && !doctorsForBranch.some((d) => d._id === doctorId)) {
      setDoctorId(doctorsForBranch[0]._id);
    }
  }, [doctorsForBranch, doctorId]);

  useEffect(() => {
    if (!branchId || !doctorId || !date) return;
    let active = true;
    setIsLoading(true);
    apiClient
      .get('/appointments/availability-check', {
        params: { branchId, doctorId, date },
      })
      .then((res) => {
        if (active && res.data?.success) {
          setResult(res.data.data);
        }
      })
      .catch(() => {
        if (active) setResult(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branchId, doctorId, date]);

  const selectedBranchObj = branches.find((b) => b._id === branchId);
  const selectedDoctorObj = doctorsForBranch.find((d) => d._id === doctorId);

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Calendar className="h-4 w-4 text-susrutha-brand" /> Live Doctor Date &amp; Slot Availability Checker
          </h2>
          <p className="text-xs text-muted-foreground">
            Cross-check weekly/monthly OPD schedule rules (e.g. 1st Sunday) and already-booked patients before confirming enquiries.
          </p>
        </div>
        {result && (
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 font-semibold text-foreground">
              <Users className="h-3.5 w-3.5 text-susrutha-brand" /> {result.dayBookingsCount} doc / {result.branchDayTotal} branch total
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Hospital Branch</label>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
          >
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Physician</label>
          <select
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
          >
            {doctorsForBranch.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Check Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-3">
          <Loader2 className="h-4 w-4 animate-spin text-susrutha-brand" />
          <span>Checking live schedule &amp; booked slots...</span>
        </div>
      ) : result ? (
        <div className="space-y-3">
          <div
            className={`rounded-lg border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
              result.isAvailable
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {result.isAvailable ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span>{result.reason}</span>
            </div>
            {result.scheduleSummary && (
              <span className="font-mono text-[11px] opacity-80">
                Schedule: {result.scheduleSummary} {result.timings ? `(${result.timings})` : ''}
              </span>
            )}
          </div>

          {!result.isAvailable && result.nextAvailableDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-muted-foreground font-medium">Next open dates:</span>
              {result.nextAvailableDates.map((nd) => (
                <button
                  key={nd.date}
                  type="button"
                  onClick={() => setDate(nd.date)}
                  className="rounded-full border border-susrutha-brand/40 bg-susrutha-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-susrutha-brand hover:bg-susrutha-brand/20"
                >
                  {nd.label}
                </button>
              ))}
            </div>
          )}

          {result.slots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
              {result.slots.map((slot) => {
                const isConfirmed = slot.confirmedCount > 0 || slot.isBooked;
                const isPending = !isConfirmed && slot.pendingCount > 0;
                const bookingInfo = slot.bookings && slot.bookings[0];

                return (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={slot.isBooked && !onQuickBookSlot}
                    onClick={() => {
                      if (!slot.isBooked && onQuickBookSlot && selectedBranchObj && selectedDoctorObj) {
                        onQuickBookSlot({
                          branchId: selectedBranchObj._id,
                          branchCode: selectedBranchObj.code,
                          doctorId: selectedDoctorObj._id,
                          doctorName: selectedDoctorObj.name,
                          date: result.date,
                          timeSlot: slot.time,
                        });
                      }
                    }}
                    title={
                      bookingInfo
                        ? `${bookingInfo.patientName} (${bookingInfo.patientPhone}) — ${bookingInfo.status}`
                        : `Click to create booking at ${slot.time}`
                    }
                    className={`rounded-lg border p-2 text-left transition-colors ${
                      isConfirmed
                        ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 cursor-default'
                        : isPending
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                        : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{slot.time}</span>
                      <Clock className="h-3 w-3 opacity-60" />
                    </div>
                    <div className="text-[10px] mt-0.5 truncate font-medium">
                      {bookingInfo
                        ? `${bookingInfo.status === 'CONFIRMED' ? 'Booked' : 'Pending'}: ${bookingInfo.patientName}`
                        : 'Available'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
