import React, { useState, useEffect } from 'react';
import { useStudentContext } from './StudentContext';
import { useAuth } from '../context/AuthContext';
import { getBatches, findBatchByCode, syncBatchesWithBackend, subscribeToTeachingStore } from '../teaching/teachingService';
import { createJoinRequest, getJoinRequests, subscribeToJoinRequests, JoinRequest, syncJoinRequestsWithBackend } from '../students/joinRequestService';
import { BookOpen, KeyRound, CheckCircle2, Clock, XCircle, Search, Bell, Loader2, Folder, ExternalLink } from 'lucide-react';
import { BatchItem } from '../teaching/types';
import { useNotices } from '../notices/useNotices';

/** Returns an error string if the phone is invalid, or null if it's fine.
 *  Identical copy of the same function in JoinBatchModal.tsx — keep in sync. */
function validateIndianPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Phone number is required.';
  if (/[a-zA-Z]/.test(trimmed)) return 'Phone number must contain digits only.';
  const digitsOnly = trimmed.replace(/[\s\-+()\u00A0]/g, '');
  if (!/^\d+$/.test(digitsOnly)) return 'Phone number must contain digits only.';
  if (digitsOnly.length < 10) return 'Phone number must be at least 10 digits.';
  return null;
}

export const StudentBatchesView: React.FC = () => {
  const { activeStudent } = useStudentContext();
  const { user } = useAuth();
  const [inviteCode, setInviteCode] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [requests, setRequests] = useState<JoinRequest[]>(getJoinRequests());
  const [allBatches, setAllBatches] = useState<BatchItem[]>(getBatches());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  
  const { myNotices } = useNotices(activeStudent?.id, activeStudent?.batchId);

  useEffect(() => {
    syncBatchesWithBackend().then(batches => {
      if (batches && batches.length > 0) setAllBatches(batches);
    });
    syncJoinRequestsWithBackend();
    const unsubTeaching = subscribeToTeachingStore(() => {
      setAllBatches(getBatches());
    });
    const unsubRequests = subscribeToJoinRequests(() => {
      setRequests(getJoinRequests());
    });
    return () => {
      unsubTeaching();
      unsubRequests();
    };
  }, []);

  if (!activeStudent) {
    return (
      <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Welcome to Batches</h2>
        <p className="text-slate-500 mb-6">Please select your student profile from the sidebar to join a batch.</p>
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
            <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600" />
          </div>
        </div>
      </div>
    );
  }

  const myRequests = requests.filter(
    (r) =>
      r.studentId === activeStudent.id ||
      (user?.email && r.studentId === user.email) ||
      (r.studentName && activeStudent.name && r.studentName.toLowerCase().trim() === activeStudent.name.toLowerCase().trim())
  );

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setPhoneError('');

    if (!inviteCode.trim()) {
      setError('Please enter a batch code.');
      return;
    }

    // Phone validation — same rules as JoinBatchModal
    const phoneValidationError = validateIndianPhone(phone);
    if (phoneValidationError) {
      setPhoneError(phoneValidationError);
      return;
    }

    setIsJoining(true);

    try {
      // 1. Check in locally loaded batches
      let batch = findBatchByCode(allBatches, inviteCode) || findBatchByCode(getBatches(), inviteCode);

      // 2. If not found, immediately refresh from backend in case the batch was created recently
      if (!batch) {
        const fresh = await syncBatchesWithBackend();
        if (fresh && fresh.length > 0) {
          setAllBatches(fresh);
          batch = findBatchByCode(fresh, inviteCode);
        }
      }

      if (!batch) {
        setError('Invalid batch code. Please check with your teacher.');
        return;
      }

      if (activeStudent.batchId === batch.id) {
        setError('You are already a member of this batch.');
        return;
      }

      const studentId = activeStudent.id || user?.student_id || user?.id || `std_${Date.now()}`;
      const studentName = activeStudent.name || user?.name || 'Student';

      const result = createJoinRequest(
        studentId,
        studentName,
        batch.id,
        batch.inviteCode || inviteCode.trim().toUpperCase(),
        phone.trim()
      );
      if (result.success) {
        setSuccess(`Join request for "${batch.name}" sent successfully! Waiting for teacher approval.`);
        setInviteCode('');
        setPhone('');
      } else {
        setError(result.error || 'Failed to send join request.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send join request.');
    } finally {
      setIsJoining(false);
    }
  };

  const myBatch = allBatches.find(b => b.id === activeStudent.batchId);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Batches</h1>
        <p className="text-sm text-slate-500 mt-1">View your active batch and join new ones</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Join Batch Form */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-600" />
            Join a New Batch
          </h2>
          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Batch Code or Join Code
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. INV-3947 or B-0693"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-mono tracking-wider dark:text-white"
                  value={inviteCode}
                  onChange={e => setInviteCode(e.target.value)}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Enter the Join Code (e.g. INV-3947) or Batch Code (e.g. B-0693) from your teacher.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 9876543210"
                className={`w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border rounded-xl focus:ring-2 outline-none dark:text-white ${
                  phoneError
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-400/20'
                    : 'border-slate-200 dark:border-slate-800 focus:ring-emerald-500'
                }`}
                value={phone}
                onChange={e => { setPhone(e.target.value); setPhoneError(''); }}
                maxLength={15}
              />
              {phoneError && (
                <p className="text-xs text-rose-500 mt-1 font-medium">{phoneError}</p>
              )}
              {!phoneError && (
                <p className="text-xs text-slate-400 mt-1">Your teacher will see this when approving your request.</p>
              )}
            </div>
            {error && <div className="text-sm text-rose-600 dark:text-rose-400 font-medium">{error}</div>}
            {success && <div className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">{success}</div>}
            <button
              type="submit"
              disabled={isJoining}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isJoining ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying & Sending...</span>
                </>
              ) : (
                'Request to Join'
              )}
            </button>
          </form>
        </div>

        {/* Current Active Batch */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            Active Batch
          </h2>
          {myBatch ? (
            <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl space-y-3">
              <div>
                <div className="font-bold text-lg text-indigo-900 dark:text-indigo-100">{myBatch.name}</div>
                <div className="text-sm text-indigo-700 dark:text-indigo-300 mt-0.5">{myBatch.className} • {myBatch.board}</div>
              </div>
              <div className="flex gap-4 text-xs font-medium text-indigo-800 dark:text-indigo-200 bg-white/50 dark:bg-black/20 p-2 rounded-lg">
                <div className="flex items-center gap-1"><Clock className="w-4 h-4" /> {myBatch.startTime} - {myBatch.endTime}</div>
              </div>

              {/* Batch Study Materials (Google Drive) */}
              <div className="pt-2 border-t border-indigo-100 dark:border-indigo-800/80 space-y-2">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Folder className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Batch Drive Materials</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded font-bold">
                    Viewer Access
                  </span>
                </div>

                {myBatch.studyMaterialsUrl || myBatch.homeworkUrl || myBatch.testPapersUrl || myBatch.doubtsUrl ? (
                  <div className="grid grid-cols-2 gap-2">
                    {myBatch.studyMaterialsUrl && (
                      <a
                        href={myBatch.studyMaterialsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-semibold text-xs flex items-center justify-between transition-colors border border-blue-200 dark:border-blue-800/60 shadow-2xs"
                      >
                        <span className="truncate">📚 Study Notes</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </a>
                    )}
                    {myBatch.homeworkUrl && (
                      <a
                        href={myBatch.homeworkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-semibold text-xs flex items-center justify-between transition-colors border border-indigo-200 dark:border-indigo-800/60 shadow-2xs"
                      >
                        <span className="truncate">📋 Homework</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </a>
                    )}
                    {myBatch.testPapersUrl && (
                      <a
                        href={myBatch.testPapersUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 font-semibold text-xs flex items-center justify-between transition-colors border border-purple-200 dark:border-purple-800/60 shadow-2xs"
                      >
                        <span className="truncate">📝 Test Papers</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </a>
                    )}
                    {myBatch.doubtsUrl && (
                      <a
                        href={myBatch.doubtsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 font-semibold text-xs flex items-center justify-between transition-colors border border-amber-200 dark:border-amber-800/60 shadow-2xs"
                      >
                        <span className="truncate">💡 Solved Doubts</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </a>
                    )}
                    {myBatch.commonClassResourcesUrl && (
                      <a
                        href={myBatch.commonClassResourcesUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="col-span-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-semibold text-xs flex items-center justify-between transition-colors border border-emerald-200 dark:border-emerald-800/60 shadow-2xs"
                      >
                        <span className="truncate">🎯 Board PYQ & Formula Handbook</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="p-3 bg-white/60 dark:bg-slate-900/60 rounded-xl text-xs text-slate-500 text-center italic">
                    Sir will share the Google Drive study materials folder soon.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
              You are not enrolled in any batch yet. Enter a batch code to join.
            </div>
          )}
        </div>
      </div>

      {/* Notices Section */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Bell className="w-5 h-5 text-rose-500" />
          My Notices
        </h2>
        
        {myNotices.length > 0 ? (
          <div className="space-y-3">
            {myNotices.map((notice) => (
              <div key={notice.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-bold text-slate-900 dark:text-slate-100">{notice.title}</h3>
                  <span className="text-[10px] text-slate-400 font-mono">{new Date(notice.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap">{notice.content || notice.message}</p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                    From: {notice.createdBy || notice.sentBy || 'Faculty'}
                  </span>
                  <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                    notice.audienceType === 'global' ? 'bg-emerald-50 text-emerald-600' :
                    notice.audienceType === 'batch' ? 'bg-indigo-50 text-indigo-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>
                    {notice.audienceType === 'global' ? 'All Students' : notice.audienceType === 'batch' ? 'Batch specific' : 'Direct Message'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-500 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-sm">
            You have no new notices.
          </div>
        )}
      </div>

      {/* Request History */}
      {myRequests.length > 0 && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Join Requests History</h2>
          <div className="space-y-3">
            {myRequests.map(req => {
              const reqBatch = allBatches.find(b => b.id === req.batchId);
              return (
                <div key={req.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{reqBatch?.name || 'Unknown Batch'}</div>
                    <div className="text-xs text-slate-500 mt-0.5">Requested on {new Date(req.createdAt).toLocaleDateString()}</div>
                  </div>
                  <div>
                    {req.status === 'pending' && <span className="flex items-center gap-1.5 text-amber-600 bg-amber-50 dark:bg-amber-900/30 px-3 py-1 rounded-full text-xs font-semibold"><Clock className="w-3.5 h-3.5" /> Pending</span>}
                    {req.status === 'approved' && <span className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 rounded-full text-xs font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Approved</span>}
                    {req.status === 'rejected' && <span className="flex items-center gap-1.5 text-rose-600 bg-rose-50 dark:bg-rose-900/30 px-3 py-1 rounded-full text-xs font-semibold"><XCircle className="w-3.5 h-3.5" /> Rejected</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
