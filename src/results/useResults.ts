/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useState, useEffect, useCallback } from 'react';
import { ExamResultLedger, ResultStats } from './types';
import {
  getAllResultLedgers,
  getLedgerById,
  getLedgerByExamId,
  saveResultLedger,
  togglePublishLedger,
  getStudentReportCard,
  getResultStats,
  subscribeToResultStore,
} from './resultService';

export function useResults() {
  const [ledgers, setLedgers] = useState<ExamResultLedger[]>(() => getAllResultLedgers());
  const [stats, setStats] = useState<ResultStats>(() => getResultStats());

  const refresh = useCallback(() => {
    setLedgers(getAllResultLedgers());
    setStats(getResultStats());
  }, []);

  useEffect(() => {
    const unsub = subscribeToResultStore(refresh);
    return unsub;
  }, [refresh]);

  return {
    ledgers,
    stats,
    refresh,
    getLedgerById,
    getLedgerByExamId,
    saveScores: saveResultLedger,
    togglePublish: togglePublishLedger,
    getStudentReportCard,
  };
}
