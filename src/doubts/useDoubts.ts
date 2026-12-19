/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { StudentDoubt as Doubt } from './types';
import {
  getAllDoubts,
  getDoubtsForStudent,
  addDoubt,
  answerDoubt,
  subscribeToDoubtsStore,
} from './service';

export function useDoubts(studentId?: string) {
  const [doubts, setDoubts] = useState<Doubt[]>(() => {
    return studentId ? getDoubtsForStudent(studentId) : getAllDoubts();
  });

  useEffect(() => {
    const refreshState = () => {
      setDoubts(studentId ? getDoubtsForStudent(studentId) : getAllDoubts());
    };

    return subscribeToDoubtsStore(() => {
      refreshState();
    });
  }, [studentId]);

  return {
    doubts,
    allDoubts: getAllDoubts(),
    pendingDoubts: doubts.filter((d) => d.status === 'pending'),
    resolvedDoubts: doubts.filter((d) => d.status === 'resolved'),
    addDoubt,
    answerDoubt,
  };
}
