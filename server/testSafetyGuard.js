/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PRODUCTION_PROJECT_ID = 'math-teacher-85289';

/**
 * Safely extracts only `project_id` from a raw JSON or Base64-encoded service account string.
 * Never logs or returns private keys, client_email, or raw credential material.
 */
export function extractServiceAccountProjectId(rawCredential) {
  if (!rawCredential || typeof rawCredential !== 'string') return null;
  try {
    const trimmed = rawCredential.trim();
    const decoded = trimmed.startsWith('{')
      ? trimmed
      : Buffer.from(trimmed.replace(/\s+/g, ''), 'base64').toString('utf8');
    const parsed = JSON.parse(decoded);
    return typeof parsed?.project_id === 'string' && parsed.project_id.trim()
      ? parsed.project_id.trim()
      : null;
  } catch {
    return null;
  }
}

/**
 * Fail-closed validator for synthetic security & load tests.
 * No override flag is allowed to bypass production protection.
 */
export function validateTestProjectSafety({
  env = process.env,
  adminAppProjectId = null,
  serviceAccountProjectId = null,
} = {}) {
  const sources = [];

  const addSource = (name, value) => {
    if (typeof value === 'string' && value.trim()) {
      sources.push({ name, projectId: value.trim() });
    }
  };

  addSource('FIREBASE_PROJECT_ID', env.FIREBASE_PROJECT_ID);
  addSource('GCLOUD_PROJECT', env.GCLOUD_PROJECT);
  addSource('VITE_FIREBASE_PROJECT_ID', env.VITE_FIREBASE_PROJECT_ID);
  addSource('GOOGLE_SERVICE_ACCOUNT_KEY.project_id', serviceAccountProjectId ?? extractServiceAccountProjectId(env.GOOGLE_SERVICE_ACCOUNT_KEY));
  addSource('admin.app().options.projectId', adminAppProjectId);

  if (sources.length === 0) {
    return {
      allowed: false,
      code: 'MISSING_PROJECT_ID',
      reason: 'Could not determine active Firebase project ID. Failing closed.',
      projectId: null,
      sources,
    };
  }

  // Reject immediately if ANY source points at production
  const prodSource = sources.find((s) => s.projectId === PRODUCTION_PROJECT_ID);
  if (prodSource) {
    return {
      allowed: false,
      code: 'PRODUCTION_PROJECT_FORBIDDEN',
      reason: `Refused: ${prodSource.name} points to PRODUCTION project (${PRODUCTION_PROJECT_ID}).`,
      projectId: PRODUCTION_PROJECT_ID,
      sources,
    };
  }

  // Reject if any two configured sources disagree
  const uniqueIds = Array.from(new Set(sources.map((s) => s.projectId)));
  if (uniqueIds.length > 1) {
    return {
      allowed: false,
      code: 'CONFLICTING_PROJECT_IDS',
      reason: `Refused: conflicting Firebase project IDs detected (${sources.map((s) => `${s.name}=${s.projectId}`).join(', ')}).`,
      projectId: null,
      sources,
    };
  }

  return {
    allowed: true,
    code: 'SAFE_STAGING_PROJECT',
    reason: `Verified isolated non-production project: ${uniqueIds[0]}`,
    projectId: uniqueIds[0],
    sources,
  };
}

/**
 * Throws / exits if the active Firebase project is production, missing, or conflicting.
 */
export function assertSafeTestProject(options = {}) {
  const result = validateTestProjectSafety(options);
  if (!result.allowed) {
    console.error(`🛑 ${result.reason}`);
    process.exit(1);
  }
  console.log(`✅ Test safety guard passed: ${result.projectId}`);
  return result.projectId;
}
