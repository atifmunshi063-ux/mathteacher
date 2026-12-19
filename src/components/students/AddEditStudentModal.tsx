/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { X, User, Hash, GraduationCap, Clock, Phone, Mail, Calendar, MapPin, Shield, FileText, AlertCircle } from 'lucide-react';
import { Student, Batch, StudentFormData, ValidationErrorMap } from '../../students/types';
import { generateNextStudentId, validateStudentData } from '../../students/service';
import { Button } from '../common/Button';

interface AddEditStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: StudentFormData, isEdit: boolean) => void;
  studentToEdit?: Student | null;
  batches: Batch[];
}

const CLASS_OPTIONS = ['Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;
const RELATIONSHIP_OPTIONS = ['Father', 'Mother', 'Guardian', 'Other'];

export const AddEditStudentModal: React.FC<AddEditStudentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  studentToEdit,
  batches,
}) => {
  const isEdit = Boolean(studentToEdit);

  const getInitialForm = (): StudentFormData => {
    if (studentToEdit) {
      return {
        name: studentToEdit.name,
        studentId: studentToEdit.studentId,
        rollNumber: studentToEdit.rollNumber,
        className: studentToEdit.className,
        batchId: studentToEdit.batchId,
        phone: studentToEdit.phone,
        email: studentToEdit.email || '',
        dateOfBirth: studentToEdit.dateOfBirth || '',
        gender: studentToEdit.gender || 'Prefer not to say',
        address: studentToEdit.address || '',
        parentName: studentToEdit.parentName || '',
        parentRelationship: studentToEdit.parentRelationship || 'Father',
        parentPhone: studentToEdit.parentPhone || '',
        parentEmail: studentToEdit.parentEmail || '',
        admissionDate: studentToEdit.admissionDate || new Date().toISOString().split('T')[0],
        photoUrl: studentToEdit.photoUrl || '',
        notes: studentToEdit.notes || '',
      };
    }
    return {
      name: '',
      studentId: generateNextStudentId(),
      rollNumber: '',
      className: 'Class 10',
      batchId: batches.length > 0 ? batches[0].id : '',
      phone: '',
      email: '',
      dateOfBirth: '',
      gender: 'Prefer not to say',
      address: '',
      parentName: '',
      parentRelationship: 'Father',
      parentPhone: '',
      parentEmail: '',
      admissionDate: new Date().toISOString().split('T')[0],
      photoUrl: '',
      notes: '',
    };
  };

  const [formData, setFormData] = useState<StudentFormData>(getInitialForm);
  const [errors, setErrors] = useState<ValidationErrorMap>({});
  const [activeTab, setActiveTab] = useState<'basic' | 'parent' | 'additional'>('basic');

  useEffect(() => {
    if (isOpen) {
      setFormData(getInitialForm());
      setErrors({});
      setActiveTab('basic');
    }
  }, [isOpen, studentToEdit]);

  // When class changes, adjust batch suggestion if needed
  const handleClassChange = (newClass: string) => {
    const matchingBatch = batches.find((b) => b.className === newClass);
    setFormData((prev) => ({
      ...prev,
      className: newClass,
      batchId: matchingBatch ? matchingBatch.id : prev.batchId,
    }));
  };

  const handleChange = (field: keyof StudentFormData, value: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear field-specific error on change
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const partialStudent: Partial<Student> = {
      name: formData.name,
      studentId: formData.studentId,
      rollNumber: formData.rollNumber,
      className: formData.className,
      batchId: formData.batchId,
      phone: formData.phone,
      email: formData.email,
      parentEmail: formData.parentEmail,
    };

    const validationErrors = validateStudentData(
      partialStudent,
      isEdit,
      studentToEdit?.id
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Switch to basic tab if any basic field has error
      if (
        validationErrors.name ||
        validationErrors.studentId ||
        validationErrors.rollNumber ||
        validationErrors.className ||
        validationErrors.batchId ||
        validationErrors.phone ||
        validationErrors.email
      ) {
        setActiveTab('basic');
      } else if (validationErrors.parentEmail) {
        setActiveTab('parent');
      }
      return;
    }

    onSave(formData, isEdit);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 id="modal-title" className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isEdit ? 'Edit Student Details' : 'Add New Mathematics Student'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isEdit
                  ? `Updating profile for ${studentToEdit?.name} (${studentToEdit?.studentId})`
                  : 'Enroll a new student into mathematics classes and timetable batches'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex px-5 pt-3 border-b border-slate-100 dark:border-slate-800 gap-4 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('basic')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'basic'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Basic Details (Required)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('parent')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'parent'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Parent / Guardian
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('additional')}
            className={`pb-2.5 transition-colors border-b-2 flex items-center gap-1.5 ${
              activeTab === 'additional'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Additional Info & Notes
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* TAB 1: BASIC DETAILS */}
          {activeTab === 'basic' && (
            <div className="space-y-4">
              {/* Row 1: Full Name & Student ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ayan Das"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className={`w-full text-xs px-3 py-2 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 ${
                      errors.name ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {errors.name && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student ID <span className="text-rose-500">*</span>
                    {isEdit && (
                      <span className="text-[10px] text-slate-400 ml-1.5 font-normal">
                        (Protected identifier)
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={isEdit}
                    placeholder="e.g. MT-2026-001"
                    value={formData.studentId}
                    onChange={(e) => handleChange('studentId', e.target.value)}
                    className={`w-full text-xs font-mono px-3 py-2 rounded-lg border ${
                      isEdit
                        ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-500 cursor-not-allowed border-slate-200 dark:border-slate-700'
                        : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                    } ${errors.studentId ? 'border-rose-400' : ''}`}
                  />
                  {errors.studentId && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.studentId}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Class, Batch, Roll Number */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Class <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.className}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Batch <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.batchId}
                    onChange={(e) => handleChange('batchId', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Roll Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 01"
                    value={formData.rollNumber}
                    onChange={(e) => handleChange('rollNumber', e.target.value)}
                    className={`w-full text-xs font-mono px-3 py-2 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 ${
                      errors.rollNumber ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
                    }`}
                  />
                  {errors.rollNumber && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.rollNumber}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 3: Phone & Student Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student Phone <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      required
                      placeholder="+1 (555) 420-0001"
                      value={formData.phone}
                      onChange={(e) => handleChange('phone', e.target.value)}
                      className={`w-full text-xs pl-8 pr-3 py-2 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 ${
                        errors.phone ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {errors.phone && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Student Email <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      placeholder="student@example.com"
                      value={formData.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      className={`w-full text-xs pl-8 pr-3 py-2 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 ${
                        errors.email ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 4: Gender & Date of Birth */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Gender <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => handleChange('gender', e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date of Birth <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => handleChange('dateOfBirth', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PARENT / GUARDIAN */}
          {activeTab === 'parent' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Parent / Guardian Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rabin Das"
                    value={formData.parentName}
                    onChange={(e) => handleChange('parentName', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Relationship
                  </label>
                  <select
                    value={formData.parentRelationship}
                    onChange={(e) => handleChange('parentRelationship', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {RELATIONSHIP_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Parent Contact Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      placeholder="+1 (555) 421-2001"
                      value={formData.parentPhone}
                      onChange={(e) => handleChange('parentPhone', e.target.value)}
                      className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Parent Email
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      placeholder="parent@example.com"
                      value={formData.parentEmail}
                      onChange={(e) => handleChange('parentEmail', e.target.value)}
                      className={`w-full text-xs pl-8 pr-3 py-2 rounded-lg border bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 ${
                        errors.parentEmail ? 'border-rose-400' : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                  {errors.parentEmail && (
                    <p className="text-[11px] text-rose-500 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {errors.parentEmail}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Residential Address
                </label>
                <div className="relative">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="101 Academic Way, Sector 4, Metro City"
                    value={formData.address}
                    onChange={(e) => handleChange('address', e.target.value)}
                    className="w-full text-xs pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ADDITIONAL INFO & NOTES */}
          {activeTab === 'additional' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Admission Date
                  </label>
                  <input
                    type="date"
                    value={formData.admissionDate}
                    onChange={(e) => handleChange('admissionDate', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Profile Photo URL <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="url"
                    placeholder="https://example.com/photo.jpg"
                    value={formData.photoUrl}
                    onChange={(e) => handleChange('photoUrl', e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Teacher Observations / Math Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. Strong foundational algebra intuition; needs practice with quadratic proofs..."
                  value={formData.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="text-[11px] text-slate-400">
              <span className="text-rose-500">*</span> Required fields for roster & attendance
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                {isEdit ? 'Save Changes' : 'Enroll Student'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
