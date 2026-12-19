/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type NoticeAudienceType = 'global' | 'batch' | 'specific';

export interface NoticeItem {
  id: string;
  title: string;
  message: string;
  audienceType: NoticeAudienceType;
  targetBatches?: string[];
  targetStudents?: string[];
  priority: 'normal' | 'urgent';
  category: string;
  sentBy: string;
  createdAt: string;
  recipientCount?: number;
}
