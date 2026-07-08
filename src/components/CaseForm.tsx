/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Fingerprint, 
  FileText, 
  Target, 
  Plus, 
  Trash2, 
  CheckCircle, 
  AlertCircle 
} from 'lucide-react';
import { CaseFile, CaseField, Examiner, Leader } from '../types';
import { getCaseYearSuffix, generateRegNumber } from '../lib/caseUtils';

interface CaseFormProps {
  onSubmit: (newCase: Omit<CaseFile, 'id' | 'createdAt' | 'status'>) => void | Promise<void>;
  initialData?: CaseFile;
  key?: React.Key;
}

const RANK_OPTIONS = ['Trung uý', 'Thượng uý', 'Đại uý', 'Thiếu tá', 'Trung tá', 'Thượng tá'];
const LEADER_RANK_OPTIONS = ['Thiếu tá', 'Trung tá', 'Thượng tá', 'Đại tá'];
const POSITION_OPTIONS = ['Cán bộ', 'Phó Đội trưởng', 'Đội trưởng', 'Phó Trưởng phòng'];
const LEADER_POSITION_OPTIONS = ['Trưởng phòng', 'Phó Trưởng phòng'];

export default function CaseForm({ onSubmit, initialData }: CaseFormProps) {
  // 1. Core State
  const [field, setField] = useState<CaseField>(initialData?.field || 'DUONGVAN');
  const [decisionNo, setDecisionNo] = useState(initialData?.decisionNo || '');
  const [agencyType, setAgencyType] = useState<'Cơ quan Cảnh sát điều tra Công an tỉnh Khánh Hoà' | 'Khác'>(
    initialData?.requestingAgency || 'Cơ quan Cảnh sát điều tra Công an tỉnh Khánh Hoà'
  );
  const [agencyOther, setAgencyOther] = useState(initialData?.requestingAgencyOther || '');
  const [caseNumber, setCaseNumber] = useState<string>(initialData ? String(initialData.caseNumber) : '');
  const [receivedDate, setReceivedDate] = useState(initialData?.receivedDate || '');
  
  // Date check logic
  const [isOpenDateReceived, setIsOpenDateReceived] = useState(initialData ? initialData.isOpenDateReceived : true);
  const [isOpenDateStart, setIsOpenDateStart] = useState(initialData ? initialData.isOpenDateStart : false);
  
  const [brief, setBrief] = useState(initialData?.brief || '');
  const [regIndex, setRegIndex] = useState<string>(initialData ? String(initialData.regNumberIndex) : '');
  const [createDecisionNo, setCreateDecisionNo] = useState<string>(initialData ? String(initialData.createDecisionNo) : '');

  // 2. Forensic Work State
  const [startDate, setStartDate] = useState(initialData?.startDate || '');
  const [endDate, setEndDate] = useState(initialData?.endDate || '');

  // Examiners (max 3 total, start with 1)
  const [examiners, setExaminers] = useState<Examiner[]>(
    initialData?.examiners || [{ name: '', rank: 'Đại uý', position: 'Cán bộ' }]
  );

  // Assistants (max 2 total, start with 1 empty, but let user add or clear)
  const [assistants, setAssistants] = useState<string[]>(
    initialData?.assistants || ['']
  );

  // Leader Sign
  const [leaderRank, setLeaderRank] = useState(initialData?.leader.rank || 'Trung tá');
  const [leaderName, setLeaderName] = useState(initialData?.leader.name || '');
  const [leaderPosition, setLeaderPosition] = useState<'Trưởng phòng' | 'Phó Trưởng phòng'>(
    initialData?.leader.position as any || 'Phó Trưởng phòng'
  );

  // 3. Calculated Previews
  const [caseYear, setCaseYear] = useState('');
  const [previewRegNo, setPreviewRegNo] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Handle single-choice check logic for "Ngày mở hồ sơ"
  const handleTickReceived = (checked: boolean) => {
    if (checked) {
      setIsOpenDateReceived(true);
      setIsOpenDateStart(false);
    } else {
      setIsOpenDateReceived(false);
      setIsOpenDateStart(true);
    }
  };

  const handleTickStart = (checked: boolean) => {
    if (checked) {
      setIsOpenDateStart(true);
      setIsOpenDateReceived(false);
    } else {
      setIsOpenDateStart(false);
      setIsOpenDateReceived(true);
    }
  };

  // Recalculate caseYear suffix and Registration number preview
  useEffect(() => {
    if (receivedDate) {
      const suffix = getCaseYearSuffix(receivedDate);
      setCaseYear(suffix);
      
      const idxNum = parseInt(regIndex) || 0;
      const reg = generateRegNumber(idxNum, receivedDate);
      setPreviewRegNo(reg);
    } else {
      setCaseYear('');
      setPreviewRegNo('');
    }
  }, [receivedDate, regIndex]);

  // Handle Dynamic Examiners (+ button, max 3)
  const addExaminer = () => {
    if (examiners.length < 3) {
      setExaminers([...examiners, { name: '', rank: 'Đại uý', position: 'Cán bộ' }]);
    }
  };

  const removeExaminer = (index: number) => {
    if (examiners.length > 1) {
      setExaminers(examiners.filter((_, i) => i !== index));
    }
  };

  const updateExaminer = (index: number, key: keyof Examiner, value: string) => {
    const updated = [...examiners];
    updated[index] = { ...updated[index], [key]: value };
    setExaminers(updated);
  };

  // Handle Dynamic Assistants (+ button, max 2)
  const addAssistant = () => {
    if (assistants.length < 2) {
      setAssistants([...assistants, '']);
    }
  };

  const removeAssistant = (index: number) => {
    if (assistants.length > 1) {
      setAssistants(assistants.filter((_, i) => i !== index));
    } else {
      setAssistants(['']); // Reset to single empty
    }
  };

  const updateAssistant = (index: number, value: string) => {
    const updated = [...assistants];
    updated[index] = value;
    setAssistants(updated);
  };

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Validations
    if (!decisionNo.trim()) return setErrorMsg('Vui lòng nhập Quyết định trưng cầu số.');
    if (agencyType === 'Khác' && !agencyOther.trim()) return setErrorMsg('Vui lòng điền tên cơ quan trưng cầu khác.');
    if (!caseNumber || isNaN(Number(caseNumber)) || Number(caseNumber) <= 0) {
      return setErrorMsg('Số vụ phải là số tự nhiên lớn hơn 0.');
    }
    if (!receivedDate) return setErrorMsg('Vui lòng chọn Ngày nhận.');
    if (!brief.trim()) return setErrorMsg('Vui lòng nhập nội dung trích yếu.');
    if (!regIndex || isNaN(Number(regIndex)) || Number(regIndex) <= 0) {
      return setErrorMsg('Số đăng ký phải bắt đầu bằng một số tự nhiên lớn hơn 0.');
    }
    if (!createDecisionNo || isNaN(Number(createDecisionNo)) || Number(createDecisionNo) <= 0) {
      return setErrorMsg('Quyết định lập số phải là số tự nhiên lớn hơn 0.');
    }
    if (!startDate) return setErrorMsg('Vui lòng chọn Ngày bắt đầu thời hạn giám định.');
    if (!endDate) return setErrorMsg('Vui lòng chọn Ngày kết thúc thời hạn giám định.');

    // Dates check: opening date box must be checked
    if (!isOpenDateReceived && !isOpenDateStart) {
      return setErrorMsg('Bắt buộc phải chọn 1 ngày làm "Ngày mở hồ sơ" (Ngày nhận hoặc Ngày bắt đầu).');
    }

    // Examiners names check
    for (let i = 0; i < examiners.length; i++) {
      if (!examiners[i].name.trim()) {
        return setErrorMsg(`Vui lòng nhập họ tên cho Giám định viên thứ ${i + 1}.`);
      }
    }

    // Assistants check: filter empty ones out for the final payload
    const finalAssistants = assistants.map(a => a.trim()).filter(a => a !== '');
    if (finalAssistants.length === 0) {
      return setErrorMsg('Vui lòng nhập ít nhất 1 trợ lý giám định.');
    }

    if (!leaderName.trim()) return setErrorMsg('Vui lòng nhập Họ và tên lãnh đạo ký.');

    // Enforce year suffix matches computed suffix
    const suffix = getCaseYearSuffix(receivedDate);
    const computedRegNo = generateRegNumber(Number(regIndex), receivedDate);

    // Call onSubmit
    onSubmit({
      field,
      decisionNo: decisionNo.trim(),
      requestingAgency: agencyType,
      requestingAgencyOther: agencyType === 'Khác' ? agencyOther.trim() : undefined,
      caseNumber: parseInt(caseNumber),
      caseYearSuffix: suffix,
      receivedDate,
      isOpenDateReceived,
      brief: brief.trim(),
      regNumberIndex: parseInt(regIndex),
      regNumber: computedRegNo,
      createDecisionNo: parseInt(createDecisionNo),
      startDate,
      isOpenDateStart,
      endDate,
      examiners: examiners.map(e => ({ ...e, name: e.name.trim() })),
      assistants: finalAssistants,
      leader: {
        rank: leaderRank,
        name: leaderName.trim(),
        position: leaderPosition
      }
    });

    // Reset fields if it's a new entry (optional, handled by parent)
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-8" id="case-form-container">
      {/* 1. LĨNH VỰC GIÁM ĐỊNH */}
      <div className="bg-white p-5 rounded-lg border border-slate-300 shadow-sm">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Lĩnh vực Giám định</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            id="field-duong-van-btn"
            onClick={() => setField('DUONGVAN')}
            className={`flex items-center gap-4 p-5 rounded-lg border text-left transition-all cursor-pointer ${
              field === 'DUONGVAN'
                ? 'border-[#1e3a8a] bg-blue-50/50 text-[#1e3a8a] ring-2 ring-[#1e3a8a]/10'
                : 'border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className={`p-3 rounded-lg ${field === 'DUONGVAN' ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-500'}`}>
              <Fingerprint className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-base">Đường vân</p>
              <p className="text-xs text-slate-400">Hồ sơ vân tay, vân chân</p>
            </div>
          </button>

          <button
            type="button"
            id="field-tai-lieu-btn"
            onClick={() => setField('TAILIEU')}
            className={`flex items-center gap-4 p-5 rounded-lg border text-left transition-all cursor-pointer ${
              field === 'TAILIEU'
                ? 'border-[#1e3a8a] bg-blue-50/50 text-[#1e3a8a] ring-2 ring-[#1e3a8a]/10'
                : 'border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className={`p-3 rounded-lg ${field === 'TAILIEU' ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-500'}`}>
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-base">Tài liệu</p>
              <p className="text-xs text-slate-400">Giấy tờ, chữ ký, con dấu</p>
            </div>
          </button>

          <button
            type="button"
            id="field-sung-dan-btn"
            onClick={() => setField('SUNGDAN')}
            className={`flex items-center gap-4 p-5 rounded-lg border text-left transition-all cursor-pointer ${
              field === 'SUNGDAN'
                ? 'border-[#1e3a8a] bg-blue-50/50 text-[#1e3a8a] ring-2 ring-[#1e3a8a]/10'
                : 'border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <div className={`p-3 rounded-lg ${field === 'SUNGDAN' ? 'bg-[#1e3a8a] text-white' : 'bg-slate-100 text-slate-500'}`}>
              <Target className="w-6 h-6" />
            </div>
            <div>
              <p className="font-semibold text-base">Súng - đạn</p>
              <p className="text-xs text-slate-400">Vũ khí quân dụng, vỏ đạn</p>
            </div>
          </button>
        </div>
      </div>

      {/* 2. KHU VỰC: THÔNG TIN HỒ SƠ */}
      <div className="bg-white p-5 rounded-lg border border-slate-300 shadow-sm space-y-6">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
            <span className="w-2.5 h-5 bg-[#1e3a8a] rounded-xs inline-block"></span>
            I. THÔNG TIN HỒ SƠ
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Quyết định trưng cầu số */}
          <div className="space-y-1">
            <label htmlFor="decision-no" className="block text-sm font-medium text-slate-700">Quyết định trưng cầu số <span className="text-rose-500">*</span></label>
            <input
              type="text"
              id="decision-no"
              required
              value={decisionNo}
              onChange={(e) => setDecisionNo(e.target.value)}
              placeholder="Ví dụ: 124/QĐ-TC-CSĐT"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm"
            />
          </div>

          {/* Cơ quan trưng cầu */}
          <div className="space-y-1">
            <label htmlFor="requesting-agency" className="block text-sm font-medium text-slate-700">Cơ quan trưng cầu <span className="text-rose-500">*</span></label>
            <div className="flex gap-3">
              <select
                id="requesting-agency"
                value={agencyType}
                onChange={(e: any) => setAgencyType(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm bg-white"
              >
                <option value="Cơ quan Cảnh sát điều tra Công an tỉnh Khánh Hoà">Cơ quan CSĐT Công an tỉnh Khánh Hoà</option>
                <option value="Khác">Cơ quan trưng cầu Khác</option>
              </select>

              {agencyType === 'Khác' && (
                <input
                  type="text"
                  id="requesting-agency-other"
                  required
                  value={agencyOther}
                  onChange={(e) => setAgencyOther(e.target.value)}
                  placeholder="Nhập tên cơ quan..."
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm animate-fade-in"
                />
              )}
            </div>
          </div>

          {/* Vụ số x/GT-yy */}
          <div className="space-y-1">
            <label htmlFor="case-number" className="block text-sm font-medium text-slate-700">Vụ số <span className="text-rose-500">*</span></label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="number"
                  id="case-number"
                  required
                  min="1"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  placeholder="Nhập số tự nhiên x"
                  className="w-full pl-4 pr-12 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                  /GT
                </span>
              </div>
              
              {caseYear && (
                <div className="bg-blue-50 border border-blue-200 px-4 py-2.5 rounded-lg text-blue-800 font-mono text-sm font-bold flex items-center shadow-xs">
                  -{caseYear}
                </div>
              )}
            </div>
            {receivedDate ? (
              <p className="text-xs text-slate-400 font-mono mt-1">
                Tự động xác định từ Ngày nhận: {caseNumber || 'x'}/GT-{caseYear}
              </p>
            ) : (
              <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                <AlertCircle className="w-3.5 h-3.5" /> Vui lòng điền Ngày nhận để xác định năm 'yy'
              </p>
            )}
          </div>

          {/* Ngày nhận & Hộp tick ngày mở hồ sơ */}
          <div className="space-y-1">
            <label htmlFor="received-date" className="block text-sm font-medium text-slate-700">Ngày nhận <span className="text-rose-500">*</span></label>
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
              <input
                type="date"
                id="received-date"
                required
                value={receivedDate}
                onChange={(e) => setReceivedDate(e.target.value)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm bg-white flex-1"
              />
              <label htmlFor="tick-open-received" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer transition-all">
                <input
                  type="checkbox"
                  id="tick-open-received"
                  checked={isOpenDateReceived}
                  onChange={(e) => handleTickReceived(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-600 select-none">Chọn làm ngày mở hồ sơ</span>
              </label>
            </div>
          </div>

          {/* Số đăng ký (aGTmmyy/511CH) */}
          <div className="space-y-1">
            <label htmlFor="reg-index" className="block text-sm font-medium text-slate-700">Số đăng ký (Phần số 'a') <span className="text-rose-500">*</span></label>
            <div className="flex items-center gap-3">
              <input
                type="number"
                id="reg-index"
                required
                min="1"
                value={regIndex}
                onChange={(e) => setRegIndex(e.target.value)}
                placeholder="Nhập số tự nhiên a"
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm"
              />
              {previewRegNo && (
                <div className="bg-slate-50 border border-slate-200 px-4 py-2.5 rounded-lg font-mono text-xs text-slate-700 flex flex-col justify-center shadow-xs">
                  <span className="text-[10px] text-slate-400 uppercase font-sans font-semibold">Mã Đăng ký</span>
                  <span className="font-semibold text-blue-800 text-sm">{previewRegNo}</span>
                </div>
              )}
            </div>
            {!receivedDate && (
              <p className="text-xs text-amber-500 mt-1">
                Vui lòng điền Ngày nhận để hiển thị mã đăng ký hoàn chỉnh (aGTmmyy/511CH).
              </p>
            )}
          </div>

          {/* Quyết định lập số */}
          <div className="space-y-1">
            <label htmlFor="create-decision-no" className="block text-sm font-medium text-slate-700">Quyết định lập số <span className="text-rose-500">*</span></label>
            <input
              type="number"
              id="create-decision-no"
              required
              min="1"
              value={createDecisionNo}
              onChange={(e) => setCreateDecisionNo(e.target.value)}
              placeholder="Nhập số tự nhiên quyết định"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm"
            />
          </div>
        </div>

        {/* Trích yếu */}
        <div className="space-y-1">
          <label htmlFor="brief" className="block text-sm font-medium text-slate-700">Trích yếu nội dung vụ việc <span className="text-rose-500">*</span></label>
          <textarea
            id="brief"
            required
            rows={3}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="Ví dụ: Giám định dấu vết đường vân thu thập được tại hiện trường vụ trộm cắp tài sản xảy ra ngày..."
            className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm resize-none"
          />
        </div>
      </div>

      {/* 3. KHU VỰC: CÔNG TÁC GIÁM ĐỊNH */}
      <div className="bg-white p-5 rounded-lg border border-slate-300 shadow-sm space-y-6">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
            <span className="w-2.5 h-5 bg-[#1e3a8a] rounded-xs inline-block"></span>
            II. CÔNG TÁC GIÁM ĐỊNH
          </h2>
        </div>

        {/* THỜI HẠN */}
        <div className="space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-l-2 border-blue-600 pl-2">Thời hạn giám định</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-4 rounded-lg border border-slate-200">
            {/* Ngày bắt đầu */}
            <div className="space-y-1">
              <label htmlFor="start-date" className="block text-xs font-semibold text-slate-600">Ngày bắt đầu <span className="text-rose-500">*</span></label>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                <input
                  type="date"
                  id="start-date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm bg-white flex-1"
                />
                <label htmlFor="tick-open-start" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 cursor-pointer hover:bg-slate-50 transition-all">
                  <input
                    type="checkbox"
                    id="tick-open-start"
                    checked={isOpenDateStart}
                    onChange={(e) => handleTickStart(e.target.checked)}
                    className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-[#1e3a8a] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-slate-600 select-none">Chọn làm ngày mở hồ sơ</span>
                </label>
              </div>
            </div>

            {/* Ngày kết thúc */}
            <div className="space-y-1">
              <label htmlFor="end-date" className="block text-xs font-semibold text-slate-600">Ngày kết thúc <span className="text-rose-500">*</span></label>
              <input
                type="date"
                id="end-date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/10 outline-none transition-all text-sm bg-white"
              />
            </div>
          </div>
          {(!isOpenDateReceived && !isOpenDateStart) && (
            <p className="text-xs text-rose-500 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Bắt buộc chọn 1 ngày mở hồ sơ (ở Ngày nhận hoặc Ngày bắt đầu).
            </p>
          )}
        </div>

        {/* PHÂN CÔNG */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          {/* GIÁM ĐỊNH VIÊN (GĐV) */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-l-2 border-blue-600 pl-2">Giám định viên</h4>
              {examiners.length < 3 && (
                <button
                  type="button"
                  id="add-examiner-btn"
                  onClick={addExaminer}
                  className="flex items-center gap-1 text-xs text-blue-700 hover:text-blue-800 font-bold bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1.5 rounded transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm GĐV
                </button>
              )}
            </div>

            <div className="space-y-4">
              {examiners.map((gdv, idx) => (
                <div 
                  key={idx} 
                  className="bg-slate-50/50 p-4 rounded-lg border border-slate-200 space-y-3 relative group animate-fade-in"
                >
                  {examiners.length > 1 && (
                    <button
                      type="button"
                      id={`remove-examiner-${idx}-btn`}
                      onClick={() => removeExaminer(idx)}
                      className="absolute top-2 right-2 text-slate-400 hover:text-rose-500 p-1.5 rounded hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                      title="Xóa Giám định viên này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <div className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-[#1e3a8a] rounded-full"></span>
                    GIÁM ĐỊNH VIÊN {idx + 1} {idx === 0 && <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded ml-2">Chính / File 1, 3, 5, 6, 7, X</span>}
                  </div>

                  {/* Name */}
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">Họ và tên GĐV</label>
                    <input
                      type="text"
                      id={`examiner-name-${idx}`}
                      required
                      value={gdv.name}
                      onChange={(e) => updateExaminer(idx, 'name', e.target.value)}
                      placeholder="Nhập họ và tên..."
                      className="w-full px-3 py-2 rounded border border-slate-200 focus:border-[#1e3a8a] focus:outline-none text-sm bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Cấp bậc */}
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Cấp bậc</label>
                      <select
                        id={`examiner-rank-${idx}`}
                        value={gdv.rank}
                        onChange={(e) => updateExaminer(idx, 'rank', e.target.value)}
                        className="w-full px-3 py-2 rounded border border-slate-200 text-sm bg-white focus:border-[#1e3a8a]"
                      >
                        {RANK_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>

                    {/* Chức vụ */}
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-slate-600">Chức vụ</label>
                      <select
                        id={`examiner-position-${idx}`}
                        value={gdv.position}
                        onChange={(e) => updateExaminer(idx, 'position', e.target.value)}
                        className="w-full px-3 py-2 rounded border border-slate-200 text-sm bg-white focus:border-[#1e3a8a]"
                      >
                        {POSITION_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* TRỢ LÝ GIÁM ĐỊNH */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-l-2 border-blue-600 pl-2">Trợ lý giám định</h4>
              {assistants.length < 2 && (
                <button
                  type="button"
                  id="add-assistant-btn"
                  onClick={addAssistant}
                  className="flex items-center gap-1 text-xs text-blue-700 hover:text-blue-800 font-bold bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1.5 rounded transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm trợ lý
                </button>
              )}
            </div>

            <div className="space-y-4">
              {assistants.map((assistant, idx) => (
                <div 
                  key={idx} 
                  className="bg-slate-50/50 p-4 rounded-lg border border-slate-200 space-y-3 relative group animate-fade-in"
                >
                  <button
                    type="button"
                    id={`remove-assistant-${idx}-btn`}
                    onClick={() => removeAssistant(idx)}
                    className="absolute top-2 right-2 text-slate-400 hover:text-rose-500 p-1.5 rounded hover:bg-rose-50 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                    title="Xóa trợ lý này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <div className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-[#1e3a8a] rounded-full"></span>
                    TRỢ LÝ {idx + 1}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-600">Họ và tên trợ lý</label>
                    <input
                      type="text"
                      id={`assistant-name-${idx}`}
                      required={idx === 0} // First assistant is required
                      value={assistant}
                      onChange={(e) => updateAssistant(idx, e.target.value)}
                      placeholder="Nhập họ và tên trợ lý..."
                      className="w-full px-3 py-2 rounded border border-slate-200 focus:border-[#1e3a8a] focus:outline-none text-sm bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* LÃNH ĐẠO KÝ */}
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 border-l-2 border-blue-600 pl-2">Lãnh đạo ký duyệt</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/50 p-4 rounded-lg border border-slate-200">
            {/* Cấp bậc lãnh đạo */}
            <div className="space-y-1">
              <label htmlFor="leader-rank" className="block text-xs font-semibold text-slate-600">Cấp bậc lãnh đạo</label>
              <select
                id="leader-rank"
                value={leaderRank}
                onChange={(e) => setLeaderRank(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-200 text-sm bg-white focus:border-[#1e3a8a] focus:outline-none"
              >
                {LEADER_RANK_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* Họ tên lãnh đạo */}
            <div className="space-y-1">
              <label htmlFor="leader-name" className="block text-xs font-semibold text-slate-600">Họ và tên lãnh đạo <span className="text-rose-500">*</span></label>
              <input
                type="text"
                id="leader-name"
                required
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                placeholder="Nhập họ và tên lãnh đạo..."
                className="w-full px-3 py-2 rounded border border-slate-200 focus:border-[#1e3a8a] focus:outline-none text-sm bg-white"
              />
            </div>

            {/* Chức vụ lãnh đạo */}
            <div className="space-y-1">
              <label htmlFor="leader-position" className="block text-xs font-semibold text-slate-600">Chức vụ lãnh đạo</label>
              <select
                id="leader-position"
                value={leaderPosition}
                onChange={(e: any) => setLeaderPosition(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-200 text-sm bg-white focus:border-[#1e3a8a] focus:outline-none"
              >
                {LEADER_POSITION_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ERROR DISPLAY */}
      {errorMsg && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">Lỗi dữ liệu nhập</p>
            <p className="text-xs">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* SUBMIT BUTTON */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="submit"
          id="submit-case-btn"
          className="px-6 py-3 rounded bg-[#1e3a8a] hover:bg-blue-900 text-white font-bold text-sm shadow-md active:scale-95 transition-all flex items-center gap-2 cursor-pointer uppercase tracking-wider"
        >
          <CheckCircle className="w-4 h-4" />
          {initialData ? 'Cập Nhật Hồ Sơ' : 'Lưu & Tạo Thư Mục'}
        </button>
      </div>
    </form>
  );
}
