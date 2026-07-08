/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FileText, 
  ChevronRight, 
  ChevronDown, 
  Download, 
  Terminal, 
  Copy, 
  Check, 
  FileCode,
  Info,
  Eye,
  Settings
} from 'lucide-react';
import { CaseFile, FIELD_LABELS, FIELD_FOLDERS } from '../types';
import { DEFAULT_TEMPLATES } from '../lib/defaultTemplates';
import { performReplacement } from '../lib/caseUtils';
import { generateDocxBlob } from '../lib/docxGenerator';
import { HardDrive, Loader2 } from 'lucide-react';

interface FolderTreeProps {
  selectedCase: CaseFile;
  onDownloadZip: (c: CaseFile) => void;
}

export default function FolderTree({ selectedCase, onDownloadZip }: FolderTreeProps) {
  const [openNodes, setOpenNodes] = useState<Record<string, boolean>>({
    'D:': true,
    'GIAMDINH': true,
  });
  const [selectedFileId, setSelectedFileId] = useState<string>('quyet_dinh_lap');
  const [previewContent, setPreviewContent] = useState('');
  const [copiedBatch, setCopiedBatch] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  // Auto-open nodes for the selected case
  const fieldFolder = FIELD_FOLDERS[selectedCase.field];
  const caseFolder = `${selectedCase.caseNumber}_GT-${selectedCase.caseYearSuffix}`.replace('/', '_');

  useEffect(() => {
    setOpenNodes(prev => ({
      ...prev,
      [fieldFolder]: true,
      [caseFolder]: true
    }));
  }, [fieldFolder, caseFolder]);

  // Update preview content when case or selected file changes
  useEffect(() => {
    const template = DEFAULT_TEMPLATES.find(t => t.id === selectedFileId);
    if (template) {
      const replaced = performReplacement(template.content, selectedCase);
      setPreviewContent(replaced);
    }
  }, [selectedFileId, selectedCase]);

  const toggleNode = (nodeId: string) => {
    setOpenNodes(prev => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  const getActiveTemplateFilename = () => {
    return DEFAULT_TEMPLATES.find(t => t.id === selectedFileId)?.filename || '';
  };

  const getActiveTemplateTitle = () => {
    return DEFAULT_TEMPLATES.find(t => t.id === selectedFileId)?.title || '';
  };

  // Generate automated Windows Command Prompt / Batch file string
  const getBatchScript = () => {
    return `@echo off
chcp 65001 > nul
echo ====================================================
echo HƯỚNG DẪN THIẾT LẬP THƯ MỤC GIÁM ĐỊNH TỰ ĐỘNG
echo ====================================================
echo.
echo Bước 1: Di chuyển tệp tin tải về vào ổ đĩa D:
echo Bước 2: Giải nén tệp tin .zip trực tiếp vào ổ D:
echo.
echo Cấu trúc thư mục giải nén sẽ tự động khớp:
echo D:\\GIAMDINH\\${fieldFolder}\\${selectedCase.caseNumber}-GT-${selectedCase.caseYearSuffix}
echo.
if not exist "D:\\GIAMDINH\\BIEUMAU" (
    echo Đang tạo thư mục biểu mẫu mẫu...
    mkdir "D:\\GIAMDINH\\BIEUMAU"
)
echo Hoàn thành!
pause`;
  };

  const copyBatchToClipboard = () => {
    navigator.clipboard.writeText(getBatchScript());
    setCopiedBatch(true);
    setTimeout(() => setCopiedBatch(false), 2000);
  };

  const handleExportToDisk = async () => {
    setIsExporting(true);
    setExportSuccess(null);
    try {
      const filesToExport = [];
      for (const template of DEFAULT_TEMPLATES) {
        const replacedText = performReplacement(template.content, selectedCase);
        const docxBlob = await generateDocxBlob(replacedText);
        
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
          };
          reader.onerror = reject;
          reader.readAsDataURL(docxBlob);
        });

        filesToExport.push({
          filename: template.filename,
          contentBase64: base64
        });
      }

      const res = await fetch('/api/export-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldFolder,
          caseFolder,
          files: filesToExport,
          caseData: selectedCase
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Yêu cầu xuất thư mục thất bại.');
      }

      const data = await res.json();
      setExportSuccess(data.path);
      setTimeout(() => setExportSuccess(null), 6000);
    } catch (err: any) {
      console.error(err);
      alert(`Không thể tự động xuất trực tiếp vào ổ đĩa D: ${err.message || ''}\n\nLưu ý: Tính năng này chỉ hoạt động khi phần mềm được chạy dưới dạng EXE (môi trường máy tính) có ổ đĩa D:. Nếu chạy trên web, vui lòng dùng nút "Tải Biểu Mẫu" hoặc "Tải ZIP Hồ Sơ".`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="folder-tree-simulation-container">
      {/* LEFT COLUMN: INTERACTIVE FILE EXPLORER */}
      <div className="lg:col-span-5 bg-slate-900 text-slate-100 p-5 rounded-lg border border-slate-800 shadow-xl flex flex-col justify-between h-[640px]">
        <div>
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <h3 className="font-bold text-sm text-blue-400 flex items-center gap-1.5">
                <Settings className="w-4 h-4 animate-spin-slow text-blue-400" /> MÔ PHỎNG HỆ THỐNG THƯ MỤC
              </h3>
              <p className="text-[10px] text-slate-400 mt-0.5">Mô phỏng đường dẫn Windows vật lý</p>
            </div>
            <button
              type="button"
              id="explorer-download-zip"
              onClick={() => onDownloadZip(selectedCase)}
              className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1.5 rounded text-xs font-bold shadow-md shadow-blue-500/10 transition-all active:scale-95 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Tải ZIP Hồ Sơ
            </button>
          </div>

          {/* TREE NODES */}
          <div className="space-y-1.5 font-mono text-xs overflow-y-auto max-h-[480px] pr-2">
            {/* D: DRIVE ROOT */}
            <div>
              <button
                type="button"
                onClick={() => toggleNode('D:')}
                className="flex items-center gap-1 hover:text-blue-400 py-1 transition-colors w-full text-left cursor-pointer"
              >
                {openNodes['D:'] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                <Folder className="w-4 h-4 text-amber-400 fill-amber-400/10" />
                <span className="font-bold text-slate-100">D: (Ổ cứng Vật lý)</span>
              </button>

              {openNodes['D:'] && (
                <div className="pl-4 border-l border-slate-800 ml-1.5 mt-0.5 space-y-1.5">
                  {/* GIAMDINH FOLDER */}
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleNode('GIAMDINH')}
                      className="flex items-center gap-1 hover:text-blue-400 py-1 transition-colors w-full text-left cursor-pointer"
                    >
                      {openNodes['GIAMDINH'] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      <Folder className="w-4 h-4 text-amber-400 fill-amber-400/10" />
                      <span className="font-semibold text-slate-300">GIAMDINH</span>
                    </button>

                    {openNodes['GIAMDINH'] && (
                      <div className="pl-4 border-l border-slate-800 ml-1.5 mt-0.5 space-y-1.5">
                        {/* LĨNH VỰC FOLDER */}
                        <div>
                          <button
                            type="button"
                            onClick={() => toggleNode(fieldFolder)}
                            className="flex items-center gap-1 text-blue-400 hover:text-blue-300 py-1 transition-colors w-full text-left cursor-pointer"
                          >
                            {openNodes[fieldFolder] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            <Folder className="w-4 h-4 fill-blue-500/10" />
                            <span className="font-bold">{fieldFolder}</span>
                          </button>

                          {openNodes[fieldFolder] && (
                            <div className="pl-4 border-l border-slate-800 ml-1.5 mt-0.5 space-y-1.5">
                              {/* VỤ SỐ FOLDER */}
                              <div>
                                <button
                                  type="button"
                                  onClick={() => toggleNode(caseFolder)}
                                  className="flex items-center gap-1 text-sky-400 hover:text-sky-300 py-1 transition-colors w-full text-left"
                                >
                                  {openNodes[caseFolder] ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                  <Folder className="w-4 h-4 fill-sky-500/10" />
                                  <span className="font-semibold">{selectedCase.caseNumber}/GT-{selectedCase.caseYearSuffix}</span>
                                </button>

                                {openNodes[caseFolder] && (
                                  <div className="pl-4 border-l border-slate-800 ml-1.5 mt-0.5 space-y-1">
                                    {/* THE 8 DOCUMENTS */}
                                    {DEFAULT_TEMPLATES.map((t) => {
                                      const isSelected = selectedFileId === t.id;
                                      return (
                                        <button
                                          key={t.id}
                                          type="button"
                                          id={`file-node-${t.id}`}
                                          onClick={() => setSelectedFileId(t.id)}
                                          className={`flex items-center gap-2 w-full text-left py-1 px-2 rounded-md transition-all cursor-pointer ${
                                            isSelected 
                                              ? 'bg-slate-800 text-blue-400 border border-slate-700 font-bold' 
                                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                                          }`}
                                        >
                                          <FileText className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                                          <span className="truncate">{t.filename}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Export directly to drive D (for desktop EXE mode) */}
        <div className="mt-4 space-y-2">
          {exportSuccess ? (
            <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-300 p-3 rounded text-[11px] flex items-start gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Đã tạo trực tiếp thành công!</p>
                <p className="text-[10px] text-emerald-400 mt-0.5">Thư mục và 8 biểu mẫu đã được xuất ra ổ đĩa: <code className="bg-slate-900 px-1 py-0.2 rounded font-mono break-all">{exportSuccess}</code></p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleExportToDisk}
              disabled={isExporting}
              className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                isExporting 
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/10 active:scale-[0.98]'
              }`}
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" /> Đang tạo thư mục & biểu mẫu...
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4" /> Đẩy trực tiếp vào D:\GIAMDINH
                </>
              )}
            </button>
          )}
        </div>

        {/* Windows extract guide */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800/60 text-[11px] text-slate-400 space-y-1">
          <p className="font-semibold text-slate-300 flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-sky-400" /> Đồng bộ về máy vật lý Windows:
          </p>
          <p>Tệp tải về chứa chính xác cây thư mục và nội dung đã điền biểu mẫu. Giải nén vào <code className="text-slate-100 bg-slate-800 px-1 py-0.2 rounded">D:\</code> để tự động tích hợp.</p>
        </div>
      </div>

      {/* RIGHT COLUMN: DOCUMENT PREVIEW */}
      <div className="lg:col-span-7 bg-white rounded-lg border border-slate-300 shadow-sm flex flex-col justify-between h-[640px]">
        {/* HEADER */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
              <Eye className="w-4 h-4 text-blue-800" /> XEM TRƯỚC VĂN BẢN
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">Tệp đang chọn: <span className="font-mono text-blue-800 font-bold">{getActiveTemplateFilename()}</span></p>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded border border-slate-200">
            {getActiveTemplateTitle()}
          </span>
        </div>

        {/* PREVIEW CONTAINER */}
        <div className="p-5 flex-1 overflow-y-auto font-serif text-sm text-slate-800 bg-slate-50/50 leading-relaxed border-b border-slate-100 whitespace-pre-wrap">
          <div className="bg-white p-6 rounded-lg border border-slate-200/60 shadow-xs max-w-2xl mx-auto min-h-[480px]">
            {previewContent}
          </div>
        </div>

        {/* FOOTER ACTION / BATCH ASSISTANT */}
        <div className="p-4 bg-slate-50 rounded-b-lg border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-slate-900 text-blue-400 rounded-lg">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Trợ lý nén Windows (.bat)</p>
              <p className="text-[10px] text-slate-400">Tự động cấu hình cây thư mục ở máy của bạn</p>
            </div>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button
              type="button"
              id="copy-batch-script"
              onClick={copyBatchToClipboard}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-3 py-2 rounded text-xs font-bold transition-all active:scale-95 cursor-pointer"
            >
              {copiedBatch ? <Check className="w-3.5 h-3.5 text-blue-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedBatch ? 'Đã sao chép!' : 'Sao chép .BAT'}
            </button>
            <button
              type="button"
              id="download-case-files"
              onClick={() => onDownloadZip(selectedCase)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-xs font-bold shadow-md shadow-blue-500/10 transition-all active:scale-95 cursor-pointer uppercase tracking-wider"
            >
              <Download className="w-3.5 h-3.5" /> Tải Biểu Mẫu (.docx)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
