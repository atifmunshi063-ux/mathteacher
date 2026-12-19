import React, { useState, useEffect } from 'react';
import { getJoinRequests, resolveJoinRequest, subscribeToJoinRequests, JoinRequest, syncJoinRequestsWithBackend, processJoinRequestApproval } from '../../students/joinRequestService';
import { getBatches } from '../../teaching/teachingService';
import { createStudent, getAllStudents } from '../../students/service';
import { Check, X, Bell } from 'lucide-react';

export const JoinRequestsWidget: React.FC<{ forceVisible?: boolean }> = ({ forceVisible = false }) => {
  const [requests, setRequests] = useState<JoinRequest[]>(getJoinRequests());
  const [error, setError] = useState('');

  useEffect(() => {
    syncJoinRequestsWithBackend();
    return subscribeToJoinRequests(() => setRequests(getJoinRequests()));
  }, []);

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const allBatches = getBatches();

  const handleApprove = (req: JoinRequest) => {
    const res = processJoinRequestApproval(req);
    if (!res.success) {
      setError(res.error || 'Failed to process request');
    }
  };

  const handleReject = (req: JoinRequest) => {
    resolveJoinRequest(req.id, 'rejected');
  };

  if (pendingRequests.length === 0 && !forceVisible) return null;
  if (pendingRequests.length === 0 && forceVisible) return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm text-center text-slate-500">
      No pending join requests
    </div>
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <div className="relative flex items-center justify-center">
            <Bell className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>
          Join Requests ({pendingRequests.length})
        </h3>
      </div>
      
      {error && <div className="text-xs text-rose-500 mb-3 font-medium">{error}</div>}

      <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
        {pendingRequests.map(req => {
          const batch = allBatches.find(b => b.id === req.batchId);
          return (
            <div key={req.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/50">
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{req.studentName}</div>
              <div className="text-xs text-slate-500 mt-0.5">Wants to join: <span className="font-medium text-slate-700 dark:text-slate-300">{batch?.name || 'Unknown Batch'}</span></div>
              <div className="text-[10px] text-slate-400 font-mono mt-1">Code: {req.inviteCode}{req.phone ? ` · Phone: ${req.phone}` : ''}</div>
              
              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => handleApprove(req)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Approve
                </button>
                <button
                  onClick={() => handleReject(req)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 dark:text-rose-400 text-xs font-semibold rounded-lg transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
