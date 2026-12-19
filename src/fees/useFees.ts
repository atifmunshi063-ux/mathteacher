/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StudentFeeProfile,
  FeesDashboardStats,
  FeePaymentRecord,
  FeeFilterState,
} from './types';
import {
  getStudentFeeProfiles,
  getFeesDashboardStats,
  getAllPayments,
  recordFeePayment,
  setCustomStudentFee,
  removeCustomStudentFee,
  subscribeToFeeStore,
  syncFeesWithBackend,
} from './feeService';

const DEFAULT_MONTH = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

export function useFees(currentMonth = DEFAULT_MONTH) {
  const [profiles, setProfiles] = useState<StudentFeeProfile[]>(() =>
    getStudentFeeProfiles(currentMonth)
  );
  const [stats, setStats] = useState<FeesDashboardStats>(() =>
    getFeesDashboardStats(currentMonth)
  );
  const [payments, setPayments] = useState<FeePaymentRecord[]>(() => getAllPayments());

  const [filterState, setFilterState] = useState<FeeFilterState>({
    search: '',
    batchId: 'all',
    status: 'all',
    month: currentMonth,
  });

  const refresh = useCallback(() => {
    setProfiles(getStudentFeeProfiles(filterState.month));
    setStats(getFeesDashboardStats(filterState.month));
    setPayments(getAllPayments());
  }, [filterState.month]);

  useEffect(() => {
    syncFeesWithBackend().then(() => refresh());
    const unsub = subscribeToFeeStore(refresh);
    return unsub;
  }, [refresh]);

  const filteredProfiles = useMemo(() => {
    const q = filterState.search.toLowerCase().trim();
    return profiles.filter((p) => {
      if (filterState.batchId !== 'all' && p.batchId !== filterState.batchId) return false;
      if (filterState.status !== 'all' && p.currentMonthStatus !== filterState.status) return false;
      if (q) {
        const matchName = p.studentName.toLowerCase().includes(q);
        const matchRoll = p.rollNumber.includes(q);
        const matchBatch = p.batchName.toLowerCase().includes(q);
        return matchName || matchRoll || matchBatch;
      }
      return true;
    });
  }, [profiles, filterState]);

  return {
    profiles,
    filteredProfiles,
    stats,
    payments,
    filterState,
    setFilterState,
    refresh,
    recordPayment: recordFeePayment,
    setCustomFee: setCustomStudentFee,
    removeCustomFee: removeCustomStudentFee,
  };
}
