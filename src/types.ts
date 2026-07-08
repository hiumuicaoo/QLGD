/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CaseField = 'DUONGVAN' | 'TAILIEU' | 'SUNGDAN';

export interface Examiner {
  name: string;
  rank: string;
  position: string;
}

export interface Leader {
  rank: string;
  name: string;
  position: string;
}

export interface CaseStatus {
  delivery: 'Đang giao' | 'Đã giao';
  archiveNo?: string;
  scan: 'Rồi' | 'Chưa';
  softwareEntered: 'Rồi' | 'Chưa';
  digitized: 'Rồi' | 'Chưa';
  archived: 'Rồi' | 'Chưa';
}

export interface CaseFile {
  id: string;
  field: CaseField;
  decisionNo: string;
  requestingAgency: 'Cơ quan Cảnh sát điều tra Công an tỉnh Khánh Hoà' | 'Khác';
  requestingAgencyOther?: string;
  caseNumber: number; // x
  caseYearSuffix: string; // yy
  receivedDate: string; // YYYY-MM-DD
  isOpenDateReceived: boolean;
  brief: string;
  regNumberIndex: number; // a
  regNumber: string; // aGTmmyy/511CH
  createDecisionNo: number; // x
  startDate: string; // YYYY-MM-DD
  isOpenDateStart: boolean;
  endDate: string; // YYYY-MM-DD
  examiners: Examiner[];
  assistants: string[];
  leader: Leader;
  status: CaseStatus;
  createdAt: string;
}

export const FIELD_LABELS: Record<CaseField, string> = {
  DUONGVAN: 'Đường vân',
  TAILIEU: 'Tài liệu',
  SUNGDAN: 'Súng - đạn',
};

export const FIELD_FOLDERS: Record<CaseField, string> = {
  DUONGVAN: 'DUONGVAN',
  TAILIEU: 'TAILIEU',
  SUNGDAN: 'SUNGDAN',
};
