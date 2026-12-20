/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  initializeTestEnvironment,
  assertFails,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const DEMO_PROJECT_ID = 'demo-mathteacher-rules';
const ROOT = process.cwd();
const firebaseJsonPath = path.join(ROOT, 'firebase.json');

// 1. Fail immediately if firebase.json or configured rules file is missing
if (!fs.existsSync(firebaseJsonPath)) {
  console.error('❌ Missing firebase.json at repository root.');
  process.exit(1);
}
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseJsonPath, 'utf8'));
const rulesRelPath = firebaseConfig?.firestore?.rules;
if (!rulesRelPath) {
  console.error('❌ firebase.json does not specify firestore.rules path.');
  process.exit(1);
}
const rulesAbsPath = path.resolve(ROOT, rulesRelPath);
if (!fs.existsSync(rulesAbsPath)) {
  console.error(`❌ Configured Firestore rules file not found: ${rulesAbsPath}`);
  process.exit(1);
}
const rulesContent = fs.readFileSync(rulesAbsPath, 'utf8');
if (!rulesContent.trim()) {
  console.error(`❌ Firestore rules file is empty: ${rulesAbsPath}`);
  process.exit(1);
}

// Guard against accidentally targeting production
if (DEMO_PROJECT_ID === 'math-teacher-85289') {
  console.error('🛑 Refused to run rules tests against production project.');
  process.exit(1);
}

let passed = 0;
const expectDenied = async (label, promise) => {
  await assertFails(promise);
  passed += 1;
  console.log(`  ✅ PASS (denied): ${label}`);
};

async function run() {
  console.log('======================================================');
  console.log('🛡️  FIRESTORE SECURITY RULES EMULATOR TEST SUITE');
  console.log(`   Project ID : ${DEMO_PROJECT_ID} (local emulator only)`);
  console.log(`   Rules file : ${rulesAbsPath}`);
  console.log('======================================================\n');

  const testEnv = await initializeTestEnvironment({
    projectId: DEMO_PROJECT_ID,
    firestore: {
      rules: rulesContent,
    },
  });

  try {
    // Seed representative documents using rules-disabled setup context
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const adminDb = ctx.firestore();
      await setDoc(doc(adminDb, 'students', 'std_a'), { name: 'Student A', batch_id: 'b1' });
      await setDoc(doc(adminDb, 'students', 'std_b'), { name: 'Student B', batch_id: 'b1' });
      await setDoc(doc(adminDb, 'exams', 'exam_1'), { title: 'Mock Exam', status: 'published', entryPin: '4821' });
      await setDoc(doc(adminDb, 'exams/exam_1/sessions', 'std_a'), { studentId: 'std_a', status: 'in_exam', answers: { q1: 'a' } });
      await setDoc(doc(adminDb, 'exams/exam_1/sessions', 'std_b'), { studentId: 'std_b', status: 'in_exam', answers: { q1: 'b' } });
      await setDoc(doc(adminDb, 'exam_marks', 'mark_1'), { exam_id: 'exam_1', student_id: 'std_a', marks_obtained: 85 });
      await setDoc(doc(adminDb, 'attendance', 'att_1'), { student_id: 'std_a', date: '2026-12-20', status: 'present' });
      await setDoc(doc(adminDb, 'fees', 'fee_1'), { student_id: 'std_a', amount: 1500, status: 'paid' });
      await setDoc(doc(adminDb, 'assignments', 'hw_1'), { title: 'HW 1', batch_id: 'b1' });
      await setDoc(doc(adminDb, 'assignment_submissions', 'sub_1'), { assignment_id: 'hw_1', student_id: 'std_a' });
      await setDoc(doc(adminDb, 'exam_pin_attempts', 'pin_hash_1'), { count: 3, expiresAtMs: Date.now() + 60000 });
      await setDoc(doc(adminDb, 'users', 'u_admin'), { role: 'ADMIN', email: 'admin@example.test' });
    });

    const unauthDb = testEnv.unauthenticatedContext().firestore();
    const studentADb = testEnv.authenticatedContext('uid_std_a', { role: 'STUDENT', student_id: 'std_a' }).firestore();
    const teacherDb = testEnv.authenticatedContext('uid_teacher_1', { role: 'TEACHER' }).firestore();
    const adminDb = testEnv.authenticatedContext('uid_admin_1', { role: 'ADMIN' }).firestore();

    console.log('[1] Unauthenticated Direct Client Access');
    await expectDenied('unauth read students/std_a', getDoc(doc(unauthDb, 'students', 'std_a')));
    await expectDenied('unauth write students/std_a', setDoc(doc(unauthDb, 'students', 'std_a'), { hacked: true }));
    await expectDenied('unauth read exams/exam_1', getDoc(doc(unauthDb, 'exams', 'exam_1')));
    await expectDenied('unauth read exam session', getDoc(doc(unauthDb, 'exams/exam_1/sessions', 'std_a')));

    console.log('\n[2] Authenticated Student Direct Client Access & Cross-Student Isolation');
    await expectDenied('student A read own student doc', getDoc(doc(studentADb, 'students', 'std_a')));
    await expectDenied('student A read student B doc', getDoc(doc(studentADb, 'students', 'std_b')));
    await expectDenied('student A read own exam session', getDoc(doc(studentADb, 'exams/exam_1/sessions', 'std_a')));
    await expectDenied('student A read student B exam session', getDoc(doc(studentADb, 'exams/exam_1/sessions', 'std_b')));
    await expectDenied('student A write own exam session directly', setDoc(doc(studentADb, 'exams/exam_1/sessions', 'std_a'), { status: 'in_exam' }));
    await expectDenied('student A modify student B exam session', updateDoc(doc(studentADb, 'exams/exam_1/sessions', 'std_b'), { status: 'completed' }));
    await expectDenied('student A read exam PIN/answers doc', getDoc(doc(studentADb, 'exams', 'exam_1')));
    await expectDenied('student A modify exam marks', updateDoc(doc(studentADb, 'exam_marks', 'mark_1'), { marks_obtained: 100 }));
    await expectDenied('student A read attendance', getDoc(doc(studentADb, 'attendance', 'att_1')));
    await expectDenied('student A read homework submission', getDoc(doc(studentADb, 'assignment_submissions', 'sub_1')));
    await expectDenied('student A read fees', getDoc(doc(studentADb, 'fees', 'fee_1')));
    await expectDenied('student A read/clear PIN attempt counter', deleteDoc(doc(studentADb, 'exam_pin_attempts', 'pin_hash_1')));

    console.log('\n[3] Authenticated Teacher Direct Client Access (Must Use Backend API)');
    await expectDenied('teacher read exams/exam_1 directly', getDoc(doc(teacherDb, 'exams', 'exam_1')));
    await expectDenied('teacher write exams/exam_1 directly', updateDoc(doc(teacherDb, 'exams', 'exam_1'), { title: 'Changed' }));
    await expectDenied('teacher read students directly', getDoc(doc(teacherDb, 'students', 'std_a')));
    await expectDenied('teacher write attendance directly', setDoc(doc(teacherDb, 'attendance', 'att_2'), { status: 'present' }));

    console.log('\n[4] Authenticated Admin Direct Client Access (Must Use Backend API)');
    await expectDenied('admin read users directly', getDoc(doc(adminDb, 'users', 'u_admin')));
    await expectDenied('admin write exams directly', updateDoc(doc(adminDb, 'exams', 'exam_1'), { status: 'draft' }));
    await expectDenied('admin delete exam_pin_attempts directly', deleteDoc(doc(adminDb, 'exam_pin_attempts', 'pin_hash_1')));

    assert.ok(passed > 0, 'Rules test suite must run at least one assertion.');
    console.log('\n======================================================');
    console.log(`SUMMARY: ${passed} PASSED, 0 FAILED (deny-all policy verified)`);
    console.log('======================================================');
  } finally {
    await testEnv.cleanup();
  }
}

run().catch((err) => {
  console.error('❌ Firestore rules emulator test failed:', err);
  process.exit(1);
});
