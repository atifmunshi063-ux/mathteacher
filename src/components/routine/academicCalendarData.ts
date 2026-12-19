/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface AcademicHoliday {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // Optional range end date
  type: 'public_holiday' | 'academic_break' | 'festival' | 'custom_off';
  description?: string;
  isCustom?: boolean;
}

// Built-in Academic and Board Observances (WB Board / CBSE academic calendar in West Bengal)
export const DEFAULT_ACADEMIC_HOLIDAYS: AcademicHoliday[] = [
  // 2026 Holidays
  { id: 'hol_2026_01_01', name: "New Year's Day", date: '2026-01-01', type: 'public_holiday' },
  { id: 'hol_2026_01_12', name: 'Swami Vivekananda Birthday', date: '2026-01-12', type: 'public_holiday' },
  { id: 'hol_2026_01_23', name: 'Netaji Birthday', date: '2026-01-23', type: 'public_holiday' },
  { id: 'hol_2026_01_26', name: 'Republic Day', date: '2026-01-26', type: 'public_holiday' },
  { id: 'hol_2026_01_23_sp', name: 'Saraswati Puja (Vasant Panchami)', date: '2026-01-23', type: 'festival' },
  { id: 'hol_2026_02_17', name: 'Maha Shivratri', date: '2026-02-17', type: 'festival' },
  { id: 'hol_2026_03_04', name: 'Dol Jatra (Holi)', date: '2026-03-04', type: 'festival' },
  { id: 'hol_2026_03_20', name: 'Eid-ul-Fitr', date: '2026-03-20', type: 'festival' },
  { id: 'hol_2026_04_03', name: 'Good Friday', date: '2026-04-03', type: 'public_holiday' },
  { id: 'hol_2026_04_15', name: 'Bengali New Year (Poila Boishakh)', date: '2026-04-15', type: 'public_holiday' },
  { id: 'hol_2026_05_01', name: 'May Day (Workers’ Day)', date: '2026-05-01', type: 'public_holiday' },
  { id: 'hol_2026_05_09', name: 'Rabindra Jayanti', date: '2026-05-09', type: 'public_holiday' },
  { id: 'hol_2026_05_27', name: 'Eid-ul-Adha (Bakrid)', date: '2026-05-27', type: 'festival' },
  { id: 'hol_2026_06_26', name: 'Muharram', date: '2026-06-26', type: 'festival' },
  { id: 'hol_2026_08_15', name: 'Independence Day', date: '2026-08-15', type: 'public_holiday' },
  { id: 'hol_2026_09_04', name: 'Janmashtami', date: '2026-09-04', type: 'festival' },
  { id: 'hol_2026_09_25', name: 'Milad-un-Nabi', date: '2026-09-25', type: 'festival' },
  { id: 'hol_2026_10_02', name: 'Mahatma Gandhi Birthday', date: '2026-10-02', type: 'public_holiday' },
  { id: 'hol_2026_10_10', name: 'Mahalaya', date: '2026-10-10', type: 'festival' },
  { id: 'hol_2026_10_18', name: 'Durga Puja (Maha Saptami)', date: '2026-10-18', type: 'festival' },
  { id: 'hol_2026_10_19', name: 'Durga Puja (Maha Ashtami)', date: '2026-10-19', type: 'festival' },
  { id: 'hol_2026_10_20', name: 'Durga Puja (Maha Navami)', date: '2026-10-20', type: 'festival' },
  { id: 'hol_2026_10_21', name: 'Bijoya Dashami', date: '2026-10-21', type: 'festival' },
  { id: 'hol_2026_10_25', name: 'Lakshmi Puja', date: '2026-10-25', type: 'festival' },
  { id: 'hol_2026_11_08', name: 'Kali Puja & Diwali', date: '2026-11-08', type: 'festival' },
  { id: 'hol_2026_11_10', name: 'Bhai Phonta (Bhatri Dwitiya)', date: '2026-11-10', type: 'festival' },
  { id: 'hol_2026_11_15', name: 'Chhath Puja', date: '2026-11-15', type: 'festival' },
  { id: 'hol_2026_11_24', name: 'Guru Nanak Jayanti', date: '2026-11-24', type: 'public_holiday' },
  { id: 'hol_2026_12_25', name: 'Christmas Day', date: '2026-12-25', type: 'public_holiday' },

  // 2025 Holidays
  { id: 'hol_2025_01_26', name: 'Republic Day', date: '2025-01-26', type: 'public_holiday' },
  { id: 'hol_2025_02_03', name: 'Saraswati Puja', date: '2025-02-03', type: 'festival' },
  { id: 'hol_2025_08_15', name: 'Independence Day', date: '2025-08-15', type: 'public_holiday' },
  { id: 'hol_2025_10_02', name: 'Mahatma Gandhi Birthday', date: '2025-10-02', type: 'public_holiday' },
  { id: 'hol_2025_10_01', name: 'Durga Puja', date: '2025-10-01', endDate: '2025-10-04', type: 'festival' },
  { id: 'hol_2025_10_20', name: 'Diwali', date: '2025-10-20', type: 'festival' },
  { id: 'hol_2025_12_25', name: 'Christmas Day', date: '2025-12-25', type: 'public_holiday' },
];

const CUSTOM_HOLIDAYS_KEY = 'mathteacher_custom_holidays';

export function getCustomHolidays(): AcademicHoliday[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CUSTOM_HOLIDAYS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getAllHolidays(): AcademicHoliday[] {
  const custom = getCustomHolidays();
  return [...DEFAULT_ACADEMIC_HOLIDAYS, ...custom];
}

export function getHolidaysForDate(dateStr: string): AcademicHoliday[] {
  const all = getAllHolidays();
  return all.filter((h) => {
    if (h.date === dateStr) return true;
    if (h.endDate && dateStr >= h.date && dateStr <= h.endDate) return true;
    return false;
  });
}

export function addCustomHoliday(holiday: Omit<AcademicHoliday, 'id' | 'isCustom'>): AcademicHoliday {
  const newHoliday: AcademicHoliday = {
    ...holiday,
    id: `custom_hol_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    isCustom: true,
  };
  const current = getCustomHolidays();
  const updated = [newHoliday, ...current];
  localStorage.setItem(CUSTOM_HOLIDAYS_KEY, JSON.stringify(updated));
  return newHoliday;
}

export function deleteCustomHoliday(id: string): void {
  const current = getCustomHolidays();
  const updated = current.filter((h) => h.id !== id);
  localStorage.setItem(CUSTOM_HOLIDAYS_KEY, JSON.stringify(updated));
}
