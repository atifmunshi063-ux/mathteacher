import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import { db as firestore } from './firebaseAdmin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sqlitePath = path.resolve(__dirname, 'database.sqlite');

const sqliteDb = new sqlite3.Database(sqlitePath, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error('❌ Failed to open SQLite database for migration:', err.message);
    process.exit(1);
  }
});

const queryAll = (sql) => new Promise((resolve, reject) => {
  sqliteDb.all(sql, [], (err, rows) => {
    if (err) {
      if (err.message.includes('no such table')) {
        resolve([]);
      } else {
        reject(err);
      }
    } else {
      resolve(rows || []);
    }
  });
});

async function migrateCollection(collectionName, selectQuery, transformFn) {
  const rows = await queryAll(selectQuery);
  console.log(`📦 Migrating ${collectionName}: ${rows.length} records found...`);
  if (rows.length === 0) return { collectionName, count: 0 };

  const batchSize = 400;
  let batch = firestore.batch();
  let count = 0;
  let totalCommitted = 0;

  for (const row of rows) {
    const data = transformFn ? transformFn(row) : { ...row };
    const docId = String(data.id || row.id || `migrated_${count}`);
    const docRef = firestore.collection(collectionName).doc(docId);
    batch.set(docRef, data, { merge: true });
    count++;

    if (count % batchSize === 0) {
      await batch.commit();
      totalCommitted += count;
      batch = firestore.batch();
      console.log(`   ...committed ${totalCommitted} of ${rows.length} to ${collectionName}`);
      count = 0;
    }
  }

  if (count > 0) {
    await batch.commit();
    totalCommitted += count;
  }

  console.log(`✅ Successfully migrated ${totalCommitted} documents to Firestore '${collectionName}'`);
  return { collectionName, count: totalCommitted };
}

export async function runMigration() {
  console.log('======================================================');
  console.log('🚀 STARTING SQLITE TO CLOUD FIRESTORE MIGRATION');
  console.log('======================================================');

  try {
    const results = [];

    // 1. Users
    results.push(await migrateCollection('users', 'SELECT * FROM users', (r) => ({
      id: r.id,
      name: r.name || '',
      email: (r.email || '').toLowerCase().trim(),
      password_hash: r.password_hash || '',
      role: r.role || 'STUDENT',
      student_id: r.student_id || null,
      status: r.status || 'active',
      created_at: r.created_at || new Date().toISOString()
    })));

    // 2. Batches
    results.push(await migrateCollection('batches', 'SELECT * FROM batches', (r) => ({
      id: r.id,
      name: r.name || '',
      grade: r.grade || '',
      timing: r.timing || '',
      days: r.days || '',
      fee_amount: Number(r.fee_amount) || 0,
      max_students: Number(r.max_students) || 30,
      class_id: r.class_id || null,
      invite_code: r.invite_code || '',
      teacher_id: r.teacher_id || null,
      created_at: r.created_at || new Date().toISOString()
    })));

    // 3. Classes
    results.push(await migrateCollection('classes', 'SELECT * FROM classes', (r) => ({
      id: r.id,
      name: r.name || '',
      academic_class: r.academic_class || '',
      subject: r.subject || '',
      description: r.description || '',
      room: r.room || '',
      max_students: Number(r.max_students) || 30,
      status: r.status || 'active',
      color_theme: r.color_theme || '',
      teacher_id: r.teacher_id || null,
      created_at: r.created_at || new Date().toISOString()
    })));

    // 4. Students
    results.push(await migrateCollection('students', 'SELECT * FROM students', (r) => ({
      id: r.id,
      name: r.name || '',
      roll_number: r.roll_number || '',
      email: (r.email || '').toLowerCase().trim(),
      phone: r.phone || '',
      parent_phone: r.parent_phone || '',
      batch_id: r.batch_id || null,
      status: r.status || 'active',
      joined_date: r.joined_date || new Date().toISOString().split('T')[0],
      teacher_id: r.teacher_id || null
    })));

    // 5. Attendance
    results.push(await migrateCollection('attendance', 'SELECT * FROM attendance', (r) => ({
      id: r.id,
      student_id: r.student_id,
      batch_id: r.batch_id,
      date: r.date,
      status: r.status || 'present',
      remarks: r.remarks || '',
      teacher_id: r.teacher_id || null
    })));

    // 6. Fees
    results.push(await migrateCollection('fees', 'SELECT * FROM fees', (r) => ({
      id: r.id,
      student_id: r.student_id,
      amount: Number(r.amount) || 0,
      due_date: r.due_date || '',
      status: r.status || 'pending',
      payment_date: r.payment_date || null,
      payment_method: r.payment_method || '',
      remarks: r.remarks || '',
      teacher_id: r.teacher_id || null
    })));

    // 7. Exams
    results.push(await migrateCollection('exams', 'SELECT * FROM exams', (r) => ({
      id: r.id,
      title: r.title || '',
      batch_id: r.batch_id || '',
      date: r.date || '',
      total_marks: Number(r.total_marks) || 100,
      passing_marks: Number(r.passing_marks) || 40,
      description: r.description || '',
      teacher_id: r.teacher_id || null
    })));

    // 8. Exam Marks
    results.push(await migrateCollection('exam_marks', 'SELECT * FROM exam_marks', (r) => ({
      id: r.id,
      exam_id: r.exam_id,
      student_id: r.student_id,
      marks_obtained: Number(r.marks_obtained) || 0,
      remarks: r.remarks || '',
      teacher_id: r.teacher_id || null
    })));

    // 9. Assignments
    results.push(await migrateCollection('assignments', 'SELECT * FROM assignments', (r) => ({
      id: r.id,
      title: r.title || '',
      description: r.description || '',
      batch_id: r.batch_id || '',
      due_date: r.due_date || '',
      total_marks: Number(r.total_marks) || 100,
      teacher_id: r.teacher_id || null
    })));

    // 10. Notices
    results.push(await migrateCollection('notices', 'SELECT * FROM notices', (r) => ({
      id: r.id,
      title: r.title || '',
      content: r.content || '',
      target_audience: r.target_audience || 'ALL',
      created_at: r.created_at || new Date().toISOString(),
      teacher_id: r.teacher_id || null
    })));

    // 11. Doubts
    results.push(await migrateCollection('doubts', 'SELECT * FROM doubts', (r) => ({
      id: r.id,
      student_id: r.student_id,
      title: r.title || '',
      description: r.description || '',
      status: r.status || 'open',
      answer: r.answer || '',
      answered_by: r.answered_by || null,
      created_at: r.created_at || new Date().toISOString(),
      teacher_id: r.teacher_id || null
    })));

    // 12. Question Bank
    results.push(await migrateCollection('question_bank', 'SELECT * FROM question_bank', (r) => ({
      id: r.id,
      question: r.question || '',
      type: r.type || 'multiple_choice',
      difficulty: r.difficulty || 'medium',
      classLevel: r.classLevel || '',
      chapter: r.chapter || '',
      topic: r.topic || '',
      solution: r.solution || '',
      hint: r.hint || '',
      formula: r.formula || '',
      options: r.options ? JSON.parse(r.options) : [],
      correctOptionIndex: Number(r.correctOptionIndex) || 0,
      usageCount: Number(r.usageCount) || 0,
      tags: r.tags ? JSON.parse(r.tags) : [],
      teacher_id: r.teacher_id || null
    })));

    // 13. Syllabus Chapters & Topics
    results.push(await migrateCollection('syllabus_chapters', 'SELECT * FROM syllabus_chapters', (r) => ({
      id: r.id,
      name: r.name || '',
      classLevel: r.classLevel || '',
      chapter_order: Number(r.chapter_order) || 1,
      targetCompletionDate: r.targetCompletionDate || '',
      teacher_id: r.teacher_id || null
    })));

    results.push(await migrateCollection('syllabus_topics', 'SELECT * FROM syllabus_topics', (r) => ({
      id: r.id,
      chapter_id: r.chapter_id,
      name: r.name || '',
      status: r.status || 'not-started',
      weightage: Number(r.weightage) || 1,
      completedDate: r.completedDate || null,
      teacher_id: r.teacher_id || null
    })));

    // 14. Documents
    results.push(await migrateCollection('documents', 'SELECT * FROM documents', (r) => ({
      id: r.id,
      title: r.title || '',
      type: r.type || 'pdf',
      classLevel: r.classLevel || '',
      category: r.category || 'notes',
      url: r.url || '',
      fileSize: r.fileSize || '',
      description: r.description || '',
      tags: r.tags ? JSON.parse(r.tags) : [],
      uploadedAt: r.uploadedAt || new Date().toISOString(),
      teacher_id: r.teacher_id || null
    })));

    // 15. Join Requests
    results.push(await migrateCollection('join_requests', 'SELECT * FROM join_requests', (r) => ({
      id: r.id,
      student_id: r.student_id,
      student_name: r.student_name || '',
      phone: r.phone || '',
      batch_id: r.batch_id,
      invite_code: r.invite_code || '',
      status: r.status || 'pending',
      created_at: r.created_at || new Date().toISOString()
    })));

    console.log('\n======================================================');
    console.log('🎉 MIGRATION SUMMARY:');
    let totalAll = 0;
    for (const res of results) {
      console.log(`   • ${res.collectionName.padEnd(20)}: ${res.count} documents`);
      totalAll += res.count;
    }
    console.log(`TOTAL MIGRATED: ${totalAll} documents across ${results.length} collections.`);
    console.log('======================================================\n');
  } catch (err) {
    console.error('❌ Migration failed with error:', err);
    throw err;
  } finally {
    sqliteDb.close();
  }
}

if (process.argv[1] && process.argv[1].endsWith('migrateSqliteToFirestore.js')) {
  runMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
