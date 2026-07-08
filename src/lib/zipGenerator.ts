/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';
import { generateDocxBlob } from './docxGenerator';
import { performReplacement } from './caseUtils';
import { DEFAULT_TEMPLATES } from './defaultTemplates';
import { FIELD_FOLDERS, CaseFile } from '../types';

/**
 * Packs the 8 documents for a given CaseFile into a structured zip file
 * that can be easily extracted to D:\ to maintain the physical directory layout.
 */
export async function downloadCaseFolderZip(c: CaseFile) {
  const zip = new JSZip();
  const fieldFolder = FIELD_FOLDERS[c.field];
  
  // Replace slashes or special characters in case folder name to avoid system errors
  const caseFolderName = `${c.caseNumber}_GT-${c.caseYearSuffix}`.replace('/', '_');
  
  // Recreate the exact folder layout:
  // GIAMDINH/[FIELD]/[CASE_FOLDER]/[FILES]
  const giamdinhFolder = zip.folder('GIAMDINH');
  const fieldFolderZip = giamdinhFolder?.folder(fieldFolder);
  const caseFolderZip = fieldFolderZip?.folder(caseFolderName);
  
  // Generate all 8 substituted Word documents
  for (const template of DEFAULT_TEMPLATES) {
    const replacedText = performReplacement(template.content, c);
    const docxBlob = await generateDocxBlob(replacedText);
    
    // Write inside the specific subfolder
    caseFolderZip?.file(template.filename, docxBlob);
  }

  // Create a README file for instructions
  const readmeContent = `PHẦN MỀM QUẢN LÝ HỒ SƠ GIÁM ĐỊNH - KHÁNH HÒA
=========================================================
VỤ VIỆC: ${c.caseNumber}/GT-${c.caseYearSuffix}
LĨNH VỰC GIÁM ĐỊNH: ${c.field}
SỐ ĐĂNG KÝ: ${c.regNumber}
NGƯỜI CHỦ TRÌ: ${c.examiners[0]?.name || ''}

HƯỚNG DẪN GIẢI NÉN VÀO MÁY VẬT LÝ WINDOWS:
-----------------------------------------
1. Tải tệp tin này về máy tính của bạn.
2. Mở tệp tin ZIP này lên.
3. Kéo thả thư mục "GIAMDINH" vào thư mục gốc của ổ đĩa D:\\ trên máy của bạn (D:\\GIAMDINH).
4. Thư mục vụ việc và toàn bộ 8 biểu mẫu .docx đã tự động điền chữ sẽ xuất hiện chính xác tại:
   D:\\GIAMDINH\\${fieldFolder}\\${c.caseNumber}/GT-${c.caseYearSuffix}\\

Danh mục 8 biểu mẫu đi kèm:
1. 1_B3-THONG KE TAI LIEU CO TRONG HO SO.docx
2. 2_B4-DANH SACH NGUOI NGHIEN CUU HO SO.docx
3. 3_B1-QUYET DINH LAP HO SO.docx
4. 4_QUYET DINH PHAN CONG.docx
5. 5_B1-QUYET DINH KET THUC HO SO.docx
6. 6_B15-BAN DINH THOI HAN BAO QUAN HO SO.docx
7. 7_PHIEU CHAM DIEM.docx
8. X_B11-THONG BAO THONG TIN VE HO SO GDTP.docx

Hệ thống được thiết kế đồng bộ bởi Google AI Studio Build.
`;

  zip.file('README_HUONG_DAN.txt', readmeContent);

  // Trigger browser download
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = `GIAMDINH_VU_${c.caseNumber}_GT_${c.caseYearSuffix}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
