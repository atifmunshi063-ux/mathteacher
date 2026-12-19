import { getActiveTeacherId, isOwnedByActiveTeacher } from '../utils/teacherScope';
import { createLocalStore } from '../lib/createStore';
import { generateSafeId } from '../utils/idGenerator';
import { api, hasStoredToken } from '../lib/api';

export interface Notice {
  id: string;
  title: string;
  content: string;
  message?: string;
  createdAt: any;
  createdBy: string;
  sentBy?: string;
  audienceType: 'global' | 'batch' | 'student';
  audienceIds: string[]; // empty for global, batch ids for batch, student ids for student
  isUrgent?: boolean;
  readBy?: string[]; // Array of student IDs who have read this notice
  category?: string;
  targetBatches?: string[];
  targetStudents?: string[];
  teacherId?: string;
}

const NOTICES_STORAGE_KEY = 'mathteacher_notices_v4';

export const INITIAL_NOTICES: Notice[] = [
  {
    id: 'notice_math_olympiad_2026',
    title: 'Regional Mathematics Olympiad (RMO) Intensive Workshop',
    content: 'Special problem-solving session focusing on Number Theory, Modular Arithmetic, and Advanced Combinatorics scheduled for this Sunday at 10:00 AM. Attendance is recommended for all batches.',
    message: 'Special problem-solving session focusing on Number Theory, Modular Arithmetic, and Advanced Combinatorics scheduled for this Sunday at 10:00 AM.',
    audienceType: 'global',
    audienceIds: [],
    isUrgent: true,
    createdBy: 'Mathematics Faculty',
    sentBy: 'Mathematics Faculty',
    createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 1).toISOString(),
    readBy: [],
    category: 'Workshop',
  },
  {
    id: 'notice_batch_test_syllabus',
    title: 'Upcoming Assessment: Definite Integrals & Differential Equations',
    content: 'Comprehensive offline evaluation next week. Chapters included: Definite Integrals, Area under curves, and First-Order Differential Equations. Submit pending worksheets before Friday.',
    message: 'Comprehensive offline evaluation next week covering Definite Integrals and Differential Equations.',
    audienceType: 'global',
    audienceIds: [],
    isUrgent: false,
    createdBy: 'Mathematics Faculty',
    sentBy: 'Mathematics Faculty',
    createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 3).toISOString(),
    readBy: [],
    category: 'Exam',
  },
  {
    id: 'notice_doubt_clearing_camp',
    title: 'Weekly 1-on-1 Doubt Clearing Desk Active',
    content: 'Doubt clearing hours are now open every Saturday from 3:00 PM to 5:30 PM. Students can bring previous exam papers, homework questions, or textbook queries.',
    message: 'Weekly doubt clearing hours every Saturday from 3:00 PM to 5:30 PM.',
    audienceType: 'global',
    audienceIds: [],
    isUrgent: false,
    createdBy: 'Mathematics Faculty',
    sentBy: 'Mathematics Faculty',
    createdAt: new Date(Date.now() - 3600 * 1000 * 24 * 6).toISOString(),
    readBy: [],
    category: 'Academic',
  },
];

export const noticesStore = createLocalStore<Notice>(NOTICES_STORAGE_KEY, INITIAL_NOTICES);

function getLocalReads(noticeId: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`mathteacher_notice_reads_${noticeId}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function mergeNoticeData(id: string, data: any): Notice {
  const localReads = getLocalReads(id);
  const firestoreReads = Array.isArray(data.readBy) ? data.readBy : [];
  const mergedReads = Array.from(new Set([...firestoreReads, ...localReads]));

  return {
    id,
    title: data.title || 'Untitled Notice',
    content: data.content || data.message || '',
    message: data.message || data.content || '',
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || data.created_at || new Date().toISOString(),
    createdBy: data.createdBy || data.sentBy || 'Mathematics Faculty',
    sentBy: data.sentBy || data.createdBy || 'Mathematics Faculty',
    audienceType: data.audienceType || 'global',
    audienceIds: data.audienceIds || data.targetBatches || data.targetStudents || [],
    isUrgent: !!data.isUrgent,
    readBy: mergedReads,
    category: data.category || 'General',
    teacherId: data.teacherId || data.teacher_id,
  };
}

export async function syncNoticesWithBackend(): Promise<Notice[]> {
  if (!hasStoredToken()) return noticesStore.get();
  try {
    const live = await api.get<any[]>('/notices');
    if (Array.isArray(live)) {
      const mapped = live.map((d: any) => mergeNoticeData(d.id, d));
      noticesStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync notices from backend API:', err);
  }
  return noticesStore.get();
}

if (typeof window !== 'undefined') {
  syncNoticesWithBackend();
}

export const noticeService = {
  // Teacher: Get all notices
  getAllNotices: async (): Promise<Notice[]> => {
    return await syncNoticesWithBackend();
  },

  // Student: Get notices meant for this student (global + batch-specific + student-specific)
  getStudentNotices: async (studentId: string, batchId?: string): Promise<Notice[]> => {
    const allNotices = noticesStore.get();
    return allNotices.filter((notice) => {
      if (notice.audienceType === 'global') return true;
      if (notice.audienceType === 'student' && (notice.audienceIds?.includes(studentId) || notice.targetStudents?.includes(studentId))) return true;
      if (notice.audienceType === 'batch' && batchId && (notice.audienceIds?.includes(batchId) || notice.targetBatches?.includes(batchId))) return true;
      return false;
    });
  },

  // Create a new notice
  createNotice: async (
    notice: Omit<Notice, 'id' | 'createdAt'>
  ): Promise<{ success: boolean; id?: string; error?: string }> => {
    const activeTeacherId = getActiveTeacherId();
    const newId = generateSafeId('notice_');
    const newNotice: Notice = {
      ...notice,
      id: newId,
      message: notice.message || notice.content,
      createdAt: new Date().toISOString(),
      createdBy: notice.createdBy || 'Mathematics Faculty',
      sentBy: notice.sentBy || notice.createdBy || 'Mathematics Faculty',
      readBy: [],
      teacherId: activeTeacherId || undefined,
    };

    // 1. Immediately write to localStore for instant reactivity
    noticesStore.update((prev) => [newNotice, ...prev]);

    // 2. Also save via backend API
    try {
      await api.post('/notices', {
        ...newNotice,
        teacherId: activeTeacherId || null,
        teacher_id: activeTeacherId || null,
      });
      return { success: true, id: newId };
    } catch (error: any) {
      console.warn('Notice created locally; backend sync deferred:', error);
      return { success: true, id: newId };
    }
  },

  // Mark notice as read by a student
  markNoticeAsRead: async (
    noticeId: string,
    studentId: string
  ): Promise<{ success: boolean }> => {
    if (!noticeId || !studentId) return { success: false };

    // Update localStorage
    try {
      const localReads = getLocalReads(noticeId);
      if (!localReads.includes(studentId)) {
        localReads.push(studentId);
        localStorage.setItem(`mathteacher_notice_reads_${noticeId}`, JSON.stringify(localReads));
      }
    } catch {}

    // Update localStore
    noticesStore.update((prev) =>
      prev.map((n) => {
        if (n.id === noticeId) {
          const setReads = new Set(n.readBy || []);
          setReads.add(studentId);
          return { ...n, readBy: Array.from(setReads) };
        }
        return n;
      })
    );

    // Update via backend API
    try {
      await api.post(`/notices/${noticeId}/read`, { studentId });
    } catch {}

    return { success: true };
  },

  // Delete a notice
  deleteNotice: async (id: string): Promise<{ success: boolean; error?: string }> => {
    // 1. Remove from local store immediately
    noticesStore.update((prev) => prev.filter((n) => n.id !== id));

    // 2. Remove via backend API
    try {
      await api.delete(`/notices/${id}`);
      return { success: true };
    } catch (error: any) {
      console.warn('Deleted locally; backend delete deferred:', error);
      return { success: true };
    }
  },

  // Real-time listener for teacher
  subscribeToAllNotices: (callback: (notices: Notice[]) => void) => {
    // Immediately invoke with current store data
    const activeTeacherId = getActiveTeacherId();
    const current = noticesStore.get();
    const filtered = activeTeacherId
      ? current.filter((n: any) => isOwnedByActiveTeacher(n.teacherId))
      : current;
    callback(filtered);

    // Subscribe to local store changes
    const unsubStore = noticesStore.subscribe(() => {
      const latest = noticesStore.get();
      const filteredLatest = activeTeacherId
        ? latest.filter((n: any) => isOwnedByActiveTeacher(n.teacherId))
        : latest;
      callback(filteredLatest);
    });

    return () => {
      unsubStore();
    };
  },

  // Real-time listener for student (global + batch-specific + student-specific)
  subscribeToStudentNotices: (
    studentId: string,
    batchId: string | undefined,
    callback: (notices: Notice[]) => void
  ) => {
    const filterForStudent = (allNotices: Notice[]) => {
      return allNotices.filter((notice) => {
        if (notice.audienceType === 'global') return true;
        if (
          notice.audienceType === 'student' &&
          (notice.audienceIds?.includes(studentId) || notice.targetStudents?.includes(studentId))
        )
          return true;
        if (
          notice.audienceType === 'batch' &&
          batchId &&
          (notice.audienceIds?.includes(batchId) || notice.targetBatches?.includes(batchId))
        )
          return true;
        return false;
      });
    };

    // Immediately invoke with current store data
    callback(filterForStudent(noticesStore.get()));

    // Subscribe to local store changes
    const unsubStore = noticesStore.subscribe(() => {
      callback(filterForStudent(noticesStore.get()));
    });

    return () => {
      unsubStore();
    };
  },
};

export const sendNotice = async (notice: {
  title: string;
  message?: string;
  content?: string;
  audienceType?: string;
  targetBatches?: string[];
  targetStudents?: string[];
  priority?: string;
  category?: string;
  recipientCount?: number;
}) => {
  const mappedAudience = notice.audienceType === 'specific' ? 'student' : (notice.audienceType || 'global');
  const audienceIds = notice.targetStudents || notice.targetBatches || [];
  return await noticeService.createNotice({
    title: notice.title,
    content: notice.message || notice.content || '',
    message: notice.message || notice.content || '',
    createdBy: 'Mathematics Faculty',
    sentBy: 'Mathematics Faculty',
    audienceType: mappedAudience as any,
    audienceIds,
    targetBatches: notice.targetBatches,
    targetStudents: notice.targetStudents,
    isUrgent: notice.priority === 'urgent',
    readBy: [],
    category: notice.category || 'General',
  });
};
