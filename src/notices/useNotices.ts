import { useState, useEffect } from 'react';
import { noticeService, Notice, sendNotice as sendNoticeDirect } from './noticeService';

export function useNotices(studentId?: string, batchId?: string) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: () => void;

    if (!studentId) {
      // Teacher mode: Listen to all notices
      unsubscribe = noticeService.subscribeToAllNotices((data) => {
        setNotices(data);
        setLoading(false);
      });
    } else {
      // Student mode: live listen to student notices
      unsubscribe = noticeService.subscribeToStudentNotices(studentId, batchId, (data) => {
        setNotices(data);
        setLoading(false);
      });
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [studentId, batchId]);

  const addNotice = async (notice: Omit<Notice, 'id' | 'createdAt'>) => {
    return await noticeService.createNotice(notice);
  };

  const sendNotice = async (notice: any) => {
    return await sendNoticeDirect(notice);
  };

  const deleteNotice = async (id: string) => {
    return await noticeService.deleteNotice(id);
  };

  const markNoticeAsRead = async (noticeId: string, sId: string) => {
    return await noticeService.markNoticeAsRead(noticeId, sId);
  };

  return {
    notices,
    allNotices: notices,
    myNotices: notices,
    loading,
    addNotice,
    sendNotice,
    deleteNotice,
    markNoticeAsRead,
  };
}

export type { Notice };
