/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import JSZip from 'jszip';

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

/**
 * Generates a valid .docx file from a plain text template with paragraph styling.
 */
export async function generateDocxBlob(text: string): Promise<Blob> {
  const zip = new JSZip();

  // 1. Add [Content_Types].xml
  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;
  zip.file('[Content_Types].xml', contentTypesXml);

  // 2. Add _rels/.rels
  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;
  zip.folder('_rels')?.file('.rels', relsXml);

  // 3. Construct word/document.xml paragraphs
  const lines = text.split('\n');
  const paragraphsXml = lines.map(line => {
    const trimmedLine = line.trim();
    
    // Simple visual centering for headings/dividers
    let alignment = 'left';
    if (
      trimmedLine.startsWith('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM') ||
      trimmedLine.startsWith('Độc lập - Tự do - Hạnh phúc') ||
      trimmedLine === '---------------' ||
      trimmedLine.includes('QUYẾT ĐỊNH') ||
      trimmedLine.includes('THỐNG KÊ TÀI LIỆU') ||
      trimmedLine.includes('DANH SÁCH NGƯỜI') ||
      trimmedLine.includes('BẢN ĐỊNH THỜI HẠN') ||
      trimmedLine.includes('PHIẾU CHẤM ĐIỂM') ||
      trimmedLine.includes('THÔNG BÁO THÔNG TIN')
    ) {
      alignment = 'center';
    }

    // Split by tabs and format them as Word tabs
    const parts = line.split('\t');
    const runXmls = parts.map((part, index) => {
      // Preserve leading/trailing spaces inside text block
      const spaceAttr = part.startsWith(' ') || part.endsWith(' ') ? ' xml:space="preserve"' : '';
      const textNode = `<w:t${spaceAttr}>${escapeXml(part)}</w:t>`;
      const tabNode = index > 0 ? '<w:r><w:tab/></w:r>' : '';
      return `${tabNode}<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="26"/></w:rPr>${textNode}</w:r>`;
    }).join('');

    return `<w:p>
      <w:pPr>
        <w:jc w:val="${alignment}"/>
        <w:spacing w:line="240" w:lineRule="auto" w:after="120"/>
        <w:rPr>
          <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
          <w:sz w:val="26"/> <!-- 13pt size -->
        </w:rPr>
      </w:pPr>
      ${runXmls}
    </w:p>`;
  }).join('\n');

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paragraphsXml}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/> <!-- A4 Size -->
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/> <!-- 1 inch margins -->
    </w:sectPr>
  </w:body>
</w:document>`;
  
  zip.folder('word')?.file('document.xml', documentXml);

  return await zip.generateAsync({ type: 'blob' });
}
