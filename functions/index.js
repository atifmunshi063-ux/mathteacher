const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

// Helper to get server-configured teacher code
function getTeacherAccessCode() {
  return (
    process.env.TEACHER_ACCESS_CODE ||
    process.env.TEACHER_INVITE_CODE ||
    functions.config()?.teacher?.code ||
    'HYPER'
  ).trim();
}

// 1. Verify Access Code (Callable Function)
// Server-side verification: No secrets are exposed to the client bundle.
exports.verifyAccessCode = functions.https.onCall((data, context) => {
  const code = (data?.code || '').trim();
  const serverCode = getTeacherAccessCode();
  
  if (!serverCode) {
    throw new functions.https.HttpsError(
      'failed-precondition', 
      'Server configuration error: TEACHER_ACCESS_CODE is not configured on the server.'
    );
  }

  if (code && code.toUpperCase() === serverCode.toUpperCase()) {
    return { success: true };
  } else {
    throw new functions.https.HttpsError(
      'permission-denied', 
      'Invalid teacher access code'
    );
  }
});

// 2. Set Teacher Claim
// Server-side role assignment: Verifies code and assigns teacher role via Firebase Admin.
// Clients cannot write role='teacher' in Firestore directly due to security rules.
exports.setTeacherClaim = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be authenticated');
  }

  const code = (data?.code || '').trim();
  const serverCode = getTeacherAccessCode();

  if (!serverCode) {
    throw new functions.https.HttpsError(
      'failed-precondition', 
      'Server configuration error: TEACHER_ACCESS_CODE is not configured on the server.'
    );
  }

  if (!code || code.toUpperCase() !== serverCode.toUpperCase()) {
    throw new functions.https.HttpsError('permission-denied', 'Invalid access code for educator role assignment');
  }

  try {
    const userRecord = await admin.auth().getUser(context.auth.uid);
    const teacherName = (data?.name || userRecord.displayName || 'Educator').trim();
    const teacherEmail = (userRecord.email || '').toLowerCase().trim();

    // 1. Set custom user claims in Firebase Auth token
    await admin.auth().setCustomUserClaims(context.auth.uid, { role: 'teacher' });

    // 2. Set full teacher profile in Firestore document via Admin SDK
    await admin.firestore().collection('users').doc(context.auth.uid).set({
      uid: context.auth.uid,
      name: teacherName,
      email: teacherEmail,
      role: 'teacher',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    return { success: true, message: 'Teacher role verified and assigned successfully' };
  } catch (error) {
    console.error('Error assigning teacher role:', error);
    throw new functions.https.HttpsError('internal', 'Failed to assign teacher role');
  }
});
