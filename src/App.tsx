/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  FolderSearch, 
  FolderHeart, 
  UserCheck, 
  Activity, 
  Sliders, 
  Layers, 
  Briefcase,
  ExternalLink,
  BookOpen,
  Info
} from 'lucide-react';
import { CaseFile, FIELD_FOLDERS } from './types';
import CaseForm from './components/CaseForm';
import Dashboard from './components/Dashboard';
import FolderTree from './components/FolderTree';
import { downloadCaseFolderZip } from './lib/zipGenerator';
import { DEFAULT_TEMPLATES } from './lib/defaultTemplates';
import { performReplacement } from './lib/caseUtils';
import { generateDocxBlob } from './lib/docxGenerator';

export default function App() {
  const [cases, setCases] = useState<CaseFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Tab states
  const [activeTab, setActiveTab] = useState<'dashboard' | 'explorer'>('dashboard');
  
  // Selected case for folder simulation
  const [selectedCase, setSelectedCase] = useState<CaseFile | null>(null);
  
  // Case currently being edited (null = mode is "create new case")
  const [editingCase, setEditingCase] = useState<CaseFile | null>(null);

  // Fetch all cases from the server
  const fetchCases = async () => {
    try {
      setIsLoading(true);
      setError('');
      const res = await fetch('/api/cases');
      if (!res.ok) throw new Error('Không thể đồng bộ dữ liệu từ server');
      const data = await res.json();
      setCases(data);
      
      // Auto-select the first case for folder simulation if nothing selected
      if (data.length > 0 && !selectedCase) {
        setSelectedCase(data[data.length - 1]); // default to latest
      }
    } catch (err: any) {
      console.error(err);
      setError('Lỗi kết nối cơ sở dữ liệu. Đang chạy ở chế độ offline.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  // Helper to automatically generate and export case documents directly to physical disk
  const autoExportCaseToDisk = async (caseObj: CaseFile) => {
    try {
      const filesToExport = [];
      for (const template of DEFAULT_TEMPLATES) {
        const replacedText = performReplacement(template.content, caseObj);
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

      const fieldFolder = FIELD_FOLDERS[caseObj.field];
      const caseFolder = `${caseObj.caseNumber}_GT-${caseObj.caseYearSuffix}`.replace('/', '_');

      const res = await fetch('/api/export-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldFolder,
          caseFolder,
          files: filesToExport,
          caseData: caseObj
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Yêu cầu xuất thư mục vật lý thất bại.');
      }

      const data = await res.json();
      return data.path;
    } catch (err: any) {
      console.error('Lỗi tự động tạo thư mục/biểu mẫu trên ổ cứng:', err);
      throw err;
    }
  };

  // Create or Update a Case
  const handleFormSubmit = async (formData: Omit<CaseFile, 'id' | 'createdAt' | 'status'>) => {
    try {
      let savedCase: CaseFile;
      if (editingCase) {
        // Mode: UPDATE
        const updatedCase: CaseFile = {
          ...editingCase,
          ...formData,
        };
        
        const res = await fetch(`/api/cases/${editingCase.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedCase),
        });

        if (!res.ok) throw new Error('Không thể cập nhật hồ sơ');
        savedCase = await res.json();
        
        setCases(prev => prev.map(c => c.id === savedCase.id ? savedCase : c));
        setSelectedCase(savedCase);
        setEditingCase(null); // Exit edit mode
      } else {
        // Mode: CREATE NEW
        const newCase: CaseFile = {
          ...formData,
          id: `case_${Date.now()}`,
          createdAt: new Date().toISOString(),
          status: {
            delivery: 'Đang giao',
            scan: 'Chưa',
            softwareEntered: 'Chưa',
            digitized: 'Chưa',
            archived: 'Chưa'
          }
        };

        const res = await fetch('/api/cases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newCase),
        });

        if (!res.ok) throw new Error('Không thể lưu hồ sơ mới');
        savedCase = await res.json();

        setCases(prev => [...prev, savedCase]);
        setSelectedCase(savedCase);
      }
      
      // Auto-trigger export to physical disk
      try {
        const physicalPath = await autoExportCaseToDisk(savedCase);
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (isLocal) {
          alert(`Đã lưu thành công dữ liệu hồ sơ và TỰ ĐỘNG TẠO THƯ MỤC VẬT LÝ kèm 8 file văn bản tại:\n${physicalPath}`);
        } else {
          alert(`Đã lưu hồ sơ thành công trên đám mây! Dữ liệu này sẽ tự động đồng bộ tức thì về ứng dụng Windows và tự động tạo thư mục kèm đầy đủ 8 file tài liệu trên ổ đĩa vật lý của bạn.`);
        }
      } catch (exportErr: any) {
        console.warn('Lỗi tự động tạo thư mục/văn bản vật lý:', exportErr);
        alert(`Dữ liệu hồ sơ đã được lưu, nhưng không thể tự động tạo thư mục trên ổ đĩa vật lý D:.\n\nChi tiết: ${exportErr.message || 'Môi trường không hỗ trợ.'}`);
      }

      // Flash tab to dashboard to view the result
      setActiveTab('dashboard');
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Lỗi thao tác dữ liệu.');
    }
  };

  // Quick Status Updates in Table
  const handleUpdateStatus = async (id: string, updatedFields: Partial<CaseFile['status']>) => {
    try {
      const caseToUpdate = cases.find(c => c.id === id);
      if (!caseToUpdate) return;

      const updatedCase: CaseFile = {
        ...caseToUpdate,
        status: {
          ...caseToUpdate.status,
          ...updatedFields
        }
      };

      const res = await fetch(`/api/cases/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCase),
      });

      if (!res.ok) throw new Error('Không thể lưu trạng thái');
      const savedCase = await res.json();

      setCases(prev => prev.map(c => c.id === id ? savedCase : c));
      if (selectedCase && selectedCase.id === id) {
        setSelectedCase(savedCase);
      }
    } catch (err) {
      console.error(err);
      alert('Không thể lưu cập nhật trạng thái.');
    }
  };

  // Delete Case
  const handleDeleteCase = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xoá hồ sơ giám định này? Toàn bộ tệp đính kèm và thư mục liên quan sẽ bị xoá khỏi danh mục.')) {
      return;
    }
    try {
      const res = await fetch(`/api/cases/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Không thể xoá hồ sơ');
      
      setCases(prev => prev.filter(c => c.id !== id));
      if (selectedCase && selectedCase.id === id) {
        const remaining = cases.filter(c => c.id !== id);
        setSelectedCase(remaining.length > 0 ? remaining[remaining.length - 1] : null);
      }
      if (editingCase && editingCase.id === id) {
        setEditingCase(null);
      }
    } catch (err) {
      console.error(err);
      alert('Lỗi khi xoá hồ sơ.');
    }
  };

  // Trigger Case edit mode
  const handleEditCase = (c: CaseFile) => {
    setEditingCase(c);
    // Scroll to form container for high visibility
    const el = document.getElementById('case-form-container');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  // Trigger folder simulation
  const handleSelectCaseFolder = (c: CaseFile) => {
    setSelectedCase(c);
    setActiveTab('explorer');
  };

  // Statistics calculations
  const totalCasesCount = cases.length;
  const duongvanCount = cases.filter(c => c.field === 'DUONGVAN').length;
  const tailieuCount = cases.filter(c => c.field === 'TAILIEU').length;
  const sungdanCount = cases.filter(c => c.field === 'SUNGDAN').length;

  const deliveredCount = cases.filter(c => c.status.delivery === 'Đã giao').length;
  const pendingCount = cases.filter(c => c.status.delivery === 'Đang giao').length;
  const scanCount = cases.filter(c => c.status.scan === 'Rồi').length;
  const archivedCount = cases.filter(c => c.status.archived === 'Rồi').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f1f5f9]" id="app-root">
      {/* HEADER SECTION */}
      <header className="bg-[#1e3a8a] text-white border-b border-slate-300 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 text-blue-200 text-xs font-semibold uppercase tracking-wider mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Phòng Kỹ Thuật Hình Sự - Công An Tỉnh Khánh Hòa
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-wide font-sans text-white uppercase">
                QUẢN LÝ HỒ SƠ GIÁM ĐỊNH
              </h1>
              <p className="text-xs text-blue-100/80 mt-1">
                Hệ thống số hóa hồ sơ vụ việc, tự động tạo thư mục vật lý và điền văn bản biểu mẫu mẫu chuẩn Bộ Công an.
              </p>
            </div>
            
            {/* Server connection info */}
            <div className="flex items-center gap-2.5 bg-blue-950/80 px-4 py-2 rounded-lg border border-blue-800 text-xs font-mono text-slate-100">
              <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
              <div>
                <p className="font-bold text-slate-100">Hệ thống: 3090</p>
                <p className="text-[10px] text-blue-200">Tailscale: Active</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* STATS OVERVIEW PANEL (BENTO PATTERN) */}
      <section className="bg-slate-50 border-b border-slate-200 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {/* Total */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between border-l-4 border-l-slate-400">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng Vụ Việc</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-slate-800">{totalCasesCount}</span>
                <span className="text-xs text-slate-400">vụ án</span>
              </div>
            </div>

            {/* Đường Vân */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between border-l-4 border-l-[#1e3a8a]">
              <span className="text-xs font-bold text-[#1e3a8a] uppercase tracking-wider">Đường Vân</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-[#1e3a8a]">{duongvanCount}</span>
                <span className="text-xs text-slate-400">hồ sơ</span>
              </div>
            </div>

            {/* Tài Liệu */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between border-l-4 border-l-blue-500">
              <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Tài Liệu</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-blue-700">{tailieuCount}</span>
                <span className="text-xs text-slate-400">hồ sơ</span>
              </div>
            </div>

            {/* Súng Đạn */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between border-l-4 border-l-amber-500">
              <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">Súng - Đạn</span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-bold text-amber-700">{sungdanCount}</span>
                <span className="text-xs text-slate-400">hồ sơ</span>
              </div>
            </div>

            {/* Completion metrics */}
            <div className="bg-[#1e3a8a] text-white p-4 rounded-lg border border-blue-900 shadow-xs col-span-2 md:col-span-1 flex flex-col justify-between">
              <span className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">Tiến Độ Số Hóa</span>
              <div className="space-y-1 mt-2 text-xs">
                <div className="flex justify-between text-[11px]">
                  <span className="text-blue-100">Đã giao:</span>
                  <span className="font-bold text-emerald-400">{deliveredCount}/{totalCasesCount}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-blue-100">Đã SCAN:</span>
                  <span className="font-bold text-sky-400">{scanCount}/{totalCasesCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 w-full">
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-3 text-sm">
            <Info className="w-5 h-5 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          
          {/* LEFT PANEL: DATA ENTRY FORM (COL SPAN 5) */}
          <div className="xl:col-span-5 space-y-6">
            <div className="bg-[#1e3a8a] text-white p-3.5 rounded-t-lg shadow-sm border-b border-blue-900 flex justify-between items-center">
              <div>
                <h3 className="font-bold tracking-wide text-xs uppercase text-white">
                  {editingCase ? 'CHẾ ĐỘ: CẬP NHẬT HỒ SƠ' : 'CHẾ ĐỘ: NHẬP LIỆU HỒ SƠ'}
                </h3>
                <p className="text-[10px] text-blue-200">
                  {editingCase 
                    ? `Đang sửa vụ việc số ${editingCase.caseNumber}/GT-${editingCase.caseYearSuffix}` 
                    : 'Nhập thông tin ban đầu để tạo cây thư mục và 8 file Word.'}
                </p>
              </div>

              {editingCase && (
                <button
                  type="button"
                  id="cancel-edit-btn"
                  onClick={() => setEditingCase(null)}
                  className="bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer uppercase tracking-wider"
                >
                  Hủy Sửa
                </button>
              )}
            </div>

            <CaseForm 
              onSubmit={handleFormSubmit} 
              initialData={editingCase || undefined} 
              key={editingCase ? editingCase.id : 'new-case-form'} 
            />
          </div>

          {/* RIGHT PANEL: DASHBOARD & WORKSPACE PREVIEWS (COL SPAN 7) */}
          <div className="xl:col-span-7 space-y-6">
            
            {/* WORKSPACE NAVIGATION TABS */}
            <div className="border-b border-slate-300 flex items-center justify-between">
              <div className="flex gap-4">
                <button
                  type="button"
                  id="tab-dashboard-btn"
                  onClick={() => setActiveTab('dashboard')}
                  className={`pb-2.5 text-xs font-bold border-b-2 uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'dashboard'
                      ? 'border-[#1e3a8a] text-[#1e3a8a]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5 text-blue-600" />
                  Bảng Quản Lý Tình Trạng ({cases.length})
                </button>

                <button
                  type="button"
                  id="tab-explorer-btn"
                  disabled={!selectedCase}
                  onClick={() => setActiveTab('explorer')}
                  className={`pb-2.5 text-xs font-bold border-b-2 uppercase tracking-wider transition-all flex items-center gap-2 ${
                    !selectedCase ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    activeTab === 'explorer'
                      ? 'border-[#1e3a8a] text-[#1e3a8a]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                  title={!selectedCase ? 'Vui lòng thêm ít nhất 1 hồ sơ' : ''}
                >
                  <FolderSearch className="w-3.5 h-3.5 text-blue-600" />
                  Mô Phỏng Thư Mục & Biểu Mẫu
                </button>
              </div>

              {selectedCase && (
                <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                  <span>Vụ số:</span>
                  <span className="font-bold text-slate-700 bg-white border border-slate-300 px-2 py-0.5 rounded shadow-xs">
                    {selectedCase.caseNumber}/GT-{selectedCase.caseYearSuffix}
                  </span>
                </div>
              )}
            </div>

            {/* TAB CONTENT PANES */}
            <div className="transition-all duration-200">
              {activeTab === 'dashboard' ? (
                <Dashboard
                  cases={cases}
                  onUpdateStatus={handleUpdateStatus}
                  onEditCase={handleEditCase}
                  onDeleteCase={handleDeleteCase}
                  onSelectCaseFolder={handleSelectCaseFolder}
                  onDownloadZip={downloadCaseFolderZip}
                />
              ) : (
                selectedCase && (
                  <FolderTree
                    selectedCase={selectedCase}
                    onDownloadZip={downloadCaseFolderZip}
                  />
                )
              )}
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER SECTION */}
      <footer className="bg-white border-t border-slate-300 py-4 mt-12 text-center text-[11px] text-slate-500 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 Phòng Kỹ thuật hình sự - Công an tỉnh Khánh Hòa. Mọi quyền được bảo lưu.</p>
          <p className="font-mono text-[10px] text-slate-400">
            Hệ thống: forensic_db_v1 | Status: Healthy
          </p>
        </div>
      </footer>
    </div>
  );
}
