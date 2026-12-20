import { db as firestore } from './firebaseAdmin.js';
import { randomUUID } from 'crypto';

/**
 * Generic query helper for a collection with optional where filters, sorting, and bounded pagination.
 * @param {string} collection 
 * @param {Array<[string, string, any]>} filters - array of [field, op, value]
 * @param {string} [orderByField]
 * @param {'asc'|'desc'} [orderDirection='desc']
 * @param {{ limit?: number, startAfterDocId?: string }} [options]
 */
export async function queryCollection(collection, filters = [], orderByField = null, orderDirection = 'desc', options = {}) {
  let baseQuery = firestore.collection(collection);
  for (const [field, op, val] of filters) {
    if (val !== undefined && val !== null) {
      baseQuery = baseQuery.where(field, op, val);
    }
  }

  const maxLimit = options?.limit ? Math.min(Math.max(1, Number(options.limit) || 100), 1000) : null;
  let startAfterSnap = null;
  if (options?.startAfterDocId) {
    const cursorDoc = await firestore.collection(collection).doc(String(options.startAfterDocId)).get();
    if (cursorDoc.exists) {
      startAfterSnap = cursorDoc;
    }
  }

  if (orderByField) {
    try {
      let orderedQuery = baseQuery.orderBy(orderByField, orderDirection);
      if (startAfterSnap) orderedQuery = orderedQuery.startAfter(startAfterSnap);
      if (maxLimit) orderedQuery = orderedQuery.limit(maxLimit);
      const snap = await orderedQuery.get();
      return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (err) {
      const isIndexError = err.code === 9 || 
        (err.message && (err.message.includes('requires an index') || err.message.includes('FAILED_PRECONDITION')));
      if (isIndexError) {
        console.warn(`⚠️ Firestore missing composite index for collection "${collection}" (orderBy: ${orderByField} ${orderDirection}). Performing safe in-memory sorting fallback.`);
        let fallbackQuery = baseQuery;
        if (maxLimit) fallbackQuery = fallbackQuery.limit(maxLimit);
        const fallbackSnap = await fallbackQuery.get();
        const results = fallbackSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        return results.sort((a, b) => {
          const valA = a[orderByField];
          const valB = b[orderByField];
          if (valA === valB) return 0;
          if (valA === undefined || valA === null) return orderDirection === 'desc' ? 1 : -1;
          if (valB === undefined || valB === null) return orderDirection === 'desc' ? -1 : 1;
          if (typeof valA === 'number' && typeof valB === 'number') {
            return orderDirection === 'desc' ? valB - valA : valA - valB;
          }
          const cmp = String(valA).localeCompare(String(valB));
          return orderDirection === 'desc' ? -cmp : cmp;
        });
      }
      throw err;
    }
  }

  if (startAfterSnap) baseQuery = baseQuery.startAfter(startAfterSnap);
  if (maxLimit) baseQuery = baseQuery.limit(maxLimit);
  const snap = await baseQuery.get();
  return snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getDocById(collection, id) {
  if (!id) return null;
  const doc = await firestore.collection(collection).doc(String(id)).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() };
}

export async function setDocById(collection, id, data, merge = true) {
  const docId = String(id || `${collection.slice(0, 4)}_${randomUUID()}`);
  await firestore.collection(collection).doc(docId).set(data, { merge });
  return { id: docId, ...data };
}

export async function updateDocById(collection, id, data) {
  await firestore.collection(collection).doc(String(id)).update(data);
  return { id, ...data };
}

export async function deleteDocById(collection, id) {
  await firestore.collection(collection).doc(String(id)).delete();
  return { success: true, id };
}

// ==========================================
// USERS & AUTH
// ==========================================
export async function getUserByEmail(email) {
  if (!email) return null;
  const snap = await firestore.collection('users')
    .where('email', '==', email.toLowerCase().trim())
    .limit(1)
    .get();
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return { id: doc.id, ...doc.data() };
}

// ==========================================
// STUDENTS & DIRECTORY
// ==========================================
export async function linkStudentByEmail(user) {
  if (user.role !== 'STUDENT') return null;
  if (user.student_id) return user.student_id;

  const email = (user.email || '').toLowerCase().trim();
  if (email) {
    const snap = await firestore.collection('students')
      .where('email', '==', email)
      .limit(1)
      .get();
    if (!snap.empty) {
      const existingStudent = snap.docs[0];
      await firestore.collection('users').doc(user.id).set({ student_id: existingStudent.id }, { merge: true });
      return existingStudent.id;
    }
  }

  // Auto-provision student entry in Firestore
  const newStudentId = `std_${randomUUID()}`;
  const autoRoll = `MEC-${Date.now().toString().slice(-4)}`;
  const studentData = {
    id: newStudentId,
    name: user.name || 'Student',
    roll_number: autoRoll,
    email: email,
    phone: '',
    parent_phone: '',
    batch_id: 'batch_general',
    status: 'active',
    joined_date: new Date().toISOString().split('T')[0],
    teacher_id: null
  };

  await firestore.collection('students').doc(newStudentId).set(studentData);
  await firestore.collection('users').doc(user.id).set({ student_id: newStudentId }, { merge: true });
  return newStudentId;
}

// ==========================================
// ATTENDANCE BULK OPERATIONS
// ==========================================
export async function saveBulkAttendance(records, teacherId) {
  const savedRecords = [];
  // Respect Firestore batch limit of 500 operations per write batch
  const CHUNK_SIZE = 450;
  for (let i = 0; i < records.length; i += CHUNK_SIZE) {
    const chunk = records.slice(i, i + CHUNK_SIZE);
    const batch = firestore.batch();
    for (const rec of chunk) {
      const id = rec.id || `att_${rec.student_id}_${rec.batch_id || 'general'}_${rec.date}`;
      const docRef = firestore.collection('attendance').doc(id);
      const data = {
        id,
        student_id: rec.student_id,
        batch_id: rec.batch_id,
        date: rec.date,
        status: rec.status || 'present',
        remarks: rec.remarks || '',
        teacher_id: teacherId || null,
        updated_at: new Date().toISOString()
      };
      batch.set(docRef, data, { merge: true });
      savedRecords.push(data);
    }
    await batch.commit();
  }
  return savedRecords;
}

// ==========================================
// JOIN REQUEST APPROVAL (TRANSACTIONAL & IDEMPOTENT)
// ==========================================
export async function approveJoinRequestTransaction(requestId, approvingUser, requestedStatus = 'approved') {
  return await firestore.runTransaction(async (transaction) => {
    // 1. ALL READS FIRST
    const reqRef = firestore.collection('join_requests').doc(requestId);
    const reqSnap = await transaction.get(reqRef);
    if (!reqSnap.exists) {
      throw { statusCode: 404, message: 'Join request not found' };
    }

    const joinReq = reqSnap.data();

    // Must be in pending state to be approved or rejected
    if (joinReq.status !== 'pending') {
      throw { statusCode: 400, message: `Request is not pending (currently: ${joinReq.status})` };
    }

    if (requestedStatus === 'rejected') {
      transaction.update(reqRef, {
        status: 'rejected',
        rejected_by: approvingUser.id,
        rejected_at: new Date().toISOString()
      });
      return { success: true, status: 'rejected' };
    }

    // Read batch
    const batchRef = firestore.collection('batches').doc(joinReq.batch_id);
    const batchSnap = await transaction.get(batchRef);
    if (!batchSnap.exists) {
      throw { statusCode: 404, message: 'Requested batch not found' };
    }
    const batchData = batchSnap.data();

    // Teacher authorization: teacher can only approve requests for their own batch
    const isAdmin = approvingUser.role === 'ADMIN';
    if (!isAdmin && batchData.teacher_id && batchData.teacher_id !== approvingUser.id) {
      throw { statusCode: 403, message: 'Unauthorized: You can only approve join requests for your own batches' };
    }

    // Read user if exists
    let userRef = null;
    let userSnap = null;
    if (joinReq.student_id) {
      userRef = firestore.collection('users').doc(joinReq.student_id);
      userSnap = await transaction.get(userRef);
    }

    // Read existing student if exists
    let studentRef = null;
    let existingStudent = null;
    if (joinReq.student_id) {
      const sSnap = await transaction.get(firestore.collection('students').doc(joinReq.student_id));
      if (sSnap.exists) {
        studentRef = sSnap.ref;
        existingStudent = sSnap.data();
      }
    }

    // Calculate max roll number in batch
    const studentsInBatchSnap = await firestore.collection('students')
      .where('batch_id', '==', batchData.id)
      .get();

    let maxRoll = 0;
    studentsInBatchSnap.forEach(doc => {
      const data = doc.data();
      const num = parseInt(data.roll_number || data.rollNumber, 10);
      if (!isNaN(num) && num > maxRoll) {
        maxRoll = num;
      }
    });
    const nextRollNumber = String(maxRoll + 1).padStart(2, '0');

    // 2. ALL WRITES AFTER READS
    let finalStudentId;
    let studentRecord;

    if (existingStudent && studentRef) {
      finalStudentId = existingStudent.id;
      studentRecord = {
        ...existingStudent,
        batch_id: batchData.id,
        batchId: batchData.id,
        batchName: batchData.name,
        roll_number: nextRollNumber,
        rollNumber: nextRollNumber,
        status: 'active',
        teacher_id: batchData.teacher_id || approvingUser.id,
        teacherId: batchData.teacher_id || approvingUser.id,
        phone: joinReq.phone || existingStudent.phone || ''
      };
      transaction.update(studentRef, studentRecord);
    } else {
      finalStudentId = `std_${randomUUID()}`;
      studentRef = firestore.collection('students').doc(finalStudentId);
      studentRecord = {
        id: finalStudentId,
        name: joinReq.student_name || 'Student',
        roll_number: nextRollNumber,
        rollNumber: nextRollNumber,
        email: joinReq.email || '',
        phone: joinReq.phone || '',
        parent_phone: joinReq.parent_phone || '',
        parentPhone: joinReq.parent_phone || '',
        batch_id: batchData.id,
        batchId: batchData.id,
        batchName: batchData.name,
        className: batchData.class_level || 'Class 10',
        status: 'active',
        joined_date: new Date().toISOString().split('T')[0],
        admissionDate: new Date().toISOString().split('T')[0],
        teacher_id: batchData.teacher_id || approvingUser.id,
        teacherId: batchData.teacher_id || approvingUser.id
      };
      transaction.set(studentRef, studentRecord);
    }

    if (userRef && userSnap && userSnap.exists) {
      transaction.update(userRef, { student_id: finalStudentId });
    }

    transaction.update(reqRef, {
      status: 'approved',
      student_id: finalStudentId,
      approved_by: approvingUser.id,
      approved_at: new Date().toISOString()
    });

    return {
      success: true,
      status: 'approved',
      student_id: finalStudentId,
      student: studentRecord,
      roll_number: nextRollNumber
    };
  });
}
