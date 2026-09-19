'use client';

import React, { useState, useEffect } from 'react';
import { useBranch } from '@/context/BranchContext';
import { Building2, Sun, Moon, Menu, LogOut, X } from 'lucide-react';
import { useTheme } from 'next-themes';
import { apiClient } from '@/lib/api-client';

interface BranchOption {
  id: string;
  name: string;
  code?: string;
}

interface HeaderProps {
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { selectedBranchId, setSelectedBranchId } = useBranch();
  const { theme, setTheme } = useTheme();
  const [branches, setBranches] = useState<BranchOption[]>([]);
  const [userName, setUserName] = useState('Admin User');
  const [userEmail, setUserEmail] = useState('');
  const [userRoleDisplay, setUserRoleDisplay] = useState('Super Administrator');
  const [userInitials, setUserInitials] = useState('SA');
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  // Close modal on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsLogoutModalOpen(false);
      }
    }
    if (isLogoutModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLogoutModalOpen]);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('susrutha_token');
      localStorage.removeItem('susrutha_user');
      window.location.href = '/login';
    }
  };

  // Read logged-in user info from localStorage
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('susrutha_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        const name: string = parsed?.name || parsed?.username || parsed?.email || 'Admin User';
        const email: string = parsed?.email || '';
        // Support both 'roleId' (new) and 'role' (legacy) keys in stored session
        const roleObj = parsed?.roleId || parsed?.role;
        const roleName: string =
          (typeof roleObj === 'object' ? roleObj?.displayName || roleObj?.name : null) ||
          parsed?.roleName ||
          'Staff Member';

        setUserName(name);
        setUserEmail(email);
        // Make raw role codes human-readable
        setUserRoleDisplay(
          roleName === 'SUPER_ADMIN'
            ? 'Super Administrator'
            : roleName.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
        );

        // Generate avatar initials
        const parts = name.trim().split(' ').filter(Boolean);
        const initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : name.slice(0, 2).toUpperCase();
        setUserInitials(initials);
      }
    } catch {
      // keep defaults on parse failure
    }
  }, []);

  useEffect(() => {
    async function loadBranches() {
      try {
        const res = await apiClient.get('/branches', { params: { page: 1, limit: 100 } });
        const data: any[] = res.data?.data || res.data || [];
        setBranches(
          data.map((b: any) => ({
            id: b._id || b.id || b.code,
            name: b.name,
            code: b.code,
          }))
        );
      } catch {
        setBranches([]);
      }
    }
    loadBranches();
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-border bg-card px-4 sm:px-6">
      {/* Left: Mobile Menu Toggle & Branch Selector */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <button
          onClick={onToggleSidebar}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted md:hidden transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="h-5 w-5 text-slate-700 dark:text-slate-200" />
        </button>

        <div className="flex items-center space-x-2">
          <div className="hidden sm:flex items-center justify-center rounded-md bg-slate-100 p-2 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Active Branch</span>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="max-w-[140px] xs:max-w-[180px] sm:max-w-none rounded-md border border-border bg-background px-2 py-0.5 sm:px-3 sm:py-1 text-xs sm:text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-susrutha-brand truncate"
            >
              <option value="ALL">All Branches (Global)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.code || b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-4">
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-muted transition-colors"
          title="Toggle Theme"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-slate-600" />}
        </button>

        {/* Dynamic User Profile Button -> Opens Centered Logout Modal */}
        <div className="border-l border-border pl-2 sm:pl-4">
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="flex items-center space-x-2 sm:space-x-3 rounded-lg p-1 hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-susrutha-brand/40 group cursor-pointer"
            title="Click to Logout"
            aria-label="User profile and logout"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-susrutha-brand text-white font-semibold text-sm shadow-sm select-none group-hover:opacity-90 transition-opacity">
              {userInitials}
            </div>
            <div className="hidden lg:flex flex-col text-left max-w-[140px]">
              <span className="text-sm font-semibold leading-tight text-foreground truncate" title={userName}>
                {userName}
              </span>
              <span className="text-xs text-muted-foreground truncate" title={userRoleDisplay}>
                {userRoleDisplay}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Centered Logout Confirmation Modal */}
      {isLogoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150"
          onClick={() => setIsLogoutModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Logout Icon */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/50 text-red-600">
              <LogOut className="h-6 w-6 text-red-600" />
            </div>

            {/* Title & Subtitle */}
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Confirm Logout
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Are you sure you want to log out of Susrutha Admin CMS?
              </p>
            </div>

            {/* Account Card */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3 text-left">
              <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                {userName}
              </div>
              {userEmail && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {userEmail}
                </div>
              )}
              <div className="mt-1.5 inline-flex items-center rounded-full bg-susrutha-brand/10 border border-susrutha-brand/20 px-2 py-0.5 text-[9px] font-bold text-susrutha-brand uppercase tracking-wider">
                {userRoleDisplay}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 py-2.5 text-xs font-semibold text-white transition-colors shadow-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
