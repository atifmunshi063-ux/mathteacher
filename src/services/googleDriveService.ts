/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase/config';
import { FeePaymentRecord } from '../fees/types';

export const GOOGLE_DRIVE_TOKEN_KEY = 'mathteacher_google_drive_token';
export const GOOGLE_DRIVE_USER_KEY = 'mathteacher_google_drive_user';
export const ROOT_FOLDER_NAME = 'MathTeacher Workspace';

export interface DriveFolderInfo {
  id: string;
  name: string;
  webViewLink: string;
}

export interface BatchDriveStructure {
  batchFolderId: string;
  batchFolderUrl: string;
  studyMaterialsFolderId: string;
  studyMaterialsUrl: string;
  homeworkFolderId: string;
  homeworkUrl: string;
  testPapersFolderId: string;
  testPapersUrl: string;
  doubtsFolderId: string;
  doubtsUrl: string;
  feeReceiptsFolderId: string;
  feeReceiptsUrl: string;
  commonClassResourcesUrl?: string;
}

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  size?: string;
  createdTime?: string;
}

export function getGoogleDriveToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(GOOGLE_DRIVE_TOKEN_KEY);
}

export function getGoogleDriveUser(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(GOOGLE_DRIVE_USER_KEY);
}

export function setGoogleDriveToken(token: string, email?: string): void {
  localStorage.setItem(GOOGLE_DRIVE_TOKEN_KEY, token);
  if (email) {
    localStorage.setItem(GOOGLE_DRIVE_USER_KEY, email);
  }
}

export function clearGoogleDriveToken(): void {
  localStorage.removeItem(GOOGLE_DRIVE_TOKEN_KEY);
  localStorage.removeItem(GOOGLE_DRIVE_USER_KEY);
}

export function isGoogleDriveConnected(): boolean {
  return !!getGoogleDriveToken();
}

/**
 * Connects to Google Drive using OAuth with the secure drive.file scope
 */
export async function connectGoogleDrive(): Promise<{ token: string; email?: string }> {
  if (!auth) {
    throw new Error('Firebase Auth is not initialized.');
  }

  const provider = new GoogleAuthProvider();
  // drive.file scope grants access only to files/folders created by this app (safe & no sensitive warning)
  provider.addScope('https://www.googleapis.com/auth/drive.file');
  provider.setCustomParameters({
    prompt: 'consent',
    access_type: 'offline',
  });

  const credential = await signInWithPopup(auth, provider);
  const fbUser = credential.user;

  const googleCred = GoogleAuthProvider.credentialFromResult(credential);
  const accessToken = googleCred?.accessToken;

  if (!accessToken) {
    throw new Error('Could not retrieve Google Drive access token from Google.');
  }

  setGoogleDriveToken(accessToken, fbUser.email || undefined);
  return { token: accessToken, email: fbUser.email || undefined };
}

/**
 * Helper to make authenticated requests to Google Drive REST API v3
 */
async function driveFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  let token = getGoogleDriveToken();
  if (!token) {
    const cred = await connectGoogleDrive();
    token = cred.token;
  }

  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`https://www.googleapis.com/drive/v3/${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // Token expired; clear and re-prompt
    clearGoogleDriveToken();
    const cred = await connectGoogleDrive();
    headers.set('Authorization', `Bearer ${cred.token}`);
    const retry = await fetch(`https://www.googleapis.com/drive/v3/${endpoint}`, {
      ...options,
      headers,
    });
    if (!retry.ok) {
      const err = await retry.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Google Drive API error after token refresh');
    }
    return retry.json();
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Google Drive API error: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Finds an existing non-trashed folder by name and optional parent
 */
export async function findFolder(name: string, parentFolderId?: string): Promise<DriveFolderInfo | null> {
  let query = `name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  if (parentFolderId) {
    query += ` and '${parentFolderId}' in parents`;
  }

  const data = await driveFetch(`files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink)&spaces=drive`);
  if (data.files && data.files.length > 0) {
    const folder = data.files[0];
    return {
      id: folder.id,
      name: folder.name,
      webViewLink: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`,
    };
  }
  return null;
}

/**
 * Creates a folder in Google Drive
 */
export async function createFolder(name: string, parentFolderId?: string): Promise<DriveFolderInfo> {
  const body: any = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentFolderId) {
    body.parents = [parentFolderId];
  }

  const data = await driveFetch('files?fields=id,name,webViewLink', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    id: data.id,
    name: data.name,
    webViewLink: data.webViewLink || `https://drive.google.com/drive/folders/${data.id}`,
  };
}

/**
 * Gets or creates a folder
 */
export async function getOrCreateFolder(name: string, parentFolderId?: string): Promise<DriveFolderInfo> {
  const existing = await findFolder(name, parentFolderId);
  if (existing) return existing;
  return await createFolder(name, parentFolderId);
}

/**
 * Sets folder permissions to "anyone with link can view" (Viewer mode for students)
 */
export async function makeFolderPublicReader(folderId: string): Promise<string> {
  try {
    await driveFetch(`files/${folderId}/permissions`, {
      method: 'POST',
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
        allowFileDiscovery: false,
      }),
    });
  } catch (err) {
    console.warn('Could not set public permissions on folder (already set or restricted):', err);
  }

  return `https://drive.google.com/drive/folders/${folderId}?usp=sharing`;
}

/**
 * Ensures the root "MathTeacher Workspace" folder exists
 */
export async function ensureRootWorkspaceFolder(): Promise<DriveFolderInfo> {
  return await getOrCreateFolder(ROOT_FOLDER_NAME);
}

/**
 * Helper to get the current academic session string (e.g. "2026-2027 Session")
 */
export function getCurrentAcademicSession(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed; 0 = Jan, 3 = April
  const startYear = month >= 3 ? year : year - 1;
  return `${startYear}-${startYear + 1} Session`;
}

/**
 * Ensures the session folder exists under the root Workspace folder
 */
export async function ensureAcademicSessionFolder(sessionName?: string): Promise<DriveFolderInfo> {
  const root = await ensureRootWorkspaceFolder();
  const session = sessionName || getCurrentAcademicSession();
  return await getOrCreateFolder(`📅 ${session}`, root.id);
}

/**
 * Ensures the System Backups & Admin folder exists under the root Workspace
 */
export async function ensureSystemBackupFolder(): Promise<DriveFolderInfo> {
  const root = await ensureRootWorkspaceFolder();
  const adminFolder = await getOrCreateFolder('🔒 System Backups & Admin', root.id);
  await getOrCreateFolder('📊 Monthly Attendance Registers', adminFolder.id);
  await getOrCreateFolder('👥 Student Database Backups', adminFolder.id);
  return adminFolder;
}

/**
 * Sets up the complete batch folder architecture in Google Drive:
 * MathTeacher Workspace
 *   └── 📅 2026-2027 Session
 *        └── [Class Name] (e.g. Class 10)
 *             ├── 🎯 Board PYQ & Formula Handbook (Public View link)
 *             └── [Batch Name]
 *                  ├── 📚 Study Materials & Notes (Public View link)
 *                  ├── 📋 Weekly Homework & Tasks (Public View link)
 *                  ├── 📝 Test Papers & Answer Keys (Public View link)
 *                  ├── 💡 Solved Doubts & Solutions (Public View link)
 *                  └── 🧾 Fee Receipts & Accounts (Private to Sir)
 */
export async function setupBatchDriveFolders(
  className: string,
  batchName: string,
  sessionYear?: string
): Promise<BatchDriveStructure> {
  // 1. Session Folder (under MathTeacher Workspace)
  const sessionFolder = await ensureAcademicSessionFolder(sessionYear);

  // 2. Class Folder (e.g., "Class 6", "Class 7", "Class 8", "Class 9", "Class 10")
  const cleanClassName = className.trim() || 'General Classes';
  const classFolder = await getOrCreateFolder(cleanClassName, sessionFolder.id);

  // 3. Class-wide Common Resources (Board PYQs & Formula Handbook)
  const commonResources = await getOrCreateFolder('🎯 Board PYQ & Formula Handbook', classFolder.id);
  const commonClassUrl = await makeFolderPublicReader(commonResources.id);

  // 4. Batch Folder
  const cleanBatchName = batchName.trim() || 'Batch';
  const batchFolder = await getOrCreateFolder(cleanBatchName, classFolder.id);

  // 5. Batch-wise Subfolder 1: Study Materials (Public link for enrolled students)
  const studyMaterials = await getOrCreateFolder('📚 Study Materials & Notes', batchFolder.id);
  const publicStudyUrl = await makeFolderPublicReader(studyMaterials.id);

  // 6. Batch-wise Subfolder 2: Weekly Homework (Public link for enrolled students)
  const homework = await getOrCreateFolder('📋 Weekly Homework & Tasks', batchFolder.id);
  const publicHomeworkUrl = await makeFolderPublicReader(homework.id);

  // 7. Batch-wise Subfolder 3: Test Papers & Answer Keys (Public link for enrolled students)
  const testPapers = await getOrCreateFolder('📝 Test Papers & Answer Keys', batchFolder.id);
  const publicTestPapersUrl = await makeFolderPublicReader(testPapers.id);

  // 8. Batch-wise Subfolder 4: Solved Doubts (Public link for enrolled students)
  const doubts = await getOrCreateFolder('💡 Solved Doubts & Solutions', batchFolder.id);
  const publicDoubtsUrl = await makeFolderPublicReader(doubts.id);

  // 9. Batch-wise Subfolder 5: Fee Receipts (Private to Sir)
  const feeReceipts = await getOrCreateFolder('🧾 Fee Receipts & Accounts', batchFolder.id);

  return {
    batchFolderId: batchFolder.id,
    batchFolderUrl: batchFolder.webViewLink,
    studyMaterialsFolderId: studyMaterials.id,
    studyMaterialsUrl: publicStudyUrl,
    homeworkFolderId: homework.id,
    homeworkUrl: publicHomeworkUrl,
    testPapersFolderId: testPapers.id,
    testPapersUrl: publicTestPapersUrl,
    doubtsFolderId: doubts.id,
    doubtsUrl: publicDoubtsUrl,
    feeReceiptsFolderId: feeReceipts.id,
    feeReceiptsUrl: feeReceipts.webViewLink,
    commonClassResourcesUrl: commonClassUrl,
  };
}

/**
 * Lists files in a given Google Drive folder
 */
export async function listFolderFiles(folderId: string): Promise<DriveFileItem[]> {
  try {
    const query = `'${folderId}' in parents and trashed = false`;
    const data = await driveFetch(
      `files?q=${encodeURIComponent(query)}&fields=files(id,name,mimeType,webViewLink,size,createdTime)&orderBy=name`
    );

    if (!data.files) return [];
    return data.files.map((f: any) => ({
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      webViewLink: f.webViewLink || `https://drive.google.com/file/d/${f.id}/view`,
      size: f.size ? `${Math.round(Number(f.size) / 1024)} KB` : undefined,
      createdTime: f.createdTime,
    }));
  } catch (err) {
    console.error('Failed to list files from Google Drive folder:', err);
    return [];
  }
}

/**
 * Uploads a file (PDF, image, document) to a specific Google Drive folder
 */
export async function uploadFileToFolder(folderId: string, file: File): Promise<DriveFileItem> {
  let token = getGoogleDriveToken();
  if (!token) {
    const cred = await connectGoogleDrive();
    token = cred.token;
  }

  const metadata = {
    name: file.name,
    parents: [folderId],
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', file);

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,size', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: form,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to upload file to Google Drive');
  }

  const data = await response.json();
  return {
    id: data.id,
    name: data.name,
    mimeType: data.mimeType,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    size: data.size ? `${Math.round(Number(data.size) / 1024)} KB` : undefined,
  };
}

/**
 * Uploads a raw Blob (e.g. generated PDF or image) to a specific Google Drive folder
 */
export async function uploadBlobToFolder(
  folderId: string,
  blob: Blob,
  filename: string
): Promise<DriveFileItem> {
  let token = getGoogleDriveToken();
  if (!token) {
    const cred = await connectGoogleDrive();
    token = cred.token;
  }

  const metadata = {
    name: filename,
    parents: [folderId],
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob);

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,size',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: form,
    }
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || 'Failed to upload document to Google Drive');
  }

  const data = await response.json();
  return {
    id: data.id,
    name: data.name,
    mimeType: data.mimeType,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
    size: data.size ? `${Math.round(Number(data.size) / 1024)} KB` : undefined,
  };
}

/**
 * Uploads an official fee payment receipt PDF directly to the batch's
 * `🧾 Fee Receipts & Accounts` Google Drive folder.
 */
export async function uploadFeeReceiptToDrive(
  receipt: FeePaymentRecord,
  pdfBlob: Blob
): Promise<DriveFileItem> {
  // 1. Ensure Batch Drive structure exists for this class and batch
  const batchStructure = await setupBatchDriveFolders(
    receipt.className || 'General Classes',
    receipt.batchName || 'General Batch'
  );

  // 2. Generate clean, formatted filename
  const cleanStudent = (receipt.studentName || 'Student').replace(/[^a-zA-Z0-9]/g, '_');
  const cleanMonth = (receipt.month || 'Month').replace(/[^a-zA-Z0-9]/g, '_');
  const cleanReceiptNo = (receipt.receiptNo || 'REC').replace(/[^a-zA-Z0-9-]/g, '_');
  const filename = `Receipt_${cleanReceiptNo}_${cleanStudent}_${cleanMonth}.pdf`;

  // 3. Upload to the private Fee Receipts folder
  return await uploadBlobToFolder(batchStructure.feeReceiptsFolderId, pdfBlob, filename);
}

