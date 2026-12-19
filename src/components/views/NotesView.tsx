import React, { useState } from 'react';
import { useNotes } from '../../notes/useNotes';
import { addNote, updateNote, deleteNote } from '../../notes/service';
import { FileText, Plus, Trash2, Edit2, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Note } from '../../notes/types';

export const NotesView: React.FC = () => {
  const { notes } = useNotes();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');

  const filteredNotes = notes.filter(n => 
    n.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSave = () => {
    if (!formTitle.trim()) return;
    
    if (editingNote) {
      updateNote(editingNote.id, { title: formTitle, content: formContent });
    } else {
      addNote({ title: formTitle, content: formContent, tags: [] });
    }
    closeForm();
  };

  const closeForm = () => {
    setIsAdding(false);
    setEditingNote(null);
    setFormTitle('');
    setFormContent('');
  };

  const openEdit = (note: Note) => {
    setEditingNote(note);
    setFormTitle(note.title);
    setFormContent(note.content);
    setIsAdding(true);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-600" />
            Teacher Notes
          </h1>
          <p className="text-sm text-slate-500 mt-1">Lesson plans, rough notes, and pedagogical drafts</p>
        </div>
        <button
          onClick={() => { setIsAdding(true); setEditingNote(null); setFormTitle(''); setFormContent(''); }}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      {isAdding ? (
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800">
            <input
              type="text"
              placeholder="Note Title"
              className="w-full text-xl font-semibold bg-transparent text-slate-900 dark:text-white focus:outline-none placeholder-slate-400"
              value={formTitle}
              onChange={e => setFormTitle(e.target.value)}
            />
          </div>
          <div className="flex-1 p-4">
            <textarea
              placeholder="Start typing your note here..."
              className="w-full h-full resize-none bg-transparent text-slate-700 dark:text-slate-300 focus:outline-none leading-relaxed"
              value={formContent}
              onChange={e => setFormContent(e.target.value)}
            />
          </div>
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3 bg-slate-50 dark:bg-slate-900/50">
            <button
              onClick={closeForm}
              className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium"
            >
              Save Note
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6 relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search notes..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 dark:text-white transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredNotes.map(note => (
                <motion.div 
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  key={note.id} 
                  className="group p-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:shadow-md transition-all flex flex-col h-48"
                >
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-slate-900 dark:text-white line-clamp-1">{note.title}</h3>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(note)} className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteNote(note.id)} className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-4 flex-1 whitespace-pre-wrap">
                    {note.content}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/50 text-[11px] text-slate-400">
                    Last updated {new Date(note.updatedAt).toLocaleDateString()}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {filteredNotes.length === 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="col-span-full text-center py-12 text-slate-500"
              >
                {searchTerm ? 'No notes found matching your search.' : 'No notes yet. Click "New Note" to get started!'}
              </motion.div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
};
