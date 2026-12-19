/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { storage } from '../firebase/config';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export interface UploadSubmissionParams {
  assignmentId: string;
  assignmentCode: string;
  assignmentTitle: string;
  studentId: string;
  studentName: string;
  rollNumber?: string;
  file: File;
}

export interface UploadSubmissionResult {
  url: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
}

const getApiBaseUrl = (): string => {
  if (typeof window === 'undefined') return '';
  if (window.location.port === '3000') {
    return `http://${window.location.hostname}:3001`;
  }
  return '';
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

/**
 * Uploads a student homework solution file (PDF or Image)
 * Strategy:
 * 1. Upload to backend server organized by assignment code and student folder.
 * 2. If Firebase Storage is available, also mirror or fallback to Firebase Storage.
 * 3. If offline/network fail, fallback to base64 data URL so nothing is lost.
 */
export async function uploadHomeworkSubmission({
  assignmentId,
  assignmentCode,
  assignmentTitle,
  studentId,
  studentName,
  rollNumber,
  file,
}: UploadSubmissionParams): Promise<UploadSubmissionResult> {
  const apiBase = getApiBaseUrl();
  const cleanCode = (assignmentCode || 'HW').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanStudent = (studentName || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeRoll = rollNumber ? `_Roll${rollNumber}` : '';
  const nowStr = new Date().toISOString();

  // Try 1: Express Server API (Structured Folders)
  try {
    const base64Data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const token = typeof window !== 'undefined'
      ? localStorage.getItem('mathteacher_auth_token') || localStorage.getItem('auth_token')
      : null;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${apiBase}/api/homework/upload-submission`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        assignmentId: assignmentId || '',
        assignmentCode: cleanCode,
        assignmentTitle: assignmentTitle || 'Homework',
        studentId: studentId || '',
        studentName: cleanStudent,
        rollNumber: rollNumber || '',
        fileName: file.name,
        fileData: base64Data,
        mimeType: file.type,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        url: data.url,
        fileName: data.fileName || file.name,
        fileSize: formatFileSize(file.size),
        uploadedAt: nowStr,
      };
    }
  } catch (err) {
    console.warn('Backend server upload unavailable, trying Firebase Storage fallback:', err);
  }

  // Try 2: Firebase Storage Fallback
  if (storage) {
    try {
      const storagePath = `submissions/${studentId}/${cleanCode}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
      const fileRef = ref(storage, storagePath);
      const snapshot = await uploadBytes(fileRef, file);
      const downloadUrl = await getDownloadURL(snapshot.ref);

      return {
        url: downloadUrl,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        uploadedAt: nowStr,
      };
    } catch (fbErr) {
      console.warn('Firebase Storage upload failed, falling back to local base64:', fbErr);
    }
  }

  // Try 3: Direct Base64 Data URL fallback (Zero loss guarantee)
  const localBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return {
    url: localBase64,
    fileName: file.name,
    fileSize: formatFileSize(file.size),
    uploadedAt: nowStr,
  };
}
