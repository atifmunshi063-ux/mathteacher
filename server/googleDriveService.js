/**
 * Google Drive API Service for Teacher Homework Submissions
 * Uploads student submissions to dedicated folders in Google Drive.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Root Folder ID provided by user: math_TEACHER_homework
export const ROOT_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID || '1n23mMRDc1y0nMxpp8NsMZinuXeCE8iTz';

let cachedToken = null;
let tokenExpiresAt = 0;
const TOKEN_SAFETY_BUFFER_MS = 5 * 60 * 1000; // 5 minute safety buffer before token expiration

export function invalidateCachedToken() {
  cachedToken = null;
  tokenExpiresAt = 0;
}

/**
 * Obtains an OAuth2 access token for Google Drive API using Service Account
 */
export async function getAccessToken(forceRefresh = false) {
  if (!forceRefresh && cachedToken && (Date.now() + TOKEN_SAFETY_BUFFER_MS) < tokenExpiresAt) {
    return cachedToken;
  }

  let sa = null;

  // 1. Try GOOGLE_SERVICE_ACCOUNT_KEY env var (JSON string or base64)
  if (process.env.GOOGLE_SERVICE_ACCOUNT_KEY) {
    try {
      const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY.trim();
      sa = raw.startsWith('{')
        ? JSON.parse(raw)
        : JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    } catch (e) {
      try {
        const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY.trim();
        sa = JSON.parse(raw.replace(/\r?\n/g, '\\n'));
      } catch (e2) {
        console.warn('Failed to parse GOOGLE_SERVICE_ACCOUNT_KEY env var:', e.message);
      }
    }
  }

  // 2. Try GOOGLE_APPLICATION_CREDENTIALS file path
  if (!sa && process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(process.env.GOOGLE_APPLICATION_CREDENTIALS)) {
    try {
      sa = JSON.parse(fs.readFileSync(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
    } catch (e) {
      console.warn('Failed to parse GOOGLE_APPLICATION_CREDENTIALS file:', e.message);
    }
  }

  // 3. Fallback to local server/service-account.json if present
  if (!sa) {
    const keyPath = path.join(__dirname, 'service-account.json');
    if (fs.existsSync(keyPath)) {
      try {
        sa = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
      } catch (e) {
        console.warn('Failed to parse server/service-account.json:', e.message);
      }
    }
  }

  if (sa && typeof sa.private_key === 'string') {
    sa.private_key = sa.private_key.replace(/\\n/g, '\n');
  }

  if (!sa || !sa.client_email || !sa.private_key) {
    throw new Error(
      'Service account credentials not found. Configure GOOGLE_SERVICE_ACCOUNT_KEY in .env or configure GOOGLE_APPLICATION_CREDENTIALS.'
    );
  }
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const claimSet = {
    iss: sa.client_email,
    scope: 'https://www.googleapis.com/auth/drive',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };

  const base64UrlEncode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const unsignedToken = `${base64UrlEncode(header)}.${base64UrlEncode(claimSet)}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(unsignedToken);
  const signature = sign.sign(sa.private_key, 'base64url');
  const jwt = `${unsignedToken}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Google Auth error: ${JSON.stringify(data)}`);
  }

  cachedToken = data.access_token;
  const expiresInSeconds = typeof data.expires_in === 'number' ? data.expires_in : 3600;
  tokenExpiresAt = Date.now() + expiresInSeconds * 1000;
  return cachedToken;
}

/**
 * Finds an existing folder inside parentFolderId, or creates a new one
 */
export async function findOrCreateFolder(folderName, parentFolderId = ROOT_FOLDER_ID) {
  const token = await getAccessToken();
  const safeName = folderName.replace(/'/g, "\\'");
  const q = `name = '${safeName}' and '${parentFolderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`;

  const searchRes = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  // Create folder
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId],
    }),
  });

  const createData = await createRes.json();
  if (!createRes.ok) {
    throw new Error(`Failed to create folder ${folderName}: ${JSON.stringify(createData)}`);
  }

  // Set permission to anyone with link can view (public)
  await fetch(`https://www.googleapis.com/drive/v3/files/${createData.id}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      role: 'reader',
      type: 'anyone',
    }),
  }).catch((err) => console.warn('Could not set public folder permission:', err));

  return createData.id;
}

/**
 * Uploads a file buffer directly to Google Drive in the specified parent folder
 */
export async function uploadFileToDrive({ fileName, mimeType, buffer, parentFolderId, isPublic = false }) {
  const token = await getAccessToken();
  const boundary = '-------314159265358979323846';
  const delimiter = '\r\n--' + boundary + '\r\n';
  const closeDelim = '\r\n--' + boundary + '--';

  const metadata = {
    name: fileName,
    parents: [parentFolderId],
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    `Content-Type: ${mimeType || 'application/octet-stream'}\r\n` +
    'Content-Transfer-Encoding: base64\r\n\r\n' +
    buffer.toString('base64') +
    closeDelim;

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  const uploadData = await uploadRes.json();
  if (!uploadRes.ok) {
    throw new Error(`Drive Upload Error: ${JSON.stringify(uploadData)}`);
  }

  // Only make file publicly accessible via link if explicitly requested (e.g., public study materials)
  if (isPublic) {
    await fetch(`https://www.googleapis.com/drive/v3/files/${uploadData.id}/permissions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        role: 'reader',
        type: 'anyone',
      }),
    }).catch(() => {});
  }

  return {
    fileId: uploadData.id,
    fileName: uploadData.name,
    webViewLink: uploadData.webViewLink,
    webContentLink: uploadData.webContentLink,
  };
}

/**
 * High-level helper: Creates Assignment folder -> Student subfolder -> Uploads file
 */
export async function saveStudentSubmissionFile({
  assignmentCode = 'HW-GENERAL',
  assignmentTitle = 'Homework',
  studentName = 'Student',
  rollNumber = '',
  fileName,
  mimeType,
  buffer,
}) {
  // 1. Assignment Folder: e.g. "HW-0001 - Coordinate Geometry"
  const cleanCode = (assignmentCode || 'HW').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanTitle = (assignmentTitle || 'Homework').replace(/[/\\?%*:|"<>]/g, '_').slice(0, 35);
  const assignmentFolderName = `${cleanCode} - ${cleanTitle}`.trim();
  const assignmentFolderId = await findOrCreateFolder(assignmentFolderName, ROOT_FOLDER_ID);

  // 2. Student Folder: e.g. "Atif Munshi (Roll 01)"
  const cleanStudentName = (studentName || 'Student').replace(/[/\\?%*:|"<>]/g, '_').trim();
  const rollSuffix = rollNumber ? ` (Roll ${rollNumber})` : '';
  const studentFolderName = `${cleanStudentName}${rollSuffix}`.trim();
  const studentFolderId = await findOrCreateFolder(studentFolderName, assignmentFolderId);

  // 3. Upload File into student folder
  const cleanFileName = (fileName || `submission_${Date.now()}.pdf`).replace(/[/\\?%*:|"<>]/g, '_');
  const uploaded = await uploadFileToDrive({
    fileName: cleanFileName,
    mimeType,
    buffer,
    parentFolderId: studentFolderId,
  });

  return {
    ...uploaded,
    assignmentFolderName,
    studentFolderName,
    assignmentFolderId,
    studentFolderId,
  };
}

/**
 * High-level helper: Creates Study Materials folder -> Class Level folder -> Uploads material file
 */
export async function saveStudyMaterialFile({
  title = 'Study Material',
  classLevel = 'Class 10',
  category = 'Study Material',
  chapter = '',
  fileName,
  mimeType,
  buffer,
}) {
  // 1. Root Materials Folder
  const rootMaterialsFolderId = await findOrCreateFolder('📚 Study Materials & Notes', ROOT_FOLDER_ID);

  // 2. Class Level Folder: e.g. \"Class 10\"
  const cleanClass = (classLevel || 'General').replace(/[/\\?%*:|\"<>]/g, '_').trim();
  const classFolderId = await findOrCreateFolder(cleanClass, rootMaterialsFolderId);

  // 3. Optional Chapter Folder: e.g. \"Trigonometry\"
  let targetFolderId = classFolderId;
  if (chapter && chapter.trim()) {
    const cleanChapter = chapter.replace(/[/\\?%*:|\"<>]/g, '_').trim().slice(0, 40);
    targetFolderId = await findOrCreateFolder(cleanChapter, classFolderId);
  }

  // 4. Upload File
  const cleanFileName = (fileName || `${title}.pdf`).replace(/[/\\?%*:|\"<>]/g, '_');
  const uploaded = await uploadFileToDrive({
    fileName: cleanFileName,
    mimeType: mimeType || 'application/pdf',
    buffer,
    parentFolderId: targetFolderId,
    isPublic: true,
  });

  return {
    ...uploaded,
    classLevel,
    chapter,
    targetFolderId,
  };
}

/**
 * High-level helper: Creates Exam Papers folder -> Class Level folder -> Uploads exam paper
 */
export async function saveExamPaperFile({
  title = 'Examination Paper',
  paperCode = 'EXAM',
  academicClass = 'Class 10',
  fileName,
  mimeType,
  buffer,
}) {
  // 1. Root Exam Papers Folder
  const rootExamsFolderId = await findOrCreateFolder('📝 Exam Papers & Answer Keys', ROOT_FOLDER_ID);

  // 2. Class Level Folder: e.g. "Class 10"
  const cleanClass = (academicClass || 'General').replace(/[/\\?%*:|"<>]/g, '_').trim();
  const classFolderId = await findOrCreateFolder(cleanClass, rootExamsFolderId);

  // 3. Upload File
  const cleanCode = (paperCode || 'EXAM').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanTitle = (title || 'QuestionPaper').replace(/[/\\?%*:|"<>]/g, '_').slice(0, 35);
  const cleanFileName = (fileName || `${cleanCode}_${cleanTitle}.pdf`).replace(/[/\\?%*:|"<>]/g, '_');

  const uploaded = await uploadFileToDrive({
    fileName: cleanFileName,
    mimeType: mimeType || 'application/pdf',
    buffer,
    parentFolderId: classFolderId,
  });

  return {
    ...uploaded,
    paperCode,
    academicClass,
    classFolderId,
  };
}

/**
 * High-level helper: Creates Student Doubts folder -> Class Level folder -> Student folder -> Uploads doubt attachment/photo
 */
export async function saveDoubtAttachmentFile({
  studentName = 'Student',
  className = 'Class 10',
  rollNumber = '',
  topic = 'General Doubt',
  fileName,
  mimeType,
  buffer,
}) {
  // 1. Root Student Doubts Folder
  const rootDoubtsFolderId = await findOrCreateFolder('❓ Student Doubts', ROOT_FOLDER_ID);

  // 2. Class Level Folder: e.g. "Class 10"
  const cleanClass = (className || 'General').replace(/[/\\?%*:|"<>]/g, '_').trim();
  const classFolderId = await findOrCreateFolder(cleanClass, rootDoubtsFolderId);

  // 3. Student Folder: e.g. "Roll-12_Rahim" or "Rahim"
  const studentFolder = rollNumber ? `Roll-${rollNumber}_${studentName}` : studentName;
  const cleanStudentFolder = studentFolder.replace(/[/\\?%*:|"<>]/g, '_').trim();
  const studentFolderId = await findOrCreateFolder(cleanStudentFolder, classFolderId);

  // 4. Upload File
  const cleanTopic = (topic || 'Doubt').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 25);
  const ext = fileName && fileName.includes('.') ? path.extname(fileName) : (mimeType && mimeType.includes('png') ? '.png' : '.jpg');
  const cleanFileName = (fileName || `${cleanTopic}_${Date.now()}${ext}`).replace(/[/\\?%*:|"<>]/g, '_');

  const uploaded = await uploadFileToDrive({
    fileName: cleanFileName,
    mimeType: mimeType || 'image/jpeg',
    buffer,
    parentFolderId: studentFolderId,
  });

  return {
    ...uploaded,
    studentName,
    className,
    rollNumber,
    studentFolderId,
  };
}
