import React, { useState, useMemo } from 'react';
import { X, Send, Search, Users, Check } from 'lucide-react';
import { Button } from '../components/common/Button';
import { NoticeAudienceType } from './types';
import { useNotices } from './useNotices';
import { getBatches } from '../teaching/teachingService';
import { getAllStudents } from '../students/useStudents';

interface SendNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultBatchId?: string;
}

export const SendNoticeModal: React.FC<SendNoticeModalProps> = ({
  isOpen,
  onClose,
  defaultBatchId
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audienceType, setAudienceType] = useState<NoticeAudienceType>(
    defaultBatchId ? 'batch' : 'global'
  );
  const [selectedBatches, setSelectedBatches] = useState<string[]>(
    defaultBatchId ? [defaultBatchId] : []
  );
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');

  const { sendNotice } = useNotices();
  const batches = getBatches();
  const allStudents = getAllStudents();

  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return allStudents.slice(0, 30);
    const q = studentSearch.toLowerCase();
    return allStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNumber?.toLowerCase().includes(q)
    ).slice(0, 30);
  }, [studentSearch, allStudents]);

  if (!isOpen) return null;

  const toggleBatch = (id: string) => {
    setSelectedBatches((prev) =>
      prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]
    );
  };

  const toggleStudent = (id: string) => {
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const recipientCount =
    audienceType === 'global'
      ? allStudents.length
      : audienceType === 'batch'
      ? allStudents.filter((s) => selectedBatches.includes(s.batchId)).length
      : selectedStudents.length;

  const canSend =
    title.trim() &&
    message.trim() &&
    (audienceType === 'global' ||
      (audienceType === 'batch' && selectedBatches.length > 0) ||
      (audienceType === 'specific' && selectedStudents.length > 0));

  const handleSend = () => {
    sendNotice({
      title,
      message,
      audienceType,
      targetBatches: audienceType === 'batch' ? selectedBatches : undefined,
      targetStudents: audienceType === 'specific' ? selectedStudents : undefined,
      priority: 'normal',
      category: 'academic',
      recipientCount,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Send Notice
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="e.g. Test Tomorrow"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
              placeholder="Enter your message here..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Send To
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['global', 'batch', 'specific'] as NoticeAudienceType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setAudienceType(type)}
                  className={`text-xs font-semibold py-2 rounded-lg border transition-colors ${
                    audienceType === type
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {type === 'global' ? 'Global (All)' : type === 'batch' ? 'Batch-wise' : 'Specific Students'}
                </button>
              ))}
            </div>
          </div>

          {audienceType === 'batch' && (
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-2 max-h-40 overflow-y-auto space-y-1">
              {batches.map((b) => (
                <label
                  key={b.id}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer text-sm"
                >
                  <input
                    type="checkbox"
                    checked={selectedBatches.includes(b.id)}
                    onChange={() => toggleBatch(b.id)}
                    className="rounded border-slate-300"
                  />
                  <span className="text-slate-700 dark:text-slate-300">{b.name}</span>
                </label>
              ))}
              {batches.length === 0 && (
                <p className="text-xs text-slate-400 p-2">No batches found.</p>
              )}
            </div>
          )}

          {audienceType === 'specific' && (
            <div>
              <div className="relative mb-2">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search by name or roll..."
                  className="w-full text-sm pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-2 max-h-40 overflow-y-auto space-y-1">
                {filteredStudents.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={selectedStudents.includes(s.id)}
                      onChange={() => toggleStudent(s.id)}
                      className="rounded border-slate-300"
                    />
                    <span className="text-slate-700 dark:text-slate-300">
                      {s.name} <span className="text-slate-400">({s.rollNumber})</span>
                    </span>
                  </label>
                ))}
                {filteredStudents.length === 0 && (
                  <p className="text-xs text-slate-400 p-2">No students found.</p>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-3 py-2 rounded-lg">
            <Users className="w-4 h-4" />
            Will reach <strong>{recipientCount}</strong> student{recipientCount !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSend}
            disabled={!canSend}
            icon={<Send className="w-4 h-4" />}
          >
            Send Notice
          </Button>
        </div>
      </div>
    </div>
  );
};
