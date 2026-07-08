/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  FolderDown, 
  Edit, 
  Trash2, 
  Plus, 
  FolderOpen,
  CheckCircle2, 
  XCircle, 
  FileSpreadsheet,
  Layers
} from 'lucide-react';
import { CaseFile, CaseField, FIELD_LABELS } from '../types';

interface DashboardProps {
  cases: CaseFile[];
  onUpdateStatus: (id: string, updatedFields: Partial<CaseFile['status']>) => void;
  onEditCase: (c: CaseFile) => void;
  onDeleteCase: (id: string) => void;
  onSelectCaseFolder: (c: CaseFile) => void;
  onDownloadZip: (c: CaseFile) => void;
}

export default function Dashboard({
  cases,
  onUpdateStatus,
  onEditCase,
  onDeleteCase,
  onSelectCaseFolder,
  onDownloadZip
}: DashboardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedField, setSelectedField] = useState<CaseField | 'ALL'>('ALL');
  const [editingArchiveId, setEditingArchiveId] = useState<string | null>(null);
  const [archiveInputValue, setArchiveInputValue] = useState('');

  // 1. Filtering and Searching
  const filteredCases = cases.filter(c => {
    const matchesSearch = 
      `${c.caseNumber}/GT-${c.caseYearSuffix}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.brief.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.regNumber.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesField = selectedField === 'ALL' || c.field === selectedField;
    
    return matchesSearch && matchesField;
  });

  // Toggle helpers
  const handleToggleDelivery = (c: CaseFile) => {
    const nextVal = c.status.delivery === 'Đang giao' ? 'Đã giao' : 'Đang giao';
    onUpdateStatus(c.id, { delivery: nextVal });
  };

  const handleToggleScan = (c: CaseFile) => {
    const nextVal = c.status.scan === 'Rồi' ? 'Chưa' : 'Rồi';
    onUpdateStatus(c.id, { scan: nextVal });
  };

  const handleToggleSoftware = (c: CaseFile) => {
    const nextVal = c.status.softwareEntered === 'Rồi' ? 'Chưa' : 'Rồi';
    onUpdateStatus(c.id, { softwareEntered: nextVal });
  };

  const handleToggleDigitized = (c: CaseFile) => {
    const nextVal = c.status.digitized === 'Rồi' ? 'Chưa' : 'Rồi';
    onUpdateStatus(c.id, { digitized: nextVal });
  };

  const handleToggleArchived = (c: CaseFile) => {
    const nextVal = c.status.archived === 'Rồi' ? 'Chưa' : 'Rồi';
    onUpdateStatus(c.id, { archived: nextVal });
  };

  // Archive No (Số lưu) inline edit triggers
  const startEditArchive = (c: CaseFile) => {
    setEditingArchiveId(c.id);
    setArchiveInputValue(c.status.archiveNo || '');
  };

  const saveArchiveNo = (id: string) => {
    onUpdateStatus(id, { archiveNo: archiveInputValue.trim() || undefined });
    setEditingArchiveId(null);
  };

  const getFieldBadgeClass = (field: CaseField) => {
    switch (field) {
      case 'DUONGVAN': return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'TAILIEU': return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'SUNGDAN': return 'bg-amber-50 text-amber-700 border-amber-200';
    }
  };

  return (
    <div className="space-y-6" id="dashboard-main-container">
      {/* FILTER PANEL */}
      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm kiếm theo Số vụ, Trích yếu, Số đăng ký..."
            className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 focus:border-[#1e3a8a] focus:ring-1 focus:ring-[#1e3a8a]/20 focus:outline-none text-sm"
          />
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Lọc lĩnh vực:
          </span>
          <button
            id="filter-all-btn"
            onClick={() => setSelectedField('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
              selectedField === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Tất cả ({cases.length})
          </button>
          {Object.entries(FIELD_LABELS).map(([key, label]) => {
            const count = cases.filter(c => c.field === key).length;
            return (
              <button
                key={key}
                id={`filter-${key.toLowerCase()}-btn`}
                onClick={() => setSelectedField(key as CaseField)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  selectedField === key
                    ? 'bg-[#1e3a8a] text-white border-[#1e3a8a] shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* DASHBOARD TABLE */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {filteredCases.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Layers className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-semibold text-base text-slate-500">Chưa có hồ sơ giám định nào</p>
            <p className="text-xs mt-1">Vui lòng nhập thông tin hồ sơ ban đầu ở biểu mẫu bên cạnh để bắt đầu.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" id="dashboard-table">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-4 px-4 font-semibold">Mã Vụ</th>
                  <th className="py-4 px-4 font-semibold">Thông tin chung</th>
                  <th className="py-4 px-4 font-semibold">Lĩnh vực</th>
                  <th className="py-4 px-4 font-semibold">Tình trạng giao</th>
                  <th className="py-4 px-4 font-semibold">Số lưu</th>
                  <th className="py-4 px-3 text-center font-semibold">SCAN</th>
                  <th className="py-4 px-3 text-center font-semibold">Nhập PM</th>
                  <th className="py-4 px-3 text-center font-semibold">Số hoá</th>
                  <th className="py-4 px-3 text-center font-semibold">Nộp lưu</th>
                  <th className="py-4 px-4 text-right font-semibold">Tác vụ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCases.map((c) => {
                  const caseFolderLabel = `${c.caseNumber}/GT-${c.caseYearSuffix}`;
                  
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/50 transition-colors group" id={`case-row-${c.id}`}>
                      {/* Số Vụ / Mã Vụ */}
                      <td className="py-4 px-4 font-mono font-bold text-slate-800">
                        <div className="flex flex-col">
                          <span className="text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 text-xs w-fit font-bold">
                            Vụ số: {caseFolderLabel}
                          </span>
                          <span className="text-[10px] text-slate-400 mt-1 font-normal">Đăng ký: {c.regNumber}</span>
                        </div>
                      </td>

                      {/* Trích yếu nội dung */}
                      <td className="py-4 px-4 max-w-xs md:max-w-md">
                        <p className="font-semibold text-slate-700 line-clamp-2 leading-relaxed" title={c.brief}>
                          {c.brief}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-2">
                          <span>GĐV: <span className="font-medium text-slate-600">{c.examiners[0]?.name || 'Chưa phân công'}</span></span>
                          <span>|</span>
                          <span>QĐ lập: <span className="font-mono text-slate-600">#{c.createDecisionNo}</span></span>
                        </p>
                      </td>

                      {/* Lĩnh vực */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${getFieldBadgeClass(c.field)}`}>
                          {FIELD_LABELS[c.field]}
                        </span>
                      </td>

                      {/* Tình trạng giao */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          id={`toggle-delivery-${c.id}`}
                          onClick={() => handleToggleDelivery(c)}
                          className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer active:scale-95 transition-all ${
                            c.status.delivery === 'Đã giao'
                              ? 'bg-green-50 text-[#166534] border-green-200'
                              : 'bg-red-50 text-[#991b1b] border-red-200'
                          }`}
                        >
                          {c.status.delivery}
                        </button>
                      </td>

                      {/* Số lưu */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {editingArchiveId === c.id ? (
                          <div className="flex items-center gap-1.5 animate-fade-in">
                            <input
                              type="text"
                              id={`archive-input-${c.id}`}
                              value={archiveInputValue}
                              onChange={(e) => setArchiveInputValue(e.target.value)}
                              placeholder="Nhập số..."
                              className="w-24 px-2 py-1 rounded border border-[#1e3a8a] focus:outline-none text-xs"
                            />
                            <button
                              type="button"
                              id={`save-archive-${c.id}`}
                              onClick={() => saveArchiveNo(c.id)}
                              className="bg-[#1e3a8a] text-white p-1 rounded hover:bg-blue-900"
                              title="Lưu"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              id={`cancel-archive-${c.id}`}
                              onClick={() => setEditingArchiveId(null)}
                              className="bg-slate-100 text-slate-500 p-1 rounded hover:bg-slate-200"
                              title="Hủy"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : c.status.archiveNo ? (
                          <div className="flex items-center gap-1.5 group/archive">
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                              {c.status.archiveNo}
                            </span>
                            <button
                              type="button"
                              id={`edit-archive-${c.id}`}
                              onClick={() => startEditArchive(c)}
                              className="text-slate-400 hover:text-blue-600 p-1 rounded transition-all opacity-0 group-hover/archive:opacity-100"
                              title="Sửa số lưu"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            id={`add-archive-${c.id}`}
                            onClick={() => startEditArchive(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-blue-700 bg-blue-50/50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 transition-all cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> Thêm
                          </button>
                        )}
                      </td>

                      {/* SCAN */}
                      <td className="py-4 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          id={`toggle-scan-${c.id}`}
                          onClick={() => handleToggleScan(c)}
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-all active:scale-95 ${
                            c.status.scan === 'Rồi'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          {c.status.scan}
                        </button>
                      </td>

                      {/* Nhập PM */}
                      <td className="py-4 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          id={`toggle-software-${c.id}`}
                          onClick={() => handleToggleSoftware(c)}
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-all active:scale-95 ${
                            c.status.softwareEntered === 'Rồi'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          {c.status.softwareEntered}
                        </button>
                      </td>

                      {/* Số hoá */}
                      <td className="py-4 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          id={`toggle-digitized-${c.id}`}
                          onClick={() => handleToggleDigitized(c)}
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-all active:scale-95 ${
                            c.status.digitized === 'Rồi'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          {c.status.digitized}
                        </button>
                      </td>

                      {/* Nộp lưu */}
                      <td className="py-4 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          id={`toggle-archived-${c.id}`}
                          onClick={() => handleToggleArchived(c)}
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-all active:scale-95 ${
                            c.status.archived === 'Rồi'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                          }`}
                        >
                          {c.status.archived}
                        </button>
                      </td>

                      {/* Tác vụ */}
                      <td className="py-4 px-4 whitespace-nowrap text-right">
                        <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                          {/* Folder tree visualizer */}
                          <button
                            type="button"
                            id={`view-folder-${c.id}`}
                            onClick={() => onSelectCaseFolder(c)}
                            className="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg transition-all"
                            title="Xem cấu trúc thư mục D:/"
                          >
                            <FolderOpen className="w-4 h-4" />
                          </button>
                          
                          {/* Download Zip */}
                          <button
                            type="button"
                            id={`download-zip-${c.id}`}
                            onClick={() => onDownloadZip(c)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            title="Tải trọn bộ 8 biểu mẫu hồ sơ (.zip)"
                          >
                            <FolderDown className="w-4 h-4" />
                          </button>

                          {/* Edit Full Case */}
                          <button
                            type="button"
                            id={`edit-case-${c.id}`}
                            onClick={() => onEditCase(c)}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                            title="Chỉnh sửa thông tin hồ sơ"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete Case */}
                          <button
                            type="button"
                            id={`delete-case-${c.id}`}
                            onClick={() => onDeleteCase(c.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                            title="Xoá hồ sơ này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
