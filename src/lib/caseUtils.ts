/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CaseFile } from '../types';

/**
 * Calculates the case year suffix (yy) based on the Dec 15th threshold rule:
 * - Dec 15 of current year to Dec 14 of next year belongs to next year's budget/folder.
 * e.g., 15/12/2025 – 14/12/2026 => yy = '26' (2026)
 */
export function getCaseYearSuffix(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '';
  
  const year = date.getFullYear();
  const threshold = new Date(year, 11, 15); // Month index 11 is December, day 15
  
  let targetYear = year;
  if (date >= threshold) {
    targetYear = year + 1;
  }
  
  return String(targetYear).slice(-2);
}

/**
 * Registration number: aGTmmyy/511CH
 * - a: user input natural number
 * - mm: month of receivedDate
 * - yy: last 2 digits of year of receivedDate
 */
export function generateRegNumber(regIndex: number, receivedDateStr: string): string {
  if (!receivedDateStr) return '';
  const date = new Date(receivedDateStr);
  if (isNaN(date.getTime())) return '';
  
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  
  return `${regIndex}GT${mm}${yy}/511CH`;
}

/**
 * Performs replacement of placeholders in template texts for CaseFiles.
 */
export function performReplacement(templateContent: string, caseData: CaseFile): string {
  let result = templateContent;

  // 1. Common Fields
  result = result.replaceAll('[Số đăng ký]', caseData.regNumber || '');
  result = result.replaceAll('[Quyết định lập số]', String(caseData.createDecisionNo || ''));
  result = result.replaceAll('[Quyết định trưng cầu số]', caseData.decisionNo || '');

  const agency = caseData.requestingAgency === 'Khác' 
    ? (caseData.requestingAgencyOther || '') 
    : caseData.requestingAgency;
  result = result.replaceAll('[Cơ quan trưng cầu]', agency);

  result = result.replaceAll('[Trích yếu]', caseData.brief || '');
  result = result.replaceAll('[Vụ số]', `${caseData.caseNumber}/GT-${caseData.caseYearSuffix}`);
  result = result.replaceAll('[Vụ số chỉ lấy số]', String(caseData.caseNumber || ''));

  // Case Opening Date based on ticked option (isOpenDateReceived vs isOpenDateStart)
  const openingDateStr = caseData.isOpenDateReceived ? caseData.receivedDate : caseData.startDate;
  if (openingDateStr) {
    const openingDate = new Date(openingDateStr);
    if (!isNaN(openingDate.getTime())) {
      const dd = String(openingDate.getDate()).padStart(2, '0');
      const mm = String(openingDate.getMonth() + 1).padStart(2, '0');
      const yyyy = String(openingDate.getFullYear());
      result = result.replaceAll('[dd]', dd);
      result = result.replaceAll('[mm]', mm);
      result = result.replaceAll('[yyyy]', yyyy);
    }
  }

  // 2. Examiners
  const gdv1 = caseData.examiners[0] || { name: '', rank: '', position: '' };
  result = result.replaceAll('[Họ và tên GĐV]', gdv1.name || '');
  result = result.replaceAll('[Cấp bậc GĐV]', gdv1.rank || '');
  result = result.replaceAll('[Chức vụ GĐV]', gdv1.position || '');

  // Specific variables for File 4 (Quyết định phân công)
  result = result.replaceAll('[Cấp bậc GĐV 1]', gdv1.rank || '');
  result = result.replaceAll('[Họ và tên GĐV 1]', gdv1.name || '');

  const gdv2 = caseData.examiners[1];
  if (gdv2) {
    result = result.replaceAll('[Cấp bậc GĐV 2]', gdv2.rank || '');
    result = result.replaceAll('[Họ và tên GĐV 2]', gdv2.name || '');
  } else {
    // Remove lines with Examiner 2 placeholders
    result = result.split('\n')
      .filter(line => !line.includes('[Cấp bậc GĐV 2]') && !line.includes('[Họ và tên GĐV 2]'))
      .join('\n');
  }

  // Assistants
  const assistant1 = caseData.assistants[0] || '';
  result = result.replaceAll('[Trợ lý 1]', assistant1);

  const assistant2 = caseData.assistants[1];
  if (assistant2) {
    result = result.replaceAll('[Trợ lý 2]', assistant2);
  } else {
    // Remove lines with Assistant 2 placeholders
    result = result.split('\n')
      .filter(line => !line.includes('[Trợ lý 2]'))
      .join('\n');
  }

  // Dates formatted
  if (caseData.startDate) {
    const sD = new Date(caseData.startDate);
    if (!isNaN(sD.getTime())) {
      const formatted = `${String(sD.getDate()).padStart(2, '0')}/${String(sD.getMonth() + 1).padStart(2, '0')}/${sD.getFullYear()}`;
      result = result.replaceAll('[Ngày bắt đầu]', formatted);
    }
  }
  if (caseData.endDate) {
    const eD = new Date(caseData.endDate);
    if (!isNaN(eD.getTime())) {
      const formatted = `${String(eD.getDate()).padStart(2, '0')}/${String(eD.getMonth() + 1).padStart(2, '0')}/${eD.getFullYear()}`;
      result = result.replaceAll('[Ngày kết thúc]', formatted);
    }
  }

  // Received date year & +60 years
  if (caseData.receivedDate) {
    const rD = new Date(caseData.receivedDate);
    if (!isNaN(rD.getTime())) {
      const year = rD.getFullYear();
      result = result.replaceAll('[yyyy]', String(year));
      result = result.replaceAll('[yyyy+60]', String(year + 60));
    }
  }

  // 3. Leader
  result = result.replaceAll('[Họ và tên lãnh đạo]', caseData.leader.name || '');
  result = result.replaceAll('[Cấp bậc lãnh đạo]', caseData.leader.rank || '');
  result = result.replaceAll('[Chức vụ lãnh đạo]', caseData.leader.position || '');

  // KT. TRƯỞNG PHÒNG replacement
  // "Nếu Chức vụ lãnh đạo ở phần 1 là: “Trưởng phòng” thì thay thế bằng “TRƯỞNG PHÒNG”, Nếu Chức vụ lãnh đạo là ở phần 1 là: “Phó Trưởng phòng” thì giữ nguyên, không thay thế."
  if (caseData.leader.position === 'Trưởng phòng') {
    result = result.replaceAll('KT. TRƯỞNG PHÒNG\nPHÓ TRƯỞNG PHÒNG', 'TRƯỞNG PHÒNG');
    result = result.replaceAll('KT. TRƯỞNG PHÒNG\r\nPHÓ TRƯỞNG PHÒNG', 'TRƯỞNG PHÒNG');
    result = result.replaceAll('KT. TRƯỞNG PHÒNG', 'TRƯỞNG PHÒNG');
    result = result.replaceAll('PHÓ TRƯỞNG PHÒNG', '');
  }

  return result;
}
