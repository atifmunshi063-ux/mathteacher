import { createLocalStore } from '../lib/createStore';
import { getBatches, getBatchesRaw, addStudentsToBatch } from '../teaching/teachingService';
import { getAllStudents, updateStudent } from './service';
import { api, hasStoredToken } from '../lib/api';

export interface JoinRequest {
  id: string;
  studentId: string;
  studentName: string;
  phone: string;
  batchId: string;
  inviteCode: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

const JOIN_REQUESTS_KEY = 'mathteacher_join_requests_v2';
const joinRequestsStore = createLocalStore<JoinRequest>(JOIN_REQUESTS_KEY, []);

export const subscribeToJoinRequests = joinRequestsStore.subscribe;

export async function syncJoinRequestsWithBackend(): Promise<JoinRequest[]> {
  if (!hasStoredToken()) return joinRequestsStore.get();
  try {
    const backendRequests = await api.get<any[]>('/join-requests');
    if (Array.isArray(backendRequests)) {
      const mapped: JoinRequest[] = backendRequests.map((r: any) => ({
        id: r.id,
        studentId: r.student_id || r.studentId || '',
        studentName: r.student_name || r.studentName || 'Student',
        phone: r.phone || '',
        batchId: r.batch_id || r.batchId || '',
        inviteCode: r.invite_code || r.inviteCode || '',
        status: (r.status || 'pending') as 'pending' | 'approved' | 'rejected',
        createdAt: r.created_at || r.createdAt || new Date().toISOString()
      }));

      joinRequestsStore.set(mapped);
      return mapped;
    }
  } catch (err) {
    console.warn('Could not sync join requests with Backend API:', err);
  }

  return joinRequestsStore.get();
}

export function getJoinRequests(): JoinRequest[] {
  return joinRequestsStore.get().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createJoinRequest(
  studentId: string,
  studentName: string,
  batchId: string,
  inviteCode: string,
  phone: string = ''
): { success: boolean; request?: JoinRequest; error?: string } {
  const requests = getJoinRequests();
  
  // Check if pending request exists
  const exists = requests.find(r => r.studentId === studentId && r.batchId === batchId && r.status === 'pending');
  if (exists) {
    return { success: false, error: 'A pending request already exists for this batch.' };
  }

  const newRequest: JoinRequest = {
    id: `req_${Date.now()}`,
    studentId,
    studentName,
    phone,
    batchId,
    inviteCode,
    status: 'pending', // Client always initiates as pending
    createdAt: new Date().toISOString()
  };

  joinRequestsStore.update(curr => [newRequest, ...curr]);

  // Persist exclusively through authenticated Express backend API
  api.post('/join-requests', {
    id: newRequest.id,
    studentId: newRequest.studentId,
    studentName: newRequest.studentName,
    phone: newRequest.phone,
    batchId: newRequest.batchId,
    inviteCode: newRequest.inviteCode,
  }).catch(err => console.warn('Failed to sync join request to Backend API:', err));

  return { success: true, request: newRequest };
}

export function resolveJoinRequest(id: string, status: 'approved' | 'rejected'): { success: boolean; error?: string } {
  const requests = getJoinRequests();
  const index = requests.findIndex(r => r.id === id);
  if (index === -1) return { success: false, error: 'Request not found.' };

  joinRequestsStore.update(curr => curr.map(r => r.id === id ? { ...r, status } : r));

  // Persist transactional state change to Express backend API
  api.put(`/join-requests/${id}`, { status }).catch(err => console.warn('Failed to update join request status on Backend API:', err));

  return { success: true };
}

export function processJoinRequestApproval(req: JoinRequest): { success: boolean; error?: string } {
  const allBatches = getBatches();
  const batch = allBatches.find(b => b.id === req.batchId) || getBatchesRaw().find(b => b.id === req.batchId);
  if (!batch) {
    return { success: false, error: 'Batch not found. It may have been deleted.' };
  }

  // Optimistically update local view
  const allStudents = getAllStudents();
  const existing = allStudents.find(
    s => s.id === req.studentId || s.studentId === req.studentId || s.name.toLowerCase().trim() === req.studentName.toLowerCase().trim()
  );

  if (existing) {
    updateStudent(existing.id, {
      batchId: batch.id,
      batchName: batch.name,
      className: batch.className,
      phone: req.phone || existing.phone,
      status: 'active',
    });
  }

  addStudentsToBatch(batch.id, [req.studentId]);

  // Trigger server-side ACID Firestore transaction for approval, roll assignment and user linking
  return resolveJoinRequest(req.id, 'approved');
}
