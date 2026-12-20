/**
 * Automated Security & Access Control Test Suite
 * Tests for:
 * 1. Unauthenticated access prevention (401)
 * 2. Role escalation prevention (forced STUDENT role on public registration)
 * 3. Cross-student data isolation (Student A cannot access Student B's profile, fees, attendance, marks)
 * 4. Unauthorized teacher access prevention (Teacher 2 cannot modify Teacher 1's batches)
 * 5. Parent verified gateway authentication and child data access
 * 6. Admin teacher provisioning
 */

import http from 'http';
import jwt from 'jsonwebtoken';
import { spawn } from 'child_process';
import { getDocById } from './firestoreService.js';
import adminApp from './firebaseAdmin.js';
import { assertSafeTestProject } from './testSafetyGuard.js';

const PORT = 3001;
const HOST = '127.0.0.1';
let spawnedServer = null;

async function ensureServerRunning() {
  const isUp = await new Promise((resolve) => {
    const req = http.get(`http://${HOST}:${PORT}/api/health`, (res) => {
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });

  if (!isUp) {
    console.log('⚡ Starting Express test server on port 3001...');
    spawnedServer = spawn('node', ['server/index.js'], {
      cwd: process.cwd(),
      stdio: 'pipe',
      env: { ...process.env, PORT: '3001' },
    });
    // Wait until port is ready
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const healthy = await new Promise((resolve) => {
        const req = http.get(`http://${HOST}:${PORT}/api/health`, (res) => {
          resolve(res.statusCode === 200);
        });
        req.on('error', () => resolve(false));
      });
      if (healthy) {
        console.log('✅ Server online and responding to /api/health');
        break;
      }
    }
  }
}

// Helper for HTTP requests
function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const payload = body ? JSON.stringify(body) : null;
    if (payload) {
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    const req = http.request(
      {
        host: HOST,
        port: PORT,
        path: `/api${path}`,
        method,
        headers,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch {
            parsed = data;
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );

    req.on('error', (err) => reject(err));
    if (payload) req.write(payload);
    req.end();
  });
}

// Test Runner
async function runTests() {
  await ensureServerRunning();

  // Fail-closed safety guard: verifies env vars, service-account project_id, AND initialized Admin SDK projectId
// No bypass override flag is permitted for synthetic security tests.
assertSafeTestProject({
  adminAppProjectId: adminApp?.options?.projectId ?? null,
});

console.log('\n======================================================');
  console.log('🔒 RUNNING MEC SECURITY AUDIT & RBAC TEST SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. UNAUTHENTICATED ACCESS PREVENTION
    console.log('[TEST GROUP 1] Unauthenticated Access Prevention');
    const unauthStudents = await request('GET', '/students');
    assert(unauthStudents.status === 401, 'GET /api/students without token rejected with 401');

    const unauthAttendance = await request('GET', '/attendance');
    assert(unauthAttendance.status === 401, 'GET /api/attendance without token rejected with 401');

    const unauthFees = await request('GET', '/fees');
    assert(unauthFees.status === 401, 'GET /api/fees without token rejected with 401');

    const unauthExams = await request('GET', '/exams');
    assert(unauthExams.status === 401, 'GET /api/exams without token rejected with 401');

    const unauthBatches = await request('GET', '/batches');
    assert(unauthBatches.status === 401, 'GET /api/batches without token rejected with 401');

    const unauthUploadMaterial = await request('POST', '/documents/upload-material', { fileData: 'abc' });
    assert(unauthUploadMaterial.status === 401, 'POST /api/documents/upload-material without token rejected with 401');

    const unauthUploadPaper = await request('POST', '/exams/upload-paper', { fileData: 'abc' });
    assert(unauthUploadPaper.status === 401, 'POST /api/exams/upload-paper without token rejected with 401');

    const unauthUploadAttachment = await request('POST', '/doubts/upload-attachment', { fileData: 'abc' });
    assert(unauthUploadAttachment.status === 401, 'POST /api/doubts/upload-attachment without token rejected with 401');

    // 2. ROLE ESCALATION PREVENTION
    console.log('\n[TEST GROUP 2] Role Escalation Prevention');
    const hackerEmail = `hacker_${Date.now()}@test.com`;
    const escalateTeacher = await request('POST', '/auth/register', {
      name: 'Malicious Actor',
      email: hackerEmail,
      password: 'HackerPassword123!',
      role: 'TEACHER', // Attempting to self-grant Teacher role
      invite_code: 'HYPER',
    });

    assert(escalateTeacher.status === 201, 'Registration succeeded');
    assert(escalateTeacher.body.user.role === 'STUDENT', 'Server forced role to STUDENT, ignored role: TEACHER');

    const hackerAdminEmail = `hackeradmin_${Date.now()}@test.com`;
    const escalateAdmin = await request('POST', '/auth/register', {
      name: 'Malicious Admin Wannabe',
      email: hackerAdminEmail,
      password: 'HackerPassword123!',
      role: 'ADMIN', // Attempting to self-grant Admin role
    });

    assert(escalateAdmin.status === 201, 'Admin escalation attempt registered');
    assert(escalateAdmin.body.user.role === 'STUDENT', 'Server forced role to STUDENT, ignored role: ADMIN');

    const studentToken = escalateTeacher.body.token;

    // Student trying to perform teacher actions (e.g., create batch or exam)
    const unauthorizedBatch = await request(
      'POST',
      '/batches',
      { name: 'Unauthorized Batch' },
      studentToken
    );
    assert(unauthorizedBatch.status === 403, 'Student cannot create batch (403 Forbidden)');

    const unauthorizedExam = await request(
      'POST',
      '/exams',
      { title: 'Fake Exam', batch_id: 'batch_general' },
      studentToken
    );
    assert(unauthorizedExam.status === 403, 'Student cannot create exam (403 Forbidden)');

    const unauthorizedMaterial = await request(
      'POST',
      '/documents/upload-material',
      { fileData: 'abc', title: 'Hacked Material' },
      studentToken
    );
    assert(unauthorizedMaterial.status === 403, 'Student cannot upload study material (403 Forbidden)');

    const unauthorizedPaper = await request(
      'POST',
      '/exams/upload-paper',
      { fileData: 'abc', title: 'Hacked Paper' },
      studentToken
    );
    assert(unauthorizedPaper.status === 403, 'Student cannot upload exam question paper (403 Forbidden)');

    // 3. ADMIN PROVISIONING WORKFLOW
    console.log('\n[TEST GROUP 3] Administrator Teacher Provisioning');
    // Login as Admin
    const adminLogin = await request('POST', '/auth/login', {
      email: 'admin@mathteacher.app',
      password: 'Admin@MEC2026!',
    });
    assert(adminLogin.status === 200, 'Admin successfully authenticated');
    assert(adminLogin.body.user.role === 'ADMIN', 'Admin verified with ADMIN role');
    const adminToken = adminLogin.body.token;

    // Student cannot access admin teacher provisioning
    const studentCreateTeacher = await request(
      'POST',
      '/admin/teachers',
      { name: 'Fake Teacher', email: 'faketeacher@test.com', password: 'Password123!' },
      studentToken
    );
    assert(studentCreateTeacher.status === 403, 'Student cannot provision teacher via /api/admin/teachers (403)');

    // Admin provisions legitimate teacher
    const newTeacherEmail = `teacher_${Date.now()}@mec.edu`;
    const adminCreateTeacher = await request(
      'POST',
      '/admin/teachers',
      {
        name: 'Prof. Subhadeep Roy',
        email: newTeacherEmail,
        password: 'TeacherPassword123!',
      },
      adminToken
    );
    assert(adminCreateTeacher.status === 201, 'Admin successfully provisioned new teacher account');
    assert(adminCreateTeacher.body.teacher.role === 'TEACHER', 'Provisioned teacher has TEACHER role');

    // New teacher logs in
    const teacherLogin = await request('POST', '/auth/login', {
      email: newTeacherEmail,
      password: 'TeacherPassword123!',
    });
    assert(teacherLogin.status === 200, 'Provisioned teacher successfully logged in');
    assert(teacherLogin.body.user.role === 'TEACHER', 'Logged in user has verified TEACHER role');
    const teacher1Token = teacherLogin.body.token;

    // 4. CROSS-STUDENT DATA ISOLATION
    console.log('\n[TEST GROUP 4] Cross-Student Data Isolation');
    const testId = Date.now();
    const s1Name = `Souvik_${testId}`;
    const s1Roll = `MEC-S1-${testId}`;
    const s2Name = `Priyanka_${testId}`;
    const s2Roll = `MEC-S2-${testId}`;

    // Teacher creates two students with records
    const student1Data = await request(
      'POST',
      '/students',
      {
        name: s1Name,
        roll_number: s1Roll,
        email: `souvik_${testId}@student.mec`,
        parent_phone: '9830123456',
        status: 'active',
      },
      teacher1Token
    );
    const student1 = student1Data.body;

    const student2Data = await request(
      'POST',
      '/students',
      {
        name: s2Name,
        roll_number: s2Roll,
        email: `priyanka_${testId}@student.mec`,
        parent_phone: '9830987654',
        status: 'active',
      },
      teacher1Token
    );
    const student2 = student2Data.body;

    // Student 1 registers and logs in
    const s1Register = await request('POST', '/auth/register', {
      name: s1Name,
      email: student1.email,
      password: 'StudentPassword123!',
    });
    const s1Token = s1Register.body.token;

    // Student 1 queries /api/students
    const s1StudentsView = await request('GET', '/students', null, s1Token);
    assert(s1StudentsView.status === 200, 'Student 1 can query /api/students');
    assert(
      s1StudentsView.body.length === 1 && s1StudentsView.body[0].id === student1.id,
      'Student 1 only receives their own record, cannot see Student 2'
    );

    // Record fee for Student 2
    await request(
      'POST',
      '/fees/record',
      {
        student_id: student2.id,
        amount_due: 1500,
        amount_paid: 1500,
        month: 'October 2026',
      },
      teacher1Token
    );

    // Student 1 tries to view Student 2's fees
    const s1FeesView = await request('GET', `/fees?student_id=${student2.id}`, null, s1Token);
    assert(
      s1FeesView.body.length === 0 || s1FeesView.body.every((f) => f.student_id === student1.id),
      'Student 1 cannot view Student 2 fees (cross-student fee access blocked)'
    );

    // 5. PARENT VERIFICATION GATEWAY & DATA ACCESS
    console.log('\n[TEST GROUP 5] Parent Verification Gateway & Data Isolation');
    // Parent logs in using Student 1 unique name and last 4 digits of parent phone (3456)
    const parentLogin = await request('POST', '/auth/parent-login', {
      studentIdentifier: s1Name,
      parentPinOrPhone: '3456',
    });
    assert(parentLogin.status === 200, 'Parent successfully verified on server with student name + PIN');
    assert(parentLogin.body?.user?.role === 'PARENT', 'Parent received authenticated PARENT role');
    assert(parentLogin.body?.user?.student_id === student1.id, 'Parent strictly linked to Student 1 ID');

    const parentToken = parentLogin.body.token;

    // Parent queries /api/students
    const parentStudentView = await request('GET', '/students', null, parentToken);
    assert(
      parentStudentView.body.length === 1 && parentStudentView.body[0].id === student1.id,
      'Parent strictly receives their own child record, cannot view other students'
    );

    // Test rejection of weak 0000 PIN bypass
    const parentBypassAttempt = await request('POST', '/auth/parent-login', {
      studentIdentifier: s1Name,
      parentPinOrPhone: '0000',
    });
    assert(parentBypassAttempt.status === 401, '0000 PIN bypass strictly rejected with 401');

    // Test rejection of loose partial substring matching
    const parentPartialAttempt = await request('POST', '/auth/parent-login', {
      studentIdentifier: 'Souvik', // incomplete name when name is unique s1Name
      parentPinOrPhone: '3456',
    });
    assert(parentPartialAttempt.status === 401, 'Partial name match strictly rejected with 401');

    // Test API Permission: Student cannot approve join requests
    const studentJoinApprove = await request(
      'PUT',
      '/join-requests/req_test',
      { status: 'approved' },
      s1Token
    );
    assert(studentJoinApprove.status === 403, 'Student cannot approve join requests (403 Forbidden)');

    // Test API Permission: Student cannot delete fee records
    const studentFeeDelete = await request(
      'DELETE',
      '/fees/fee_test',
      null,
      s1Token
    );
    assert(studentFeeDelete.status === 403, 'Student cannot delete fee records (403 Forbidden)');

    // 6. MULTI-TEACHER ISOLATION & BATCH OWNERSHIP
    console.log('\n[TEST GROUP 6] Multi-Teacher Isolation & Endpoint Permissions');
    // Teacher 1 creates a batch
    const t1Batch = await request(
      'POST',
      '/batches',
      { name: 'Class 10 Advanced Math (Alokesh Sir)' },
      teacher1Token
    );
    assert(t1Batch.status === 201, 'Teacher 1 created batch');

    // 7. STUDENT ATTENDANCE, EXAM RESULTS, & HOMEWORK OWNERSHIP
    console.log('\n[TEST GROUP 7] Student Attendance, Exam Results, and Homework Ownership Isolation');

    // Teacher 1 records attendance for Student 1 and Student 2
    const markAtt = await request(
      'POST',
      '/attendance/bulk',
      {
        records: [
          { student_id: student1.id, batch_id: t1Batch.body.id, date: '2026-10-14', status: 'present' },
          { student_id: student2.id, batch_id: t1Batch.body.id, date: '2026-10-14', status: 'absent' },
        ],
      },
      teacher1Token
    );
    assert(markAtt.status === 200, 'Teacher recorded bulk attendance');

    // Student 1 queries attendance
    const s1Attendance = await request('GET', '/attendance', null, s1Token);
    assert(
      s1Attendance.status === 200 &&
        s1Attendance.body.length > 0 &&
        s1Attendance.body.every((a) => a.student_id === student1.id),
      'Student 1 only receives their own attendance records (isolated)'
    );

    // Parent queries child attendance
    const parentAttendance = await request('GET', '/attendance', null, parentToken);
    assert(
      parentAttendance.status === 200 &&
        parentAttendance.body.length > 0 &&
        parentAttendance.body.every((a) => a.student_id === student1.id),
      'Parent only receives their linked child attendance records'
    );

    // Teacher 1 creates an exam and marks
    const examRes = await request(
      'POST',
      '/exams',
      {
        title: 'Calculus Benchmark Test',
        batch_id: t1Batch.body.id,
        date: '2026-10-14',
        total_marks: 100,
        passing_marks: 40,
      },
      teacher1Token
    );
    assert(examRes.status === 201, 'Teacher created exam');

    const markExams = await request(
      'POST',
      `/exams/${examRes.body.id}/marks`,
      {
        marks: [
          { student_id: student1.id, marks_obtained: 95, remarks: 'Excellent' },
          { student_id: student2.id, marks_obtained: 88, remarks: 'Good' },
        ],
      },
      teacher1Token
    );
    assert(markExams.status === 200, 'Teacher uploaded exam marks');

    // Student 1 queries exam marks
    const s1Marks = await request('GET', `/exams/${examRes.body.id}/marks`, null, s1Token);
    assert(
      s1Marks.status === 200 &&
        s1Marks.body.length === 1 &&
        s1Marks.body[0].student_id === student1.id,
      'Student 1 only receives their own exam marks (cannot see Student 2 marks)'
    );

    // Teacher creates an assignment first
    const asgRes = await request(
      'POST',
      '/assignments',
      {
        title: 'Algebra Problem Set 1',
        description: 'Solve problems 1-10',
        batch_id: t1Batch.body.id,
        due_date: '2026-10-20',
      },
      teacher1Token
    );
    assert(asgRes.status === 201, 'Teacher created assignment');

    // Homework submission spoofing prevention
    const spoofSubmission = await request(
      'POST',
      '/submissions',
      {
        assignment_id: asgRes.body.id,
        student_id: student2.id, // Student 1 tries to submit on behalf of Student 2
        marks_obtained: 100,      // Student 1 tries to award themselves full marks
      },
      s1Token
    );
    assert(spoofSubmission.status === 201, 'Student submission accepted');
    assert(
      spoofSubmission.body.student_id === student1.id,
      'Server strictly forced submission student_id to authenticated student (spoofing prevented)'
    );
    assert(
      spoofSubmission.body.marks_obtained === null,
      'Server strictly rejected self-awarded marks from student'
    );

    // 8. PARENT ROLE ESCALATION PREVENTION
    console.log('\n[TEST GROUP 8] Parent Role Escalation Prevention');
    const parentCreateBatch = await request('POST', '/batches', { name: 'Parent Batch' }, parentToken);
    assert(parentCreateBatch.status === 403, 'Parent cannot create batch (403 Forbidden)');

    const parentCreateExam = await request(
      'POST',
      '/exams',
      { title: 'Parent Exam', batch_id: t1Batch.body.id },
      parentToken
    );
    assert(parentCreateExam.status === 403, 'Parent cannot create exam (403 Forbidden)');

    const parentRecordFee = await request(
      'POST',
      '/fees/record',
      { student_id: student1.id, amount_paid: 1000, month: 'October 2026' },
      parentToken
    );
    assert(parentRecordFee.status === 403, 'Parent cannot record fees (403 Forbidden)');

    // Admin provisions Teacher 2
    const teacher2Email = `teacher2_${Date.now()}@mec.edu`;
    await request(
      'POST',
      '/admin/teachers',
      { name: 'Teacher Two', email: teacher2Email, password: 'TeacherPassword123!' },
      adminToken
    );
    const teacher2Login = await request('POST', '/auth/login', {
      email: teacher2Email,
      password: 'TeacherPassword123!',
    });
    const teacher2Token = teacher2Login.body.token;

    // Teacher 2 attempts to delete or update Teacher 1 batch
    const teacher2UpdateBatch = await request(
      'PUT',
      `/batches/${t1Batch.body.id}`,
      { name: 'Hijacked Batch Name' },
      teacher2Token
    );
    assert(teacher2UpdateBatch.status === 403, 'Teacher 2 cannot update Teacher 1 batch (403 Unauthorized)');

    const teacher2DeleteBatch = await request(
      'DELETE',
      `/batches/${t1Batch.body.id}`,
      null,
      teacher2Token
    );
    // [TEST GROUP 9] Dual-Store Drift & Firebase Session Bridge
    console.log('\n[TEST GROUP 9] Dual-Store Drift & Firebase Session Bridge');

    // 1. Unauthenticated request to /api/auth/firebase-session rejected
    const unauthBridge = await request('POST', '/auth/firebase-session', {});
    assert(unauthBridge.status === 401, 'POST /api/auth/firebase-session without token rejected with 401');

    // 2. Bridge valid user session to fresh HMAC JWT
    const bridgeResp = await request('POST', '/auth/firebase-session', {}, s1Token);
    assert(bridgeResp.status === 200, 'POST /api/auth/firebase-session returns 200 with valid session');
    assert(!!bridgeResp.body.token, 'Bridge response returns local HMAC token');
    assert(bridgeResp.body.user.role === 'STUDENT', 'Bridge response returns correct STUDENT role');
    assert(!!bridgeResp.body.user.student_id, 'Bridge response ensures linked student_id in SQLite');

    // 3. Verify the bridged HMAC token functions against protected routes
    const meWithBridgedToken = await request('GET', '/auth/me', null, bridgeResp.body.token);
    assert(meWithBridgedToken.status === 200, 'Protected route /api/auth/me accepts bridged token');
    assert(meWithBridgedToken.body.user.student_id === student1.id, 'Bridged token identifies correct student record');

    // [TEST GROUP 10] Transactional Join Request Approval & Teacher Scope
    console.log('\n[TEST GROUP 10] Transactional Join Request Approval & Teacher Scope');

    // 1. Student creates join request for Teacher 1's batch
    const joinReqPost = await request(
      'POST',
      '/join-requests',
      {
        studentName: 'Alice Test',
        phone: '9876543210',
        batchId: t1Batch.body.id,
      },
      s1Token
    );
    assert(joinReqPost.status === 200, 'Student created join request for Teacher 1 batch');
    const createdReqId = joinReqPost.body.id;

    // 2. Teacher 2 attempts to approve join request for Teacher 1's batch (should be 403 Forbidden)
    const t2ApproveAttempt = await request(
      'PUT',
      `/join-requests/${createdReqId}`,
      { status: 'approved' },
      teacher2Token
    );
    assert(t2ApproveAttempt.status === 403, 'Teacher 2 cannot approve join request for Teacher 1 batch (403 Unauthorized)');

    // 3. Teacher 1 approves join request (transactional commit)
    const t1Approve = await request(
      'PUT',
      `/join-requests/${createdReqId}`,
      { status: 'approved' },
      teacher1Token
    );
    assert(t1Approve.status === 200, 'Teacher 1 successfully approved join request with transaction');

    // 4. Verify student is now assigned to Teacher 1 batch
    const updatedStudent1 = await getDocById('students', student1.id);
    assert(updatedStudent1.batch_id === t1Batch.body.id || updatedStudent1.batchId === t1Batch.body.id, 'Student batch_id atomically updated to approved batch');
    assert(Boolean(updatedStudent1.roll_number || updatedStudent1.rollNumber), 'Student assigned roll_number atomically');

    // 5. Subsequent approval attempt is rejected because request is no longer pending
    const idempotentApprove = await request(
      'PUT',
      `/join-requests/${createdReqId}`,
      { status: 'approved' },
      teacher1Token
    );
    assert(idempotentApprove.status === 400, 'Subsequent join request approval attempt returns 400 because request is not pending');

    console.log('\n======================================================');
    console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================\n');

    if (spawnedServer) {
      spawnedServer.kill();
    }
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test execution error:', err);
    if (spawnedServer) {
      spawnedServer.kill();
    }
    process.exit(1);
  }
}

runTests();
