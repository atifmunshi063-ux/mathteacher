/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  FolderOpen, 
  Search, 
  Filter, 
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  File,
  Plus,
  Trash2,
  Download,
  ExternalLink,
  LayoutGrid,
  List as ListIcon,
  Video,
  Pin,
  Eye,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDocuments } from '../../documents/useDocuments';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { UploadDocumentModal } from './UploadDocumentModal';

export const DocumentsView: React.FC = () => {
  const { filteredDocuments, stats, filters, updateFilters, addDocument, deleteDocument, togglePinDocument, incrementViewCount } = useDocuments();
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'teacher';
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const getFileIcon = (type: string) => {
    switch (type) {
      case 'PDF': return <FileText className="w-5 h-5 text-rose-500" />;
      case 'Image': return <ImageIcon className="w-5 h-5 text-indigo-500" />;
      case 'Link': return <LinkIcon className="w-5 h-5 text-blue-500" />;
      case 'Word': return <FileText className="w-5 h-5 text-blue-600" />;
      case 'Excel': return <FileText className="w-5 h-5 text-emerald-600" />;
      case 'Video': return <Video className="w-5 h-5 text-purple-500" />;
      default: return <File className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Module I • Step 4
            </span>
            <span className="text-xs text-slate-400">Resource Library</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Documents & Resources
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage study materials, formula sheets, and reference files.
          </p>
        </div>
        {isTeacher && (
          <Button variant="primary" onClick={() => setIsUploadModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Upload Document
          </Button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
            <File className="w-6 h-6 text-slate-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Total Files</span>
            <span className="text-2xl font-black font-mono text-slate-900 dark:text-slate-100">{stats.total}</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-rose-50 dark:bg-rose-900/30 rounded-xl">
            <FileText className="w-6 h-6 text-rose-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">PDFs</span>
            <span className="text-2xl font-black font-mono text-rose-600">{stats.pdf}</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 rounded-xl">
            <ImageIcon className="w-6 h-6 text-indigo-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Images</span>
            <span className="text-2xl font-black font-mono text-indigo-600">{stats.image}</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
            <LinkIcon className="w-6 h-6 text-blue-500" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Links</span>
            <span className="text-2xl font-black font-mono text-blue-600">{stats.link}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents by name, description, or tags..."
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 hidden lg:block" />
          <select
            value={filters.classLevel}
            onChange={(e) => updateFilters({ classLevel: e.target.value })}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Classes</option>
            <option value="Class 8">Class 8</option>
            <option value="Class 9">Class 9</option>
            <option value="Class 10">Class 10</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12">Class 12</option>
          </select>
          <select
            value={filters.category}
            onChange={(e) => updateFilters({ category: e.target.value })}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Categories</option>
            <option value="Study Material">Study Material</option>
            <option value="Assignments">Assignments</option>
            <option value="Syllabus">Syllabus</option>
            <option value="Other">Other</option>
          </select>
          <select
            value={filters.type}
            onChange={(e) => updateFilters({ type: e.target.value })}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Types</option>
            <option value="PDF">PDF</option>
            <option value="Image">Image</option>
            <option value="Word">Word</option>
            <option value="Link">Link</option>
            <option value="Video">Video</option>
          </select>
          <select
            value={filters.subject || 'all'}
            onChange={(e) => updateFilters({ subject: e.target.value })}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="all">All Subjects</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Physics">Physics</option>
            <option value="Chemistry">Chemistry</option>
            <option value="Biology">Biology</option>
            <option value="General">General</option>
          </select>
        </div>
        <div className="flex items-center justify-between mt-4 lg:mt-0 gap-2 border-t lg:border-t-0 border-slate-100 dark:border-slate-800 pt-4 lg:pt-0">
          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white dark:bg-slate-900 shadow-xs text-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              aria-label="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white dark:bg-slate-900 shadow-xs text-indigo-600' : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
              aria-label="List View"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <motion.div 
        layout
        className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" : "flex flex-col gap-3"}
      >
        <AnimatePresence mode="popLayout">
          {filteredDocuments.length > 0 ? (
            filteredDocuments.map((doc) => (
              <motion.div 
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                key={doc.id} 
                className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-all group ${viewMode === 'list' ? 'flex flex-row items-center justify-between gap-4 py-4' : 'flex flex-col'}`}
              >
                <div className={`flex items-start ${viewMode === 'list' ? 'items-center gap-4' : 'justify-between mb-3'}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50/50 dark:bg-indigo-900/20 flex items-center justify-center border border-indigo-100 dark:border-indigo-800/30">
                      {getFileIcon(doc.type)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        {doc.isPinned && <Pin className="w-3 h-3 text-amber-500 fill-amber-500" />}
                        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm line-clamp-1">{doc.title}</h3>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-slate-500">{doc.fileSize || (doc.type === 'Video' ? 'Video Link' : 'Link')}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                        <span className="text-[10px] text-slate-500">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                        <span className="text-[10px] text-slate-500 flex items-center gap-0.5"><Eye className="w-3 h-3" /> {doc.viewCount || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className={`${viewMode === 'list' ? 'hidden lg:flex flex-col gap-1 flex-1 mx-4' : 'mb-4 flex flex-col gap-2'}`}>
                  {doc.subject && (
                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{doc.subject}</span>
                      {doc.chapter && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">{doc.chapter}</span>
                        </>
                      )}
                      {doc.topic && (
                        <>
                          <ChevronRight className="w-3 h-3" />
                          <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded truncate max-w-[120px]">{doc.topic}</span>
                        </>
                      )}
                    </div>
                  )}
                  {viewMode !== 'list' && (
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="slate">{doc.classLevel}</Badge>
                      <Badge variant="slate">{doc.category}</Badge>
                    </div>
                  )}
                  {doc.description && (
                    <p className={`text-xs text-slate-500 ${viewMode === 'list' ? 'line-clamp-1 flex-1' : 'line-clamp-2'}`}>{doc.description}</p>
                  )}
                  {viewMode === 'list' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="slate">{doc.classLevel}</Badge>
                      <Badge variant="slate">{doc.category}</Badge>
                    </div>
                  )}
                </div>

                <div className={`flex items-center justify-between ${viewMode === 'list' ? 'shrink-0' : 'mt-auto pt-4 border-t border-slate-100 dark:border-slate-800'}`}>
                  {viewMode !== 'list' && (
                    <div className="flex items-center gap-1 flex-wrap">
                      {doc.tags?.map(tag => (
                        <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">#{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className={`flex items-center gap-2 ${viewMode === 'grid' ? 'opacity-0 group-hover:opacity-100' : ''} transition-opacity`}>
                    <a 
                      href={doc.videoUrl || doc.url} 
                      download={doc.type !== 'Link' && doc.type !== 'Video' ? doc.title : undefined} 
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => incrementViewCount(doc.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors bg-slate-50 dark:bg-slate-800"
                    >
                      {doc.type === 'Link' || doc.type === 'Video' ? <ExternalLink className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                    </a>
                    {isTeacher && (
                      <>
                        <button onClick={() => togglePinDocument(doc.id)} className={`p-2 rounded-lg transition-colors bg-slate-50 dark:bg-slate-800 ${doc.isPinned ? 'text-amber-500 hover:text-amber-600' : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/30'}`}>
                          <Pin className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteDocument(doc.id)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 transition-colors bg-slate-50 dark:bg-slate-800">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="col-span-full py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl"
            >
              <FolderOpen className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No documents found</p>
              <p className="text-xs text-slate-500 mt-1">Upload files or adjust your filters.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <UploadDocumentModal 
        isOpen={isUploadModalOpen} 
        onClose={() => setIsUploadModalOpen(false)}
        onUpload={async (data) => {
          await addDocument(data);
        }}
      />
    </div>
  );
};
