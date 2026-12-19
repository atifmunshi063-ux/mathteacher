/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Sliders,
  User,
  Palette,
  Binary,
  Calendar,
  Clock,
  UserCheck,
  Award,
  FileText,
  Bell,
  Database,
  Info,
  Search,
  Plus,
  Trash2,
  Download,
  Upload,
  AlertTriangle,
  Check,
  RotateCcw,
  BookOpen,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { TeacherSettings, GradeScheme, GradeItem } from '../../settings/types';
import { SettingsService, DEFAULT_SETTINGS } from '../../settings/service';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Toast, ToastMessage } from '../common/Toast';
import { MathWatermark } from '../common/MathWatermark';

// Statistics hooks from existing stores for Data display
import { useStudents } from '../../students/useStudents';
import { useTeaching } from '../../teaching/useTeaching';
import { useHomework } from '../../homework/useHomework';
import { useAttendance } from '../../attendance/useAttendance';

type SettingsTab =
  | 'general'
  | 'appearance'
  | 'academic'
  | 'attendance'
  | 'marks'
  | 'papers'
  | 'notifications'
  | 'data'
  | 'about';

interface TabItem {
  id: SettingsTab;
  label: string;
  description: string;
  icon: React.ElementType;
}

const TABS: TabItem[] = [
  {
    id: 'general',
    label: 'General Workspace',
    description: 'Customize workspace branding, landing views, & profiles',
    icon: User,
  },
  {
    id: 'appearance',
    label: 'Appearance & Visuals',
    description: 'UI themes, mathematical grids, and font density',
    icon: Palette,
  },
  {
    id: 'academic',
    label: 'Academic & Teaching',
    description: 'School session limits, working days, & period slots',
    icon: Calendar,
  },
  {
    id: 'attendance',
    label: 'Attendance Rules',
    description: 'Attendance thresholds, late limits, & week config',
    icon: UserCheck,
  },
  {
    id: 'marks',
    label: 'Marks & Grade Schemes',
    description: 'Default gradebooks, precisions, & range tables',
    icon: Award,
  },
  {
    id: 'papers',
    label: 'Question Papers',
    description: 'A4 printing scales, margins, page footers, & templates',
    icon: FileText,
  },
  {
    id: 'notifications',
    label: 'Alerts & Reminders',
    description: 'Suppress quiet hours, submission pings, & backups',
    icon: Bell,
  },
  {
    id: 'data',
    label: 'Data & Sync Backup',
    description: 'Export JSON, import backups, or wipe local stores',
    icon: Database,
  },
  {
    id: 'about',
    label: 'About Workspace',
    description: 'Core metadata, current steps, & technology stacks',
    icon: Info,
  },
];

// Keywords database for Settings Search bar
interface SearchableSetting {
  keyword: string;
  label: string;
  tab: SettingsTab;
}

const SEARCHABLE_SETTINGS: SearchableSetting[] = [
  { keyword: 'theme', label: 'Color Themes (Light/Dark/System)', tab: 'appearance' },
  { keyword: 'dark mode', label: 'Dark Mode & Slate styles', tab: 'appearance' },
  { keyword: 'accent', label: 'Accent Colors (Indigo, Emerald, Rose)', tab: 'appearance' },
  { keyword: 'grid', label: 'Mathematical Cartesian Grid Toggle', tab: 'appearance' },
  { keyword: 'watermark', label: 'Subtle Greek Symbols (∑, π, ∫)', tab: 'appearance' },
  { keyword: 'density', label: 'Compact / Comfortable padding views', tab: 'appearance' },
  { keyword: 'animations', label: 'Reduce Motion and Transitions', tab: 'appearance' },
  { keyword: 'attendance threshold', label: 'Low Attendance Warning alert %', tab: 'attendance' },
  { keyword: 'late', label: 'Late Arrival time margin threshold', tab: 'attendance' },
  { keyword: 'week', label: 'Calendar First day of Week (Sunday/Monday)', tab: 'attendance' },
  { keyword: 'grade', label: 'Letter Grade scheme and percentage ranges', tab: 'marks' },
  { keyword: 'marks', label: 'Decimal precision & grading result states', tab: 'marks' },
  { keyword: 'academic year', label: 'School Session period & Start/End days', tab: 'academic' },
  { keyword: 'working days', label: 'Configure weekly teaching working days', tab: 'academic' },
  { keyword: 'date format', label: 'Display formats: DD/MM/YYYY, MM/DD/YYYY', tab: 'general' },
  { keyword: 'number format', label: 'Indian formatting scale values', tab: 'general' },
  { keyword: 'notifications', label: 'Disable emails or popups for reviews', tab: 'notifications' },
  { keyword: 'quiet hours', label: 'Suppress non-critical homework reminders', tab: 'notifications' },
  { keyword: 'backup', label: 'Export JSON local backup & restore files', tab: 'data' },
  { keyword: 'clear data', label: 'Danger Zone: delete local workspace cache', tab: 'data' },
  { keyword: 'question paper', label: 'A4 print header & custom footer notes', tab: 'papers' },
  { keyword: 'homework', label: 'Default submission deadlines and status', tab: 'academic' },
  { keyword: 'about', label: 'SaaS framework versions & pure modules', tab: 'about' },
];

interface SettingsViewProps {
  onNavigateHome?: () => void;
}

import { useTheme, VISUAL_THEMES, VisualTheme } from '../../context/ThemeContext';

export const SettingsView: React.FC<SettingsViewProps> = ({ onNavigateHome }) => {
  const { visualTheme, setVisualTheme } = useTheme();
  // Pull current store lengths dynamically
  const { students } = useStudents();
  const { classes, batches, schedules } = useTeaching();
  const { assignments } = useHomework();

  // Settings State
  const [settings, setSettings] = useState<TeacherSettings>(() => SettingsService.getSettings());
  const [gradeSchemes, setGradeSchemes] = useState<GradeScheme[]>(() => SettingsService.getGradeSchemes());

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [searchQuery, setSearchQuery] = useState('');

  // Unsaved state indicator
  const [isModified, setIsModified] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Grade scheme inline editor states
  const [selectedSchemeId, setSelectedSchemeId] = useState(settings.gradeSchemeId);
  const [editingScheme, setEditingScheme] = useState<GradeScheme | null>(null);
  const [newSchemeName, setNewSchemeName] = useState('');
  const [newSchemeGrades, setNewSchemeGrades] = useState<GradeItem[]>([]);

  // Danger zone confirmation string
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Import JSON configuration upload string
  const [importJsonText, setImportJsonText] = useState('');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Trigger Toast Notification
  const showToast = (type: 'success' | 'error' | 'info', title: string, message?: string) => {
    setToast({
      id: `settings_toast_${Date.now()}`,
      type,
      title,
      message,
    });
  };

  // Sync state modifications
  const handleSettingChange = <K extends keyof TeacherSettings>(key: K, value: TeacherSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      setIsModified(true);
      return next;
    });

    // Simple reactive live-saves for visual-only configurations to look amazing immediately:
    if (key === 'theme' || key === 'accentColor' || key === 'showMathGrid' || key === 'showMathWatermarks') {
      SettingsService.updateSetting(key as any, value as any);
      const fullSettings = SettingsService.getSettings();
      window.dispatchEvent(new CustomEvent('mathteacher_settings_updated', { detail: fullSettings }));
    }
  };

  // Bulk save changes
  const handleSaveChanges = () => {
    const updated = SettingsService.updateSettings(settings);
    setSettings(updated);
    setIsModified(false);
    showToast('success', 'Workspace Saved Successfully', 'All preferences synchronized successfully.');
  };

  // Discard local changes
  const handleDiscardChanges = () => {
    setSettings(SettingsService.getSettings());
    setIsModified(false);
    showToast('info', 'Changes Discarded', 'Reverted modifications to last stored configurations.');
  };

  // Reset Preferences to factory default
  const handleResetPreferences = () => {
    if (confirm('Are you sure you want to reset all workspace settings? This will restore standard margins, notification limits, and colors, but your student roster will NOT be deleted.')) {
      const restored = SettingsService.resetSettings();
      setSettings(restored);
      setSelectedSchemeId(restored.gradeSchemeId);
      setIsModified(false);
      showToast('success', 'Preferences Reset Complete', 'All application visual and workspace defaults restored.');
    }
  };

  // Local settings search filter
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    return SEARCHABLE_SETTINGS.filter(
      (item) => item.keyword.includes(query) || item.label.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  // Selected active grade scheme details
  const activeGradeScheme = useMemo(() => {
    return gradeSchemes.find((s) => s.id === selectedSchemeId) || gradeSchemes[0];
  }, [gradeSchemes, selectedSchemeId]);

  // Edit Grade Scheme modal preparation
  const handleEditGradeScheme = (scheme: GradeScheme) => {
    setEditingScheme(scheme);
    setNewSchemeName(scheme.name);
    setNewSchemeGrades([...scheme.grades]);
  };

  const handleAddNewGradeRow = () => {
    setNewSchemeGrades((prev) => [
      ...prev,
      { grade: 'New', minPercentage: 0, maxPercentage: 100, description: '' },
    ]);
  };

  const handleRemoveGradeRow = (index: number) => {
    setNewSchemeGrades((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGradeFieldChange = (index: number, field: keyof GradeItem, value: any) => {
    setNewSchemeGrades((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: field === 'grade' || field === 'description' ? value : Number(value),
      };
      return updated;
    });
  };

  // Save/Create custom grade scheme
  const handleSaveGradeScheme = () => {
    try {
      if (!newSchemeName.trim()) {
        showToast('error', 'Validation Error', 'Grade scheme name cannot be empty.');
        return;
      }

      if (editingScheme) {
        const updated = SettingsService.updateGradeScheme(editingScheme.id, newSchemeName, newSchemeGrades);
        if (updated) {
          setGradeSchemes(SettingsService.getGradeSchemes());
          setEditingScheme(null);
          showToast('success', 'Grade Scheme Updated', `Modified configurations for ${newSchemeName}.`);
        }
      } else {
        const created = SettingsService.createGradeScheme(newSchemeName, newSchemeGrades);
        if (created) {
          setGradeSchemes(SettingsService.getGradeSchemes());
          setSelectedSchemeId(created.id);
          handleSettingChange('gradeSchemeId', created.id);
          setEditingScheme(null);
          showToast('success', 'New Scheme Built', `Successfully registered "${newSchemeName}".`);
        }
      }
    } catch (e: any) {
      showToast('error', 'Range Error', e.message || 'Overlapping or impossible grade boundaries.');
    }
  };

  const handleDeleteGradeScheme = (id: string) => {
    try {
      if (SettingsService.deleteGradeScheme(id)) {
        setGradeSchemes(SettingsService.getGradeSchemes());
        showToast('success', 'Scheme Deleted', 'The custom grading parameters have been pruned.');
      }
    } catch (e: any) {
      showToast('error', 'Permission Denied', e.message);
    }
  };

  // Local backups JSON operations
  const handleDownloadBackup = () => {
    const dataStr = SettingsService.exportSettings();
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `mathteacher_command_center_settings_${new Date().toISOString().split('T')[0]}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    showToast('success', 'Export Complete', 'Downloaded local settings preferences bundle successfully.');
  };

  const handleJsonImport = () => {
    if (!importJsonText.trim()) {
      showToast('error', 'Empty Input', 'Please paste the backup JSON data before executing.');
      return;
    }

    const res = SettingsService.importSettings(importJsonText);
    if (res.success) {
      setSettings(SettingsService.getSettings());
      setGradeSchemes(SettingsService.getGradeSchemes());
      setIsImportModalOpen(false);
      setImportJsonText('');
      showToast('success', 'Backup Restored', 'All variables successfully loaded into memory.');
    } else {
      showToast('error', 'Import Failed', res.error || 'Check JSON payload syntactic integrity.');
    }
  };

  // Hard Wipe local stores
  const handleExecuteWipeLocal = () => {
    if (deleteConfirmText === 'DELETE') {
      localStorage.clear();
      showToast('success', 'Workspace Erased', 'Cleared local storage sandbox. Reloading application...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } else {
      showToast('error', 'Verification Failed', 'You must type "DELETE" exactly to initialize factory reset.');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header with Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2.5">
            <span>Settings & Control Center</span>
            <Badge variant="indigo" size="sm" className="font-semibold text-xs font-mono">
              Live Configuration
            </Badge>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure your teaching workspace, academic preferences, calculations and application behavior.
          </p>
        </div>

        {/* Setting Search Container */}
        <div className="relative w-full md:w-72">
          <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 text-slate-900 dark:text-slate-100 placeholder-slate-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <XIcon className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Search Results Dropdown */}
          {searchQuery && (
            <div className="absolute right-0 left-0 top-11 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-50 p-2 text-xs divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
              {searchResults.length > 0 ? (
                searchResults.map((item) => (
                  <button
                    key={item.keyword}
                    onClick={() => {
                      setActiveTab(item.tab);
                      setSearchQuery('');
                    }}
                    className="w-full text-left py-2 px-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 flex justify-between items-center transition-colors text-slate-700 dark:text-slate-300"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{item.label}</div>
                      <div className="text-[10px] text-slate-400">Section: {item.tab}</div>
                    </div>
                    <Badge variant="indigo" size="sm" className="capitalize text-[9px] font-mono">
                      {item.tab}
                    </Badge>
                  </button>
                ))
              ) : (
                <div className="py-3 text-center text-slate-400 font-mono text-[11px]">
                  No settings matching "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. Top Overview Workspace Statistics Card (Section 37) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4.5 sm:p-5 shadow-2xs relative overflow-hidden group">
        <MathWatermark symbol="⚙" position="top-right" size="lg" opacity="opacity-[0.03] dark:opacity-[0.05]" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center divide-x-0 md:divide-x divide-slate-100 dark:divide-slate-800/80">
          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Workspace</span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 block truncate">
              {settings.workspaceName}
            </span>
          </div>
          <div className="px-2 border-l border-slate-100 dark:border-slate-800 md:border-l-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Academic Session</span>
            <span className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400 mt-1 block">
              {settings.academicYear}
            </span>
          </div>
          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Theme</span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 block capitalize">
              {settings.theme}
            </span>
          </div>
          <div className="px-2 border-l border-slate-100 dark:border-slate-800 md:border-l-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance Alert</span>
            <span className="text-xs font-mono font-bold text-amber-600 mt-1 block">
              {settings.lowAttendanceThreshold}%
            </span>
          </div>
          <div className="px-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pass Threshold</span>
            <span className="text-xs font-mono font-bold text-emerald-600 mt-1 block">
              {settings.defaultPassingPercentage}%
            </span>
          </div>
          <div className="px-2 border-l border-slate-100 dark:border-slate-800 md:border-l-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Auto Save</span>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1 block">
              {settings.autoSaveEnabled ? `Active (${settings.autoSaveInterval})` : 'Disabled'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Sidebar navigation tabs */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2.5 shadow-2xs space-y-1">
          <div className="px-3.5 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Categories
          </div>
          {TABS.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer group ${
                  isActive
                    ? 'bg-indigo-50/70 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 border-indigo-200/80 dark:border-indigo-800'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-800/80'
                  }`}
                >
                  <TabIcon
                    className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{tab.label}</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-snug truncate mt-0.5">
                    {tab.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Side: Active Settings Panel Content container */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 md:p-6 shadow-2xs space-y-6 relative overflow-hidden">
          <MathWatermark
            symbol={activeTab === 'appearance' ? 'f(x)' : activeTab === 'marks' ? '∑' : activeTab === 'academic' ? 'Δ' : 'π'}
            position="top-right"
            size="2xl"
            opacity="opacity-[0.02] dark:opacity-[0.03]"
          />

          {/* Active Panel Title */}
          <div className="pb-4.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 capitalize">
                {activeTab} Settings
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {TABS.find((t) => t.id === activeTab)?.description}
              </p>
            </div>
          </div>

          {/* Tab Renderers */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Workspace Branding Name
                  </label>
                  <input
                    type="text"
                    value={settings.workspaceName}
                    onChange={(e) => handleSettingChange('workspaceName', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Teacher Display Name
                  </label>
                  <input
                    type="text"
                    value={settings.displayName}
                    onChange={(e) => handleSettingChange('displayName', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Subject Field Title
                  </label>
                  <input
                    type="text"
                    value={settings.subject}
                    onChange={(e) => handleSettingChange('subject', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Preferred Start View
                  </label>
                  <select
                    value={settings.defaultLandingPage}
                    onChange={(e) => handleSettingChange('defaultLandingPage', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="dashboard">Dashboard Overview</option>
                    <option value="students">Student Management</option>
                    <option value="classes">Classes & Sections</option>
                    <option value="attendance">Daily Attendance</option>
                    <option value="homework">Homework List</option>
                    <option value="math-library">Math Library</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Language Localization
                  </label>
                  <select
                    value={settings.language}
                    onChange={(e) => handleSettingChange('language', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="English">English</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Date Output format
                  </label>
                  <select
                    value={settings.dateFormat}
                    onChange={(e) => handleSettingChange('dateFormat', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY (Standard)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Time Standard Scale
                  </label>
                  <select
                    value={settings.timeFormat}
                    onChange={(e) => handleSettingChange('timeFormat', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="12h">12-Hour format (AM/PM)</option>
                    <option value="24h">24-Hour Military format</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Number Format System
                  </label>
                  <select
                    value={settings.numberFormat}
                    onChange={(e) => handleSettingChange('numberFormat', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="1,000">1,000 (Western)</option>
                    <option value="1,00,000">1,00,000 (Indian System)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              {/* Curated Dual-Persona Visual Themes */}
              <div className="space-y-6">
                {/* 4 Tactile UI Paradigms */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <span className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                        <Sparkles className="w-3.5 h-3.5" />
                      </span>
                      <span>4 Core Tactile UI Paradigms</span>
                    </label>
                    <Badge variant="indigo" size="sm" className="font-mono text-[9px]">
                      Full UI Transformation
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-400 mb-3">
                    These 4 distinctive design architectures completely transform surfaces, shadows, buttons, and depth across your entire workspace.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {VISUAL_THEMES.filter((t) =>
                      ['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
                    ).map((t) => {
                      const isSelected = visualTheme === t.id;
                      const styleTags: Record<string, string> = {
                        glassmorphism: 'Frosted Glass • Backdrop Blur • Light Border',
                        claymorphism: 'Soft 3D Clay • Puffy Volume • Playful Bounce',
                        skeuomorphism: 'Beveled Chassis • Physical Depth • Real LCD',
                        neumorphism: 'Monochromatic • Dual Shadows • Extruded Soft',
                      };

                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setVisualTheme(t.id)}
                          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden group ${
                            isSelected
                              ? 'bg-indigo-50/80 dark:bg-indigo-950/60 border-indigo-500 shadow-md ring-2 ring-indigo-500/30'
                              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-xs'
                          }`}
                        >
                          <div className="flex items-start gap-3 w-full">
                            <div
                              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-tr ${t.gradient} text-white shadow-md text-xl`}
                            >
                              {t.emoji}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                                  {t.name}
                                </span>
                                {isSelected ? (
                                  <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100/80 dark:bg-indigo-900/60 px-2 py-0.5 rounded-full font-mono">
                                    <Check className="w-3 h-3" /> Selected
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity font-mono">
                                    Apply →
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5 leading-snug">
                                {t.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[10px]">
                            <span className="text-slate-500 dark:text-slate-400 font-mono">
                              {styleTags[t.id] || t.studentFocus}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live UI Playground / Sandbox */}
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <span className="text-sm">🧪</span> Live Interactive Sandbox ({VISUAL_THEMES.find((t) => t.id === visualTheme)?.name})
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Real-time interactive preview
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Live Card */}
                    <div className="mec-card p-4 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          Themed Surface
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {visualTheme}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Notice how the background, elevation, and card physics change dynamically.
                      </p>
                      <div className="pt-2 flex items-center gap-2">
                        <button
                          type="button"
                          className="mec-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-all cursor-pointer"
                        >
                          Push Button
                        </button>
                        <button
                          type="button"
                          className="mec-btn px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 transition-all cursor-pointer"
                        >
                          Ghost Action
                        </button>
                      </div>
                    </div>

                    {/* Live Input & Formula */}
                    <div className="mec-card p-4 rounded-2xl space-y-3">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                        Interactive Themed Input
                      </label>
                      <input
                        type="text"
                        placeholder="Type to test tactile input..."
                        defaultValue="Calculus Period 3"
                        className="mec-input w-full px-3 py-2 text-xs rounded-xl text-slate-800 dark:text-slate-200 focus:outline-hidden"
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span>Formula: f(x) = ∫ x² dx</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">● Active Theme</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Curated Color Themes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Curated Color Palettes
                  </label>
                  <p className="text-[11px] text-slate-400 mb-3">
                    Subtle, focused color atmospheres tailored for academic and study productivity.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {VISUAL_THEMES.filter(
                      (t) => !['glassmorphism', 'claymorphism', 'skeuomorphism', 'neumorphism'].includes(t.id)
                    ).map((t) => {
                      const isSelected = visualTheme === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setVisualTheme(t.id)}
                          className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                            isSelected
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-500 shadow-xs ring-1 ring-indigo-500'
                              : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-gradient-to-tr ${t.gradient} text-white shadow-2xs text-xs font-bold`}
                          >
                            {t.emoji}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block truncate">
                              {t.name}
                            </span>
                            <span className="text-[10px] text-slate-400 block truncate">
                              {t.description}
                            </span>
                          </div>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Theme Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                  Application Base Theme (ThemeContext Linked)
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => handleSettingChange('theme', t)}
                      className={`py-3 px-4 rounded-xl border text-xs font-semibold capitalize transition-all flex items-center justify-center gap-2 ${
                        settings.theme === t
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Accent Color Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                  System Accent Theme color
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {(['indigo', 'blue', 'violet', 'emerald', 'rose', 'amber'] as const).map((color) => {
                    const activeStyles: Record<string, string> = {
                      indigo: 'bg-indigo-600 text-white border-indigo-600',
                      blue: 'bg-blue-600 text-white border-blue-600',
                      violet: 'bg-violet-600 text-white border-violet-600',
                      emerald: 'bg-emerald-600 text-white border-emerald-600',
                      rose: 'bg-rose-600 text-white border-rose-600',
                      amber: 'bg-amber-600 text-white border-amber-600',
                    };

                    return (
                      <button
                        key={color}
                        onClick={() => handleSettingChange('accentColor', color)}
                        className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize transition-all ${
                          settings.accentColor === color
                            ? activeStyles[color]
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {color}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Density and Motion */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Layout density
                  </label>
                  <select
                    value={settings.density}
                    onChange={(e) => handleSettingChange('density', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="comfortable">Comfortable (Standard)</option>
                    <option value="compact">Compact (Highly Packed Grading tables)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Animation Preferences
                  </label>
                  <div className="flex items-center gap-4 py-2.5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={settings.animationsEnabled}
                        onChange={(e) => handleSettingChange('animationsEnabled', e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500/20"
                      />
                      Enable animations
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={settings.reduceMotion}
                        onChange={(e) => handleSettingChange('reduceMotion', e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500/20"
                      />
                      Reduce motion
                    </label>
                  </div>
                </div>
              </div>

              {/* Mathematical visuals Section */}
              <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-150 dark:border-slate-800 space-y-4">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                  <Binary className="w-3.5 h-3.5 text-indigo-600" />
                  Mathematical Aesthetic Identity Parameters
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={settings.showMathGrid}
                        onChange={(e) => handleSettingChange('showMathGrid', e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500/20"
                      />
                      Render background Cartesian grid lines
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={settings.showMathWatermarks}
                        onChange={(e) => handleSettingChange('showMathWatermarks', e.target.checked)}
                        className="rounded text-indigo-600 focus:ring-indigo-500/20"
                      />
                      Display background watermarks (∑, π, √, ∫)
                    </label>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Grid line density scale
                      </label>
                      <select
                        value={settings.mathGridDensity}
                        onChange={(e) => handleSettingChange('mathGridDensity', e.target.value as any)}
                        className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-hidden"
                      >
                        <option value="subtle">Subtle (Elegant opacity)</option>
                        <option value="medium">Medium</option>
                        <option value="off">Off (Blank background)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Formula library display scale
                      </label>
                      <select
                        value={settings.formulaDisplay}
                        onChange={(e) => handleSettingChange('formulaDisplay', e.target.value as any)}
                        className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-hidden"
                      >
                        <option value="standard">Standard layout size</option>
                        <option value="large">Large (High projection focus)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'academic' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Academic Year Session
                  </label>
                  <input
                    type="text"
                    value={settings.academicYear}
                    onChange={(e) => handleSettingChange('academicYear', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Session Start Date
                  </label>
                  <input
                    type="date"
                    value={settings.academicStartDate}
                    onChange={(e) => handleSettingChange('academicStartDate', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Session End Date
                  </label>
                  <input
                    type="date"
                    value={settings.academicEndDate}
                    onChange={(e) => handleSettingChange('academicEndDate', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Working Days Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                  Academic Weekly Working Days
                </label>
                <div className="flex flex-wrap gap-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                    const isChecked = settings.workingDays.includes(day);

                    return (
                      <button
                        key={day}
                        onClick={() => {
                          const updated = isChecked
                            ? settings.workingDays.filter((d) => d !== day)
                            : [...settings.workingDays, day];
                          handleSettingChange('workingDays', updated);
                        }}
                        className={`py-1.5 px-3 rounded-full text-xs font-semibold transition-all ${
                          isChecked
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                            : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default levels and Teaching configs */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Class Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    value={settings.defaultClassDuration}
                    onChange={(e) => handleSettingChange('defaultClassDuration', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Break Interval (Minutes)
                  </label>
                  <input
                    type="number"
                    value={settings.defaultBreakDuration}
                    onChange={(e) => handleSettingChange('defaultBreakDuration', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Homework Deadline
                  </label>
                  <select
                    value={settings.defaultHomeworkDeadline}
                    onChange={(e) => handleSettingChange('defaultHomeworkDeadline', e.target.value)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden"
                  >
                    <option value="Same day">Same day</option>
                    <option value="1 day">1 day</option>
                    <option value="2 days">2 days (Standard)</option>
                    <option value="3 days">3 days</option>
                    <option value="7 days">7 days</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Question Difficulty
                  </label>
                  <select
                    value={settings.defaultDifficulty}
                    onChange={(e) => handleSettingChange('defaultDifficulty', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                    <option value="Mixed">Mixed</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Question Marks
                  </label>
                  <input
                    type="number"
                    value={settings.defaultQuestionMarks}
                    onChange={(e) => handleSettingChange('defaultQuestionMarks', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Initial Attendance Marking Status
                  </label>
                  <select
                    value={settings.attendanceDefaultStatus}
                    onChange={(e) => handleSettingChange('attendanceDefaultStatus', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="Present">Present (Recommended - check deviations)</option>
                    <option value="Not Marked">Not Marked (Clear blanks)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Attendance Calendar First Day of Week
                  </label>
                  <select
                    value={settings.attendanceWeekStart}
                    onChange={(e) => handleSettingChange('attendanceWeekStart', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  >
                    <option value="Monday">Monday (Standard School Week)</option>
                    <option value="Sunday">Sunday</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    Low Attendance Warning Alert Threshold ({settings.lowAttendanceThreshold}%)
                  </label>
                  <p className="text-[10px] text-slate-400 mb-2">
                    Flags students with semester averages below this ratio.
                  </p>
                  <input
                    type="range"
                    min="50"
                    max="95"
                    step="5"
                    value={settings.lowAttendanceThreshold}
                    onChange={(e) => handleSettingChange('lowAttendanceThreshold', Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                    <span>50%</span>
                    <span>75% (Recommended)</span>
                    <span>95%</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">
                    Late Arrival Time Threshold Minutes
                  </label>
                  <p className="text-[10px] text-slate-400 mb-2">
                    Grace period minutes before arrival is registered as Late.
                  </p>
                  <input
                    type="number"
                    value={settings.lateThresholdMinutes}
                    onChange={(e) => handleSettingChange('lateThresholdMinutes', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-hidden font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'marks' && (
            <div className="space-y-6">
              {/* Decimal configs */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Worksheet Total Marks
                  </label>
                  <input
                    type="number"
                    value={settings.defaultTotalMarks}
                    onChange={(e) => handleSettingChange('defaultTotalMarks', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Passing threshold ratio %
                  </label>
                  <input
                    type="number"
                    value={settings.defaultPassingPercentage}
                    onChange={(e) => handleSettingChange('defaultPassingPercentage', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-slate-900 dark:text-slate-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Decimal Precision
                  </label>
                  <select
                    value={settings.marksDecimalPrecision}
                    onChange={(e) => handleSettingChange('marksDecimalPrecision', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden font-mono"
                  >
                    <option value="0">0 places (e.g. 42)</option>
                    <option value="1">1 place (e.g. 42.5)</option>
                    <option value="2">2 places (e.g. 42.50)</option>
                    <option value="3">3 places (e.g. 42.500)</option>
                  </select>
                </div>
              </div>

              {/* Active Grade Scheme Configurator */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5">
                <div className="flex items-center justify-between mb-3.5">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Letter Grade Scales & Ranges (Section 33)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Choose an active scheme. Customize limits ensuring non-overlapping integrity.
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingScheme(null);
                      setNewSchemeName('');
                      setNewSchemeGrades([
                        { grade: 'A', minPercentage: 80, maxPercentage: 100, description: 'Excellent' },
                        { grade: 'B', minPercentage: 60, maxPercentage: 79, description: 'Good' },
                        { grade: 'F', minPercentage: 0, maxPercentage: 59, description: 'Fail' },
                      ]);
                    }}
                    icon={<Plus className="w-3.5 h-3.5" />}
                  >
                    Create Custom Scheme
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Select Active Scheme
                    </label>
                    <select
                      value={selectedSchemeId}
                      onChange={(e) => {
                        setSelectedSchemeId(e.target.value);
                        handleSettingChange('gradeSchemeId', e.target.value);
                        showToast('success', 'Grade Scheme Changed', 'Active letter grading scheme applied.');
                      }}
                      className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden"
                    >
                      {gradeSchemes.map((scheme) => (
                        <option key={scheme.id} value={scheme.id}>
                          {scheme.name} {scheme.id === settings.gradeSchemeId ? '(Active)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Selected Scheme Table */}
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/85 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-800/40 flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {activeGradeScheme.name} Parameters
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditGradeScheme(activeGradeScheme)}
                      >
                        Edit ranges
                      </Button>
                      {activeGradeScheme.id !== 'scheme_default' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                          onClick={() => handleDeleteGradeScheme(activeGradeScheme.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>

                  <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/10 text-[10px] uppercase font-bold text-slate-400">
                        <th className="py-2.5 px-4">Letter Grade</th>
                        <th className="py-2.5 px-4 font-mono">Boundaries</th>
                        <th className="py-2.5 px-4">Performance Standard</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                      {activeGradeScheme.grades.map((g) => (
                        <tr key={g.grade} className="hover:bg-white/50 dark:hover:bg-slate-800/20">
                          <td className="py-2.5 px-4 font-bold text-indigo-700 dark:text-indigo-400">
                            {g.grade}
                          </td>
                          <td className="py-2.5 px-4">
                            {g.minPercentage}% – {g.maxPercentage}%
                          </td>
                          <td className="py-2.5 px-4 text-slate-400 font-sans text-[11px]">
                            {g.description || 'Standard completion tier'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal / Dialog Inline Overlay for Custom Scheme Builder */}
              {(editingScheme || newSchemeGrades.length > 0) && (
                <div className="p-4 rounded-xl bg-indigo-50/40 dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {editingScheme ? 'Edit Grading Scheme' : 'Compose Custom Grading Scheme'}
                    </h4>
                    <button
                      onClick={() => {
                        setEditingScheme(null);
                        setNewSchemeGrades([]);
                      }}
                      className="text-slate-400 hover:text-slate-600 text-xs"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Scheme Label
                      </label>
                      <input
                        type="text"
                        value={newSchemeName}
                        onChange={(e) => setNewSchemeName(e.target.value)}
                        placeholder="e.g. CBSE 10th Core Scale"
                        className="w-full text-xs p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      <div className="grid grid-cols-12 gap-2 text-[10px] font-bold text-slate-400 uppercase">
                        <div className="col-span-3">Grade</div>
                        <div className="col-span-3">Min %</div>
                        <div className="col-span-3">Max %</div>
                        <div className="col-span-3">Description</div>
                      </div>

                      {newSchemeGrades.map((g, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={g.grade}
                            onChange={(e) => handleGradeFieldChange(idx, 'grade', e.target.value)}
                            className="col-span-3 text-xs p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg font-bold"
                          />
                          <input
                            type="number"
                            value={g.minPercentage}
                            onChange={(e) => handleGradeFieldChange(idx, 'minPercentage', e.target.value)}
                            className="col-span-3 text-xs p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg font-mono"
                          />
                          <input
                            type="number"
                            value={g.maxPercentage}
                            onChange={(e) => handleGradeFieldChange(idx, 'maxPercentage', e.target.value)}
                            className="col-span-3 text-xs p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg font-mono"
                          />
                          <div className="col-span-3 flex items-center gap-1">
                            <input
                              type="text"
                              value={g.description || ''}
                              onChange={(e) => handleGradeFieldChange(idx, 'description', e.target.value)}
                              placeholder="Notes"
                              className="w-full text-xs p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveGradeRow(idx)}
                              className="text-rose-500 hover:text-rose-600 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleAddNewGradeRow}
                        icon={<Plus className="w-3.5 h-3.5" />}
                      >
                        Add Grade Tier
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleSaveGradeScheme}
                      >
                        Validate & Commit Scheme
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'papers' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Printing Size
                  </label>
                  <select
                    value={settings.defaultPaperFormat}
                    onChange={(e) => handleSettingChange('defaultPaperFormat', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden"
                  >
                    <option value="A4">A4 (Standard academic paper)</option>
                    <option value="A5">A5 Booklet</option>
                    <option value="Letter">US Letter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Default Orientation
                  </label>
                  <select
                    value={settings.defaultOrientation}
                    onChange={(e) => handleSettingChange('defaultOrientation', e.target.value as any)}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden"
                  >
                    <option value="Portrait">Portrait</option>
                    <option value="Landscape">Landscape</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    Question Font Size
                  </label>
                  <select
                    value={settings.defaultPaperFontSize}
                    onChange={(e) => handleSettingChange('defaultPaperFontSize', Number(e.target.value))}
                    className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden font-mono"
                  >
                    <option value="10">10pt</option>
                    <option value="11">11pt</option>
                    <option value="12">12pt (Recommended)</option>
                    <option value="13">13pt</option>
                    <option value="14">14pt</option>
                  </select>
                </div>
              </div>

              {/* Headers Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                    Include in Paper Headers
                  </label>
                  <div className="space-y-2">
                    {Object.keys(settings.defaultPaperHeader).map((headerKey) => {
                      const typedKey = headerKey as keyof TeacherSettings['defaultPaperHeader'];
                      return (
                        <label
                          key={headerKey}
                          className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 capitalize"
                        >
                          <input
                            type="checkbox"
                            checked={settings.defaultPaperHeader[typedKey]}
                            onChange={(e) => {
                              const updated = {
                                ...settings.defaultPaperHeader,
                                [typedKey]: e.target.checked,
                              };
                              handleSettingChange('defaultPaperHeader', updated);
                            }}
                            className="rounded text-indigo-600 focus:ring-indigo-500/20"
                          />
                          {headerKey.replace(/([A-Z])/g, ' $1')}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2">
                      Paper Footer Details
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={settings.defaultPaperFooter.pageNumber}
                          onChange={(e) => {
                            const updated = {
                              ...settings.defaultPaperFooter,
                              pageNumber: e.target.checked,
                            };
                            handleSettingChange('defaultPaperFooter', updated);
                          }}
                          className="rounded text-indigo-600"
                        />
                        Display Page Numbers
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={settings.defaultPaperFooter.teacherNote}
                          onChange={(e) => {
                            const updated = {
                              ...settings.defaultPaperFooter,
                              teacherNote: e.target.checked,
                            };
                            handleSettingChange('defaultPaperFooter', updated);
                          }}
                          className="rounded text-indigo-600"
                        />
                        Enable Teacher Memo Box
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                      Standard Default Footer Note
                    </label>
                    <input
                      type="text"
                      value={settings.defaultPaperFooter.customText}
                      onChange={(e) => {
                        const updated = {
                          ...settings.defaultPaperFooter,
                          customText: e.target.value,
                        };
                        handleSettingChange('defaultPaperFooter', updated);
                      }}
                      className="w-full text-xs p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-5">
              {/* Notifications Categorized */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-3.5 tracking-wider">
                    Homework Events
                  </h3>
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.homework.newSubmission}
                        onChange={(e) => {
                          const val = { ...settings.notifications };
                          val.homework.newSubmission = e.target.checked;
                          handleSettingChange('notifications', val);
                        }}
                        className="rounded text-indigo-600"
                      />
                      Flag new submission turn-ins
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.homework.overdueAssignment}
                        onChange={(e) => {
                          const val = { ...settings.notifications };
                          val.homework.overdueAssignment = e.target.checked;
                          handleSettingChange('notifications', val);
                        }}
                        className="rounded text-indigo-600"
                      />
                      Notify on student overdue deadlines
                    </label>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase mb-3.5 tracking-wider">
                    Exam & Class Reminders
                  </h3>
                  <div className="space-y-2.5">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.exams.upcomingExam}
                        onChange={(e) => {
                          const val = { ...settings.notifications };
                          val.exams.upcomingExam = e.target.checked;
                          handleSettingChange('notifications', val);
                        }}
                        className="rounded text-indigo-600"
                      />
                      Trigger calendar schedule conflict warnings
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.attendance.lowAttendance}
                        onChange={(e) => {
                          const val = { ...settings.notifications };
                          val.attendance.lowAttendance = e.target.checked;
                          handleSettingChange('notifications', val);
                        }}
                        className="rounded text-indigo-600"
                      />
                      Warn on low student class attendance
                    </label>
                  </div>
                </div>
              </div>

              {/* Quiet hours suppressor config */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                      Quiet Hours Non-Critical Suppression
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Temporarily silences gradebook grading deadlines during late intervals.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.quietHoursEnabled}
                      onChange={(e) => handleSettingChange('quietHoursEnabled', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:border-slate-600 peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {settings.quietHoursEnabled && (
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-150 dark:border-slate-800">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Silent Start Interval
                      </label>
                      <input
                        type="time"
                        value={settings.quietHoursStart}
                        onChange={(e) => handleSettingChange('quietHoursStart', e.target.value)}
                        className="text-xs p-2 w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Silent End Interval
                      </label>
                      <input
                        type="time"
                        value={settings.quietHoursEnd}
                        onChange={(e) => handleSettingChange('quietHoursEnd', e.target.value)}
                        className="text-xs p-2 w-full rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              {/* Database metrics summaries (Section 16) */}
              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase mb-3 tracking-wider">
                  Local Sandboxed Databases
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 block">STUDENTS</span>
                    <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {students.length} records
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 block">CLASSES</span>
                    <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {classes.length} levels
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 block">BATCHES</span>
                    <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {batches.length} groups
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 block">HOMEWORKS</span>
                    <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-200">
                      {assignments.length} items
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-2.5 leading-normal">
                  Data is currently stored securely using the application's configured local storage/data layer sandbox inside this browser session.
                </p>
              </div>

              {/* Import Export Actions */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                  Local Backup Syncing
                </h3>

                <div className="flex flex-wrap gap-2.5">
                  <Button
                    variant="outline"
                    onClick={handleDownloadBackup}
                    icon={<Download className="w-3.5 h-3.5" />}
                  >
                    Export Workspace Settings JSON
                  </Button>

                  <Button
                    variant="outline"
                    onClick={() => setIsImportModalOpen(true)}
                    icon={<Upload className="w-3.5 h-3.5" />}
                  >
                    Import Settings Configuration
                  </Button>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="border-t border-red-200 dark:border-red-950/80 pt-5 mt-4">
                <div className="p-4 rounded-xl bg-rose-50/40 dark:bg-rose-950/10 border border-rose-200 dark:border-rose-900/60 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-rose-700 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      Danger Control Zone
                    </h3>
                    <p className="text-[11px] text-rose-600 dark:text-rose-400/80 mt-1">
                      Destructive variables reset here. These actions are immediate and cannot be rolled back.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <Button
                      variant="outline"
                      className="text-slate-700 hover:text-slate-800 border-slate-200 hover:bg-slate-50"
                      onClick={handleResetPreferences}
                      icon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Reset Settings Preferences
                    </Button>

                    <Button
                      variant="primary"
                      className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
                      onClick={() => {
                        setDeleteConfirmText('');
                        setIsDeleteModalOpen(true);
                      }}
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Delete All Local Data
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-mono font-bold text-xl shadow-xs">
                  ∑
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Mathematics Excellence Centre
                  </h3>
                  <p className="text-[10px] font-mono text-indigo-600">
                    SaaS Engine Version 1.0.0 (Local Workspace Ready)
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p>
                  Mathematics Excellence Centre is a high-performance, responsive academic management dashboard designed for professional mathematics educators. The system centralizes student records, schedules, classroom attendance, homework problem sets, and grading scales in a mathematically rigorous visual framework.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-1">Architecture & Tech Stack</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-500 font-mono">
                      <li>React 18 & Vite Server Engine</li>
                      <li>Tailwind CSS Utility Classes</li>
                      <li>Lucide Vector Icons Pack</li>
                      <li>High-contrast light & deep slate theme variables</li>
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800">
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-1">Configured Active Modules</h4>
                    <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-500 font-mono">
                      <li>Student Profile directory & roll indexers</li>
                      <li>Classes, batches, & weekly routines</li>
                      <li>Worksheet builder & Homework grader</li>
                      <li>Quick scientific formula library</li>
                    </ul>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/40 dark:bg-slate-800 border border-indigo-150 dark:border-indigo-900/60 rounded-xl mt-2 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-slate-500">
                    This platform is engineered for immediate local response with client-side indexing. Future integrations will support direct synchronization to Firebase Firestore and Google Workspace APIs without disrupting local cache state.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Save Changes Bar for Unsaved Changes (Section 31) */}
          {isModified && (
            <div className="sticky bottom-0 left-0 right-0 z-10 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 p-4 rounded-xl flex items-center justify-between gap-3 shadow-lg">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  You have unsaved changes in settings configurations
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handleDiscardChanges}>
                  Discard
                </Button>
                <Button variant="primary" size="sm" onClick={handleSaveChanges}>
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Import Backups Modal Overlay */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-950 dark:text-slate-100">
              Import Configuration Settings Backups
            </h3>
            <p className="text-xs text-slate-400 leading-normal">
              Paste the exported JSON preferences payload text below to synchronize your parameters. This may overwrite existing visual theme and grade scheme preferences.
            </p>
            <textarea
              rows={8}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder='Paste JSON here... { "app": "MathTeacher Command Center Preferences", ... }'
              className="w-full text-[11px] p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden font-mono text-slate-800 dark:text-slate-100 placeholder-slate-400"
            />
            <div className="flex justify-end gap-2 text-xs">
              <Button variant="outline" size="sm" onClick={() => setIsImportModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleJsonImport}>
                Proceed Import
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Destructive Delete All Data Modal Overlay */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-2xl w-full max-w-md shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3 text-rose-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-slate-100">
                  Confirm Dangerous Wipe Local Workspace
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-normal">
                  This action is permanent and completely irreversible. It will erase your entire local student directory, attendance records, active schedule routines, and homework assignments.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase">
                Type "DELETE" to confirm
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full text-xs p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-hidden text-center font-bold text-rose-600"
              />
            </div>

            <div className="flex justify-end gap-2 text-xs pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setDeleteConfirmText('');
                }}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
                size="sm"
                onClick={handleExecuteWipeLocal}
              >
                Permanently Wipe Workspace
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Mount */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

// Internal mini close icon helper
const XIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    strokeWidth={2}
    stroke="currentColor"
    className={className}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
