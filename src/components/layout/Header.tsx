'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useBranch } from '@/context/BranchContext';
import { Building2, Sun, Moon, Menu, ChevronDown, LogOut } from 'lucide-react';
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
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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

        {/* Dynamic User Profile & Dropdown */}
        <div className="relative border-l border-border pl-2 sm:pl-4" ref={dropdownRef}>
          <button
            onClick={() => setIsProfileOpen((prev) => !prev)}
            className="flex items-center space-x-2 sm:space-x-3 rounded-lg p-1 hover:bg-muted transition-colors focus:outline-none focus:ring-2 focus:ring-susrutha-brand/40 group"
            aria-label="User profile menu"
            aria-expanded={isProfileOpen}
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
            <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 hidden sm:block ${isProfileOpen ? 'rotate-180 text-susrutha-brand' : ''}`} />
          </button>

          {/* Profile Dropdown Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-card p-2 shadow-xl z-50">
              {/* User Header Info in Dropdown */}
              <div className="px-3 py-2.5 border-b border-border">
                <p className="text-sm font-bold text-foreground truncate">{userName}</p>
                {userEmail && <p className="text-xs text-muted-foreground truncate mt-0.5">{userEmail}</p>}
                <div className="mt-1.5 inline-flex items-center rounded-full bg-susrutha-brand/10 border border-susrutha-brand/20 px-2 py-0.5 text-[10px] font-bold text-susrutha-brand uppercase tracking-wider">
                  {userRoleDisplay}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-1.5">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center space-x-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 dark:text-red-400 transition-colors text-left"
                >
                  <LogOut className="h-4 w-4 shrink-0 text-red-500" />
                  <span>Sign Out / Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
