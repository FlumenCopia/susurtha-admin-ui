'use client';

import React, { useState, useEffect } from 'react';
import { useBranch } from '@/context/BranchContext';
import { apiClient } from '@/lib/api-client';
import { exportToCSV } from '@/lib/export';
import { Calendar, Plus, Clock, CheckCircle2, AlertCircle, AlertTriangle, Search, Edit, Eye, Trash2, X, Loader2, Download, UserCheck, FileText, Phone, Mail, MapPin, Activity } from 'lucide-react';
import {
  AvailabilityCheckResult,
  DoctorAvailabilityCheckerPanel,
} from '@/components/appointments/DoctorAvailabilityCheckerPanel';

interface BranchOption {
  _id: string;
  name: string;
  code: string;
  opdTimings?: string;
}

interface DoctorOption {
  _id: string;
  name: string;
  designation?: string;
  qualifications?: string;
  assignedBranchIds?: ({ _id: string; code: string } | string)[];
}

interface AppointmentItem {
  _id?: string;
  id?: string;
  appointmentNumber?: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  patientAge?: number;
  patientGender?: string;
  doctorId?: string;
  doctorName: string;
  branchId?: string;
  branchCode: string;
  branchName?: string;
  date: string;
  timeSlot: string;
  consultationType: string;
  symptomsNote?: string;
  adminNotes?: string;
  status: 'CONFIRMED' | 'PENDING' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  conflictCheck?: {
    dateKey: string;
    scheduleValid: boolean;
    scheduleNote: string;
    confirmedPeers: number;
    pendingPeers: number;
    totalPeers: number;
    maxPerSlot: number;
    hasSlotClash: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export default function AppointmentsPage() {
  const { selectedBranchId, isBranchMatching } = useBranch();
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showChecker, setShowChecker] = useState(true);

  // Edit / Form Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentApt, setCurrentApt] = useState<Partial<AppointmentItem> | null>(null);
  const [modalAvailCheck, setModalAvailCheck] = useState<AvailabilityCheckResult | null>(null);
  const [modalAvailLoading, setModalAvailLoading] = useState(false);

  // View Details Modal State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewApt, setViewApt] = useState<AppointmentItem | null>(null);
  const [viewAvailCheck, setViewAvailCheck] = useState<AvailabilityCheckResult | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    Promise.all([
      apiClient.get('/admin/branches?all=true').catch(() => null),
      apiClient.get('/admin/doctors?all=true').catch(() => null),
    ]).then(([bRes, dRes]) => {
      if (bRes?.data?.success && Array.isArray(bRes.data.data)) {
        setBranches(bRes.data.data);
      }
      if (dRes?.data?.success && Array.isArray(dRes.data.data)) {
        setDoctors(dRes.data.data);
      }
    });
  }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.get('/appointments', {
        params: {
          page,
          limit: 10,
          q: searchTerm,
          branchId: selectedBranchId !== 'ALL' ? selectedBranchId : undefined,
        },
      });
      if (response.data?.success && Array.isArray(response.data.data)) {
        const mapped = response.data.data.map((item: any) => ({
          ...item,
          id: item._id,
          appointmentNumber: item.appointmentNumber || `SUS-${item._id?.slice(-6)}`,
          patientName: item.patientName || item.patient?.name || 'Patient',
          patientPhone: item.patientPhone || item.patient?.phone || '',
          patientEmail: item.patientEmail || item.patient?.email || '',
          patientAge: item.patientAge,
          patientGender: item.patientGender,
          doctorId: typeof item.doctorId === 'object' ? item.doctorId?._id : item.doctorId,
          doctorName: item.doctorId?.name || item.doctorName || 'Assigned Consultant',
          branchId: typeof item.branchId === 'object' ? item.branchId?._id : item.branchId,
          branchCode: item.branchId?.code || item.branchCode || 'KTK',
          branchName:
            item.branchId?.name ||
            branches.find((b) => b.code === item.branchCode)?.name ||
            (item.branchCode === 'KDR' || item.branchCode === 'KWR' ? 'Kowdiar City OP' : 'Kattakada Inpatient'),
          date: item.date || item.preferredDateKey || item.preferredDate?.split('T')[0] || new Date().toISOString().split('T')[0],
          timeSlot: item.preferredTimeSlot || item.timeSlot || '10:00 AM',
          consultationType: item.consultationType || 'OPD_INPERSON',
          symptomsNote: item.symptomsNote || '',
          adminNotes: item.adminNotes || '',
          status: item.status || 'PENDING',
          conflictCheck: item.conflictCheck,
          createdAt: item.createdAt,
        }));
        setAppointments(mapped);
        if (response.data.meta) {
          setTotalPages(response.data.meta.totalPages || 1);
          setTotalCount(response.data.meta.total || mapped.length);
        }
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, searchTerm, selectedBranchId]);

  const filteredApts = appointments.filter((apt) => {
    if (selectedBranchId === 'ALL') return true;
    const ids: string[] = [];
    if (apt.branchCode) ids.push(apt.branchCode);
    if ((apt as any).branchId) {
      if (typeof (apt as any).branchId === 'string') ids.push((apt as any).branchId);
      else if (typeof (apt as any).branchId === 'object') {
        if ((apt as any).branchId._id) ids.push((apt as any).branchId._id);
        if ((apt as any).branchId.code) ids.push((apt as any).branchId.code);
        if ((apt as any).branchId.name) ids.push((apt as any).branchId.name);
      }
    }
    if (ids.length === 0) return true;
    return isBranchMatching(ids);
  });

  const handleExportCSV = () => {
    exportToCSV(
      'Susrutha_Appointments',
      [
        { header: 'ID', accessor: (a) => a.id || a._id || '' },
        { header: 'Appt #', accessor: (a) => a.appointmentNumber || '' },
        { header: 'Patient Name', accessor: (a) => a.patientName },
        { header: 'Patient Phone', accessor: (a) => a.patientPhone },
        { header: 'Doctor', accessor: (a) => a.doctorName },
        { header: 'Branch', accessor: (a) => a.branchCode },
        { header: 'Date', accessor: (a) => a.date },
        { header: 'Time Slot', accessor: (a) => a.timeSlot },
        { header: 'Consultation Type', accessor: (a) => a.consultationType },
        { header: 'Status', accessor: (a) => a.status },
      ],
      appointments
    );
  };

  // Live Availability Cross-Check inside Edit/Manage Modal
  useEffect(() => {
    if (!isModalOpen || !currentApt) {
      setModalAvailCheck(null);
      return;
    }
    const bRef = currentApt.branchId || currentApt.branchCode;
    const dRef = currentApt.doctorId || currentApt.doctorName;
    const dateRef = currentApt.date;
    if (!bRef || !dRef || !dateRef) return;

    let active = true;
    setModalAvailLoading(true);
    apiClient
      .get('/appointments/availability-check', {
        params: {
          branchId: currentApt.branchId,
          branchCode: currentApt.branchCode,
          doctorId: currentApt.doctorId,
          doctorName: currentApt.doctorName,
          date: dateRef,
          excludeId: currentApt._id || currentApt.id,
        },
      })
      .then((res) => {
        if (active && res.data?.success) setModalAvailCheck(res.data.data);
      })
      .catch(() => {
        if (active) setModalAvailCheck(null);
      })
      .finally(() => {
        if (active) setModalAvailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isModalOpen, currentApt?.branchId, currentApt?.branchCode, currentApt?.doctorId, currentApt?.doctorName, currentApt?.date, currentApt?._id, currentApt?.id]);

  // Live Availability Cross-Check inside View Dossier Modal
  useEffect(() => {
    if (!isViewModalOpen || !viewApt) {
      setViewAvailCheck(null);
      return;
    }
    let active = true;
    apiClient
      .get('/appointments/availability-check', {
        params: {
          branchId: viewApt.branchId,
          branchCode: viewApt.branchCode,
          doctorId: viewApt.doctorId,
          doctorName: viewApt.doctorName,
          date: viewApt.date,
          excludeId: viewApt._id || viewApt.id,
        },
      })
      .then((res) => {
        if (active && res.data?.success) setViewAvailCheck(res.data.data);
      })
      .catch(() => {
        if (active) setViewAvailCheck(null);
      });
    return () => {
      active = false;
    };
  }, [isViewModalOpen, viewApt]);

  const handleQuickConfirmFromView = async (apt: AppointmentItem) => {
    const id = apt._id || apt.id;
    if (!id) return;
    try {
      await apiClient.put(`/appointments/${id}`, { status: 'CONFIRMED' });
      await fetchAppointments();
      setIsViewModalOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to confirm appointment.');
    }
  };

  const handleOpenAddModal = (prefill?: {
    branchId?: string;
    branchCode?: string;
    doctorId?: string;
    doctorName?: string;
    date?: string;
    timeSlot?: string;
  }) => {
    const defaultBranch =
      branches.find((b) => b._id === prefill?.branchId || b.code === prefill?.branchCode) ||
      branches.find((b) => selectedBranchId !== 'ALL' && (b._id === selectedBranchId || b.code === selectedBranchId)) ||
      branches[0];
    const defaultDoctor =
      doctors.find((d) => d._id === prefill?.doctorId) || doctors[0];

    setCurrentApt({
      patientName: '',
      patientPhone: '+91 ',
      doctorId: defaultDoctor?._id || '',
      doctorName: prefill?.doctorName || defaultDoctor?.name || '',
      branchId: defaultBranch?._id || '',
      branchCode: prefill?.branchCode || defaultBranch?.code || 'KTK',
      date: prefill?.date || new Date().toISOString().split('T')[0],
      timeSlot: prefill?.timeSlot || '10:00 AM',
      consultationType: 'OPD_INPERSON',
      status: 'CONFIRMED',
      symptomsNote: '',
      adminNotes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (apt: AppointmentItem) => {
    setCurrentApt({ ...apt });
    setIsModalOpen(true);
  };

  const handleOpenViewModal = (apt: AppointmentItem) => {
    setViewApt(apt);
    setIsViewModalOpen(true);
  };

  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentApt?.patientName) return;

    try {
      const aptId = currentApt._id || currentApt.id;
      const payload = {
        patientName: currentApt.patientName,
        patientPhone: currentApt.patientPhone || '',
        patientEmail: currentApt.patientEmail || '',
        doctorId: currentApt.doctorId || undefined,
        doctorName: currentApt.doctorName || 'Consultant',
        branchId: currentApt.branchId || undefined,
        branchCode: currentApt.branchCode || 'KTK',
        date: currentApt.date || new Date().toISOString().split('T')[0],
        preferredDate: currentApt.date || new Date().toISOString().split('T')[0],
        preferredDateKey: currentApt.date || new Date().toISOString().split('T')[0],
        timeSlot: currentApt.timeSlot || '10:00 AM',
        preferredTimeSlot: currentApt.timeSlot || '10:00 AM',
        consultationType: currentApt.consultationType || 'OPD_INPERSON',
        status: currentApt.status || 'CONFIRMED',
        symptomsNote: currentApt.symptomsNote || '',
        adminNotes: currentApt.adminNotes || '',
      };

      if (aptId) {
        await apiClient.put(`/appointments/${aptId}`, payload);
      } else {
        await apiClient.post('/appointments', payload);
      }
      await fetchAppointments();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Error saving appointment:', err);
      alert(err.response?.data?.message || 'Failed to save appointment.');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id || !confirm('Are you sure you want to delete this appointment booking?')) return;
    try {
      await apiClient.delete(`/appointments/${id}`);
      fetchAppointments();
    } catch (err: any) {
      console.error('Error deleting appointment:', err);
      alert(err.response?.data?.message || 'Failed to delete appointment');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Appointments & Consultation Bookings</h1>
          <p className="text-sm text-muted-foreground">
            {selectedBranchId === 'ALL'
              ? 'Showing all patient appointments.'
              : `Filtered view for branch code: ${selectedBranchId}`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowChecker((v) => !v)}
            className="flex items-center space-x-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Calendar className="h-4 w-4 text-susrutha-brand" />
            <span>{showChecker ? 'Hide Availability' : 'Check Availability'}</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-slate-50 transition-colors shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => handleOpenAddModal()}
            className="flex items-center space-x-2 rounded-lg bg-susrutha-brand px-4 py-2 text-sm font-semibold text-white hover:bg-susrutha-brandHover transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>New Appointment</span>
          </button>
        </div>
      </div>

      {showChecker && branches.length > 0 && doctors.length > 0 && (
        <DoctorAvailabilityCheckerPanel
          branches={branches}
          doctors={doctors}
          onQuickBookSlot={(prefill) => handleOpenAddModal(prefill)}
        />
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by patient name or doctor..."
          className="w-full rounded-lg border border-border bg-background pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12 text-muted-foreground space-x-2">
          <Loader2 className="h-6 w-6 animate-spin text-susrutha-brand" />
          <span>Loading live appointment bookings...</span>
        </div>
      ) : filteredApts.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-12 text-center text-muted-foreground">
          No appointment found in database for selected branch filter ({selectedBranchId}). Click &quot;New Appointment&quot; to book one.
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-slate-50 dark:bg-slate-900 text-xs font-semibold uppercase text-muted-foreground">
                <tr>
                  <th className="px-6 py-3.5">Patient Details</th>
                  <th className="px-6 py-3.5">Doctor Assigned</th>
                  <th className="px-6 py-3.5">Branch</th>
                  <th className="px-6 py-3.5">Date & Time</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredApts.map((apt) => (
                  <tr key={apt.id || apt._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-foreground">{apt.patientName}</div>
                      <div className="text-xs text-muted-foreground">{apt.patientPhone}</div>
                    </td>
                    <td className="px-6 py-4 text-xs font-medium text-foreground">
                      <div>{apt.doctorName}</div>
                      <div className="text-[10px] text-susrutha-brand font-semibold">{apt.consultationType}</div>
                    </td>
                    <td className="px-6 py-4 text-xs text-muted-foreground">
                      {apt.branchName || (apt.branchCode === 'KDR' || apt.branchCode === 'KWR' ? 'Kowdiar City OP' : 'Kattakada Inpatient')}
                    </td>
                    <td className="px-6 py-4 text-xs">
                      <div className="font-medium text-foreground">{apt.date}</div>
                      <div className="text-muted-foreground">{apt.timeSlot}</div>
                      {apt.conflictCheck && (apt.status === 'PENDING' || apt.status === 'CONFIRMED') && (
                        <div className="mt-1">
                          {!apt.conflictCheck.scheduleValid ? (
                            <span
                              title={apt.conflictCheck.scheduleNote}
                              className="inline-flex items-center gap-1 rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-700"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" /> Schedule Mismatch
                            </span>
                          ) : apt.conflictCheck.confirmedPeers > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                              <AlertTriangle className="h-2.5 w-2.5" /> {apt.conflictCheck.confirmedPeers} Confirmed Clash
                            </span>
                          ) : apt.conflictCheck.pendingPeers > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              <Clock className="h-2.5 w-2.5" /> {apt.conflictCheck.pendingPeers} Other Pending
                            </span>
                          ) : (
                            <span
                              title={apt.conflictCheck.scheduleNote}
                              className="inline-flex items-center gap-1 rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700"
                            >
                              <CheckCircle2 className="h-2.5 w-2.5" /> Slot Clear
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {apt.status === 'CONFIRMED' ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Confirmed
                        </span>
                      ) : apt.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> Completed
                        </span>
                      ) : apt.status === 'CANCELLED' || apt.status === 'NO_SHOW' ? (
                        <span className="inline-flex items-center rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                          <AlertCircle className="h-3 w-3 mr-1" /> {apt.status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-3 w-3 mr-1" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenViewModal(apt)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-susrutha-brand hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(apt)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-susrutha-brand hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Update Appointment"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(apt._id || apt.id)}
                          className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          title="Delete Appointment"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Pagination Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-3 border-t border-border bg-slate-50/50 dark:bg-slate-900/50 text-xs text-muted-foreground">
            <div>
              Showing {totalCount > 0 ? (page - 1) * 10 + 1 : 0} to{' '}
              {Math.min(page * 10, totalCount)} of {totalCount} appointments
            </div>
            <div className="flex items-center space-x-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-border bg-background px-3 py-1 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
              >
                Prev
              </button>
              <span className="px-2 font-semibold">
                Page {page} of {Math.max(1, totalPages)}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded border border-border bg-background px-3 py-1 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal - Fixed Contrast & Solid Background */}
      {isModalOpen && currentApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {currentApt.id ? 'Manage Appointment & Cross-Check' : 'Book New Appointment'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="space-y-4 text-sm">
              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Patient Full Name
                </label>
                <input
                  type="text"
                  required
                  value={currentApt.patientName || ''}
                  onChange={(e) => setCurrentApt({ ...currentApt, patientName: e.target.value })}
                  placeholder="e.g. Anand M."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Patient Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={currentApt.patientPhone || ''}
                    onChange={(e) => setCurrentApt({ ...currentApt, patientPhone: e.target.value })}
                    placeholder="+91 98470 12345"
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Hospital Branch
                  </label>
                  <select
                    value={currentApt.branchCode || 'KTK'}
                    onChange={(e) => {
                      const code = e.target.value;
                      const bObj = branches.find((b) => b.code === code);
                      setCurrentApt({
                        ...currentApt,
                        branchCode: code,
                        branchId: bObj?._id || currentApt.branchId,
                        branchName: bObj?.name || currentApt.branchName,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                  >
                    {branches.length > 0 ? (
                      branches.map((b) => (
                        <option key={b._id} value={b.code}>
                          {b.name} ({b.code})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="KTK">Kattakada Inpatient (KTK)</option>
                        <option value="KDR">Kowdiar City OP (KDR)</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Doctor Assigned
                </label>
                <select
                  required
                  value={currentApt.doctorId || ''}
                  onChange={(e) => {
                    const docId = e.target.value;
                    const docObj = doctors.find((d) => d._id === docId);
                    setCurrentApt({
                      ...currentApt,
                      doctorId: docId,
                      doctorName: docObj?.name || currentApt.doctorName || '',
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                >
                  <option value="">Select Physician...</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} {d.qualifications ? `(${d.qualifications})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={currentApt.date || new Date().toISOString().split('T')[0]}
                    onChange={(e) => setCurrentApt({ ...currentApt, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Time Slot
                  </label>
                  {modalAvailCheck && modalAvailCheck.slots.length > 0 ? (
                    <select
                      value={currentApt.timeSlot || ''}
                      onChange={(e) => setCurrentApt({ ...currentApt, timeSlot: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                    >
                      {!modalAvailCheck.slots.some((s) => s.time === currentApt.timeSlot) && currentApt.timeSlot && (
                        <option value={currentApt.timeSlot}>{currentApt.timeSlot} (Requested)</option>
                      )}
                      {modalAvailCheck.slots.map((s) => (
                        <option key={s.time} value={s.time}>
                          {s.time} — {s.confirmedCount > 0 ? `Booked (${s.bookings?.[0]?.patientName || s.confirmedCount})` : s.pendingCount > 0 ? `${s.pendingCount} Pending` : 'Free'}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={currentApt.timeSlot || ''}
                      onChange={(e) => setCurrentApt({ ...currentApt, timeSlot: e.target.value })}
                      placeholder="10:00 AM"
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                    />
                  )}
                </div>
              </div>

              {/* Instant Schedule & Clash Check Banner inside Modal */}
              {modalAvailLoading ? (
                <div className="text-xs text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-susrutha-brand" /> Verifying doctor schedule &amp; slots...
                </div>
              ) : modalAvailCheck ? (
                <div
                  className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                    !modalAvailCheck.isAvailable
                      ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  }`}
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    {modalAvailCheck.isAvailable ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                    )}
                    <span>{modalAvailCheck.reason}</span>
                  </div>
                  {!modalAvailCheck.isAvailable && modalAvailCheck.nextAvailableDates.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {modalAvailCheck.nextAvailableDates.slice(0, 3).map((nd) => (
                        <button
                          key={nd.date}
                          type="button"
                          onClick={() => setCurrentApt({ ...currentApt, date: nd.date })}
                          className="rounded-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-[10px] font-semibold hover:bg-slate-100"
                        >
                          Use {nd.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {modalAvailCheck.dayAppointments.length > 0 && (
                    <div className="text-[11px] pt-1 border-t border-black/10 dark:border-white/10">
                      <strong>Other bookings this day ({modalAvailCheck.dayBookingsCount}):</strong>{' '}
                      {modalAvailCheck.dayAppointments
                        .map((b) => `${b.preferredTimeSlot} (${b.patientName} - ${b.status})`)
                        .join(', ')}
                    </div>
                  )}
                </div>
              ) : null}

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Status
                </label>
                <select
                  value={currentApt.status || 'CONFIRMED'}
                  onChange={(e) => setCurrentApt({ ...currentApt, status: e.target.value as any })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                >
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="PENDING">Pending</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                  <option value="NO_SHOW">No Show</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Admin Internal Notes
                </label>
                <textarea
                  rows={2}
                  value={currentApt.adminNotes || ''}
                  onChange={(e) => setCurrentApt({ ...currentApt, adminNotes: e.target.value })}
                  placeholder="Notes for clinical staff or reception..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-susrutha-brand"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-susrutha-brand px-4 py-2 text-xs font-semibold text-white hover:bg-susrutha-brandHover shadow-sm"
                >
                  Save Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Appointment Details Modal */}
      {isViewModalOpen && viewApt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-500 font-bold block">
                  APPOINTMENT DOSSIER
                </span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                  {viewApt.appointmentNumber || `SUS-${viewApt.id?.slice(-6)}`}
                </h2>
              </div>
              <button
                onClick={() => setIsViewModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-amber-500" /> Patient Details
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{viewApt.patientName}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {viewApt.patientPhone}
                </div>
                {viewApt.patientEmail && (
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {viewApt.patientEmail}
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-amber-500" /> Doctor & Type
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{viewApt.doctorName}</div>
                <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold">{viewApt.consultationType}</div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-500" /> Hospital Branch
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {viewApt.branchName || (viewApt.branchCode === 'KDR' || viewApt.branchCode === 'KWR' ? 'Kowdiar City OP' : 'Kattakada Inpatient')}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" /> Date &amp; Time Slot
                </span>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{viewApt.date}</div>
                <div className="text-xs text-slate-500">{viewApt.timeSlot}</div>
              </div>
            </div>

            {viewAvailCheck && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  viewAvailCheck.isAvailable
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  {viewAvailCheck.isAvailable ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                  )}
                  <span>Schedule Cross-Check: {viewAvailCheck.reason}</span>
                </div>
                {viewAvailCheck.dayBookingsCount > 0 ? (
                  <div>
                    Existing bookings on {viewAvailCheck.date}:{' '}
                    <strong>
                      {viewAvailCheck.dayAppointments
                        .map((b) => `${b.preferredTimeSlot} (${b.patientName} - ${b.status})`)
                        .join(', ')}
                    </strong>
                  </div>
                ) : (
                  <div>No conflicting appointments on {viewAvailCheck.date} for this doctor.</div>
                )}
              </div>
            )}

            {viewApt.symptomsNote && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-amber-500" /> Patient Symptoms / Notes
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {viewApt.symptomsNote}
                </p>
              </div>
            )}

            {viewApt.adminNotes && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                  Admin Internal Notes
                </span>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                  {viewApt.adminNotes}
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Status:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 uppercase">{viewApt.status}</span>
              </div>
              <div className="flex items-center gap-2">
                {viewApt.status === 'PENDING' && (
                  <button
                    onClick={() => handleQuickConfirmFromView(viewApt)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg transition-colors"
                  >
                    Confirm Now
                  </button>
                )}
                <button
                  onClick={() => {
                    setIsViewModalOpen(false);
                    handleOpenEditModal(viewApt);
                  }}
                  className="px-4 py-2 bg-susrutha-brand hover:bg-susrutha-brandHover text-white font-semibold rounded-lg transition-colors"
                >
                  Edit / Update Status
                </button>
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 font-semibold rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
