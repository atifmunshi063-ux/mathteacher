/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Normalizes an Indian or international phone number for WhatsApp wa.me links.
 * E.g. "+91 98765-43210" -> "919876543210"
 * "9876543210" -> "919876543210" (defaults to India 91 if 10 digits)
 */
export function formatPhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D/g, '');
  if (!digits) return '';

  // Strip international prefix '00' if present (e.g. 0091...)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Handle country code + leading zero e.g. +91-09876543210 -> digits: 9109876543210 (13 digits)
  if (digits.startsWith('910') && digits.length === 13) {
    digits = `91${digits.slice(3)}`;
  }

  // Handle Indian local format with leading 0: e.g. 09876543210 (11 digits)
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }

  // Standard 10-digit Indian number without country code
  if (digits.length === 10) {
    return `91${digits}`;
  }

  // 12-digit already starting with 91
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }

  return digits;
}

/**
 * Opens WhatsApp Click-to-Chat in a new window or mobile app
 */
export function openWhatsAppChat(phone: string | undefined, message: string): void {
  const formattedPhone = formatPhoneForWhatsApp(phone);
  const encodedText = encodeURIComponent(message.trim());
  const url = formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * 1. Fee Due Reminder WhatsApp Message
 */
export function sendFeeDueWhatsApp(params: {
  studentName: string;
  phone?: string;
  parentPhone?: string;
  className?: string;
  batchName?: string;
  month: string;
  dueAmount: number;
  teacherName?: string;
  upiId?: string;
}): void {
  const teacher = params.teacherName || 'Authorized Faculty';
  const targetPhone = params.parentPhone || params.phone || '';

  const msg = `*নমস্কার (Department of Mathematics)*

প্রিয় অভিভাবক/ছাত্র,
*${params.studentName}* (${params.className || 'Math Class'} • ${params.batchName || 'Batch'})-এর *${params.month}* মাসের টিউশন ফি বকেয়া রয়েছে।

💰 *বকেয়া ফি:* ₹${params.dueAmount}
${params.upiId ? `📱 *UPI ID:* ${params.upiId}\n` : ''}
অনুগ্রহ করে দ্রুত ফি পরিশোধের অনুরোধ করা হচ্ছে। কোনো জিজ্ঞাসা থাকলে স্যারের সাথে যোগাযোগ করুন।

ধন্যবাদান্তে,
*${teacher}*
গণিত বিভাগ (MathTeacher Workspace)`;

  openWhatsAppChat(targetPhone, msg);
}

/**
 * 2. Absence Alert WhatsApp Message
 */
export function sendAbsenceAlertWhatsApp(params: {
  studentName: string;
  phone?: string;
  parentPhone?: string;
  className?: string;
  batchName?: string;
  date: string;
  topic?: string;
  teacherName?: string;
}): void {
  const teacher = params.teacherName || 'Authorized Faculty';
  const targetPhone = params.parentPhone || params.phone || '';

  const msg = `*জরুরি উপস্থিতি বার্তা (Attendance Alert)*

নমস্কার,
আজ *${params.date}* তারিখের গণিত ক্লাসে আপনার সন্তান *${params.studentName}* (${params.className || 'Class'} • ${params.batchName || 'Batch'}) *অনুপস্থিত* ছিল।
${params.topic ? `📖 *আজকের পাঠ্য বিষয়:* ${params.topic}\n` : ''}
কোনো জরুরি কারণ বা অসুস্থতা থাকলে অনুগ্রহ করে স্যারকে জানানোর অনুরোধ রইল।

ধন্যবাদান্তে,
*${teacher}*
Department of Mathematics`;

  openWhatsAppChat(targetPhone, msg);
}

/**
 * 3. Fee Payment Receipt Share WhatsApp Message
 */
export function sendFeeReceiptWhatsApp(params: {
  receiptNo: string;
  studentName: string;
  phone?: string;
  parentPhone?: string;
  className?: string;
  batchName?: string;
  month: string;
  amountPaid: number;
  paymentDate: string;
  paymentMode: string;
  driveReceiptUrl?: string;
  teacherName?: string;
}): void {
  const teacher = params.teacherName || 'Authorized Faculty';
  const targetPhone = params.parentPhone || params.phone || '';

  const msg = `*অফিশিয়াল ফি রসিদ (Tuition Fee Receipt)*

নমস্কার,
*${params.studentName}*-এর গণিত টিউশন ফি সফলভাবে গৃহীত হয়েছে।

🧾 *রসিদ নম্বর:* ${params.receiptNo}
📅 *পরিশোধের তারিখ:* ${params.paymentDate}
📚 *ক্লাস ও ব্যাচ:* ${params.className} (${params.batchName})
🗓️ *মাস:* ${params.month}
💵 *জমা টাকার পরিমাণ:* ₹${params.amountPaid}
💳 *পেমেন্ট মোড:* ${params.paymentMode}
${params.driveReceiptUrl ? `\n🔗 *Google Drive অফিশিয়াল PDF রসিদ:* \n${params.driveReceiptUrl}\n` : ''}
ধন্যবাদান্তে,
*${teacher}*
Department of Mathematics`;

  openWhatsAppChat(targetPhone, msg);
}

/**
 * 4. Monthly Performance Report Card WhatsApp Message
 */
export function sendMonthlyReportCardWhatsApp(params: {
  studentName: string;
  phone?: string;
  parentPhone?: string;
  className?: string;
  batchName?: string;
  month: string;
  attendance: {
    attended: number;
    total: number;
    percentage: number;
  };
  homework: {
    submitted: number;
    total: number;
    percentage: number;
  };
  exam: {
    examsCount: number;
    avgScore: number;
    rank?: number;
    batchTotalStudents?: number;
    grade?: string;
  };
  fee: {
    status: 'Paid' | 'Due' | 'Partial' | 'Overdue' | 'Waived' | string;
    amountDue?: number;
  };
  remark?: string;
  teacherName?: string;
  centerName?: string;
}): void {
  const teacher = params.teacherName || 'Authorized Faculty';
  const center = params.centerName || 'Mathematics Excellence Center (MEC)';
  const targetPhone = params.parentPhone || params.phone || '';

  const examLine = params.exam.examsCount > 0
    ? `• মোট পরীক্ষা: ${params.exam.examsCount}টি\n• গড় প্রাপ্ত নম্বর: *${params.exam.avgScore}%*${params.exam.grade ? ` (গ্রেড: ${params.exam.grade})` : ''}\n• ব্যাচ র‍্যাঙ্ক: *${params.exam.rank ? `#${params.exam.rank}` : 'N/A'}${params.exam.batchTotalStudents ? ` / ${params.exam.batchTotalStudents}` : ''}*`
    : `• এই মাসে কোনো মূল্যায়ন পরীক্ষা অনুষ্ঠিত হয়নি।`;

  const feeLine = params.fee.status === 'Paid'
    ? `• পরিশোধিত (Paid) - ধন্যবাদ!`
    : `• বকেয়া (Due): ₹${params.fee.amountDue || 0} (দ্রুত পরিশোধের অনুরোধ)`;

  const msg = `📊 *মাসিক পারফরম্যান্স রিপোর্ট কার্ড (Monthly Report Card)*\n*${center}*\n\nনমস্কার,\n*${params.studentName}* (${params.className || 'Math Class'} • ${params.batchName || 'Batch'})-এর *${params.month}* মাসের সামগ্রিক অগ্রগতি ও পারফরম্যান্স রিপোর্ট:\n\n📅 *ক্লাসে উপস্থিতি (Attendance):*\n• উপস্থিতি: *${params.attendance.attended} / ${params.attendance.total}* দিন (*${params.attendance.percentage}%*)\n\n📝 *হোমওয়ার্ক রেকর্ড (Homework):*\n• জমা দিয়েছে: *${params.homework.submitted} / ${params.homework.total}* টি (*${params.homework.percentage}%*)\n\n🎯 *পরীক্ষার মূল্যায়ন (Exams & Tests):*\n${examLine}\n\n💳 *টিউশন ফি স্ট্যাটাস (Fees):*\n${feeLine}\n\n✍️ *স্যারের মন্তব্য (Teacher's Remark):*\n"${params.remark || 'অঙ্কের নিয়মিত অনুশীলন ও ক্লাসে সার্বিক মনোনিবেশ অব্যাহত রাখার পরামর্শ রইল।'}"\n\nযে কোনো শিক্ষাগত প্রয়োজনে স্যারের সাথে সরাসরি যোগাযোগ করার অনুরোধ রইল।\n\nধন্যবাদান্তে,\n*${teacher}*\n${center}`;

  openWhatsAppChat(targetPhone, msg);
}

/**
 * 5. Notice Broadcast WhatsApp Message
 */
export function sendNoticeBroadcastWhatsApp(params: {
  title: string;
  content: string;
  date?: string;
  isUrgent?: boolean;
  audienceText?: string;
  teacherName?: string;
  phone?: string;
}): void {
  const teacher = params.teacherName || "Mathematics Faculty";
  const urgentHeader = params.isUrgent
    ? "🚨 *জরুরি নোটিশ (URGENT NOTICE)* 🚨"
    : "📢 *অফিশিয়াল নোটিশ (OFFICIAL NOTICE)*";

  const msg = `${urgentHeader}\n*গণিত বিভাগ (Department of Mathematics)*\n\n📌 *বিষয় (Subject):* ${params.title}\n${
    params.audienceText ? `👥 *প্রাপক (Audience):* ${params.audienceText}\n` : ""
  }🗓️ *তারিখ (Date):* ${params.date || new Date().toLocaleDateString("en-IN")}\n\n📝 *বিস্তারিত বার্তা (Details):*\n${
    params.content
  }\n\nকোনো জিজ্ঞাসা থাকলে স্যারের সাথে সরাসরি যোগাযোগ করুন।\n\nধন্যবাদান্তে,\n*${teacher}*\nগণিত বিভাগ (MathTeacher Workspace)`;

  openWhatsAppChat(params.phone, msg);
}
