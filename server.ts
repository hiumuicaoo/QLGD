import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import JSZip from "jszip";

function escapeXml(unsafe: string): string {
  if (!unsafe) return "";
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/'/g, "&apos;")
    .replace(/"/g, "&quot;");
}

function performReplacementOnServer(templateContent: string, caseData: any): string {
  let result = templateContent;

  // 1. Common Fields
  result = result.replaceAll("[Số đăng ký]", caseData.regNumber || "");
  result = result.replaceAll("[Quyết định lập số]", String(caseData.createDecisionNo || ""));
  result = result.replaceAll("[Quyết định trưng cầu số]", caseData.decisionNo || "");

  const agency = caseData.requestingAgency === "Khác" 
    ? (caseData.requestingAgencyOther || "") 
    : caseData.requestingAgency;
  result = result.replaceAll("[Cơ quan trưng cầu]", agency);

  result = result.replaceAll("[Trích yếu]", caseData.brief || "");
  result = result.replaceAll("[Vụ số]", `${caseData.caseNumber}/GT-${caseData.caseYearSuffix}`);
  result = result.replaceAll("[Vụ số chỉ lấy số]", String(caseData.caseNumber || ""));

  // Case Opening Date based on ticked option (isOpenDateReceived vs isOpenDateStart)
  const openingDateStr = caseData.isOpenDateReceived ? caseData.receivedDate : caseData.startDate;
  if (openingDateStr) {
    const openingDate = new Date(openingDateStr);
    if (!isNaN(openingDate.getTime())) {
      const dd = String(openingDate.getDate()).padStart(2, "0");
      const mm = String(openingDate.getMonth() + 1).padStart(2, "0");
      const yyyy = String(openingDate.getFullYear());
      result = result.replaceAll("[dd]", dd);
      result = result.replaceAll("[mm]", mm);
      result = result.replaceAll("[yyyy]", yyyy);
    }
  }

  // 2. Examiners
  const gdv1 = caseData.examiners?.[0] || { name: "", rank: "", position: "" };
  result = result.replaceAll("[Họ và tên GĐV]", gdv1.name || "");
  result = result.replaceAll("[Cấp bậc GĐV]", gdv1.rank || "");
  result = result.replaceAll("[Chức vụ GĐV]", gdv1.position || "");

  // Specific variables for File 4 (Quyết định phân công)
  result = result.replaceAll("[Cấp bậc GĐV 1]", gdv1.rank || "");
  result = result.replaceAll("[Họ và tên GĐV 1]", gdv1.name || "");

  const gdv2 = caseData.examiners?.[1];
  if (gdv2) {
    result = result.replaceAll("[Cấp bậc GĐV 2]", gdv2.rank || "");
    result = result.replaceAll("[Họ và tên GĐV 2]", gdv2.name || "");
  } else {
    // Remove lines with Examiner 2 placeholders
    result = result.split("\n")
      .filter(line => !line.includes("[Cấp bậc GĐV 2]") && !line.includes("[Họ và tên GĐV 2]"))
      .join("\n");
  }

  // Assistants
  const assistant1 = caseData.assistants?.[0] || "";
  result = result.replaceAll("[Trợ lý 1]", assistant1);

  const assistant2 = caseData.assistants?.[1];
  if (assistant2) {
    result = result.replaceAll("[Trợ lý 2]", assistant2);
  } else {
    // Remove lines with Assistant 2 placeholders
    result = result.split("\n")
      .filter(line => !line.includes("[Trợ lý 2]"))
      .join("\n");
  }

  // Dates formatted
  if (caseData.startDate) {
    const sD = new Date(caseData.startDate);
    if (!isNaN(sD.getTime())) {
      const formatted = `${String(sD.getDate()).padStart(2, "0")}/${String(sD.getMonth() + 1).padStart(2, "0")}/${sD.getFullYear()}`;
      result = result.replaceAll("[Ngày bắt đầu]", formatted);
    }
  }
  if (caseData.endDate) {
    const eD = new Date(caseData.endDate);
    if (!isNaN(eD.getTime())) {
      const formatted = `${String(eD.getDate()).padStart(2, "0")}/${String(eD.getMonth() + 1).padStart(2, "0")}/${eD.getFullYear()}`;
      result = result.replaceAll("[Ngày kết thúc]", formatted);
    }
  }

  // Received date year & +60 years
  if (caseData.receivedDate) {
    const rD = new Date(caseData.receivedDate);
    if (!isNaN(rD.getTime())) {
      const year = rD.getFullYear();
      result = result.replaceAll("[yyyy]", String(year));
      result = result.replaceAll("[yyyy+60]", String(year + 60));
    }
  }

  // 3. Leader
  if (caseData.leader) {
    result = result.replaceAll("[Họ và tên lãnh đạo]", caseData.leader.name || "");
    result = result.replaceAll("[Cấp bậc lãnh đạo]", caseData.leader.rank || "");
    result = result.replaceAll("[Chức vụ lãnh đạo]", caseData.leader.position || "");

    // KT. TRƯỞNG PHÒNG replacement
    if (caseData.leader.position === "Trưởng phòng") {
      result = result.replaceAll("KT. TRƯỞNG PHÒNG\nPHÓ TRƯỞNG PHÒNG", "TRƯỞNG PHÒNG");
      result = result.replaceAll("KT. TRƯỞNG PHÒNG\r\nPHÓ TRƯỞNG PHÒNG", "TRƯỞNG PHÒNG");
      result = result.replaceAll("KT. TRƯỞNG PHÒNG", "TRƯỞNG PHÒNG");
      result = result.replaceAll("PHÓ TRƯỞNG PHÒNG", "");
    }
  }

  return result;
}

async function replacePlaceholdersInDocx(docxBuffer: Buffer, caseData: any): Promise<Buffer> {
  const zip = await JSZip.loadAsync(docxBuffer);
  const docXmlPath = "word/document.xml";
  let docXml = await zip.file(docXmlPath)!.async("string");

  function unescapeXml(safe: string): string {
    if (!safe) return "";
    return safe
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&#x22;/g, '"')
      .replace(/&amp;/g, "&"); // Keep & last to prevent double-unescaping
  }

  // Replace placeholders inside <w:p>...</w:p> blocks preserving formatting
  docXml = docXml.replace(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g, (pBlock, pContent) => {
    interface WTTag {
      fullMatch: string;
      attributes: string;
      text: string;
      startInPBlock: number;
      endInPBlock: number;
    }

    const wtTags: WTTag[] = [];
    const wtRegex = /<w:t([^>]*)>([\s\S]*?)<\/w:t>/g;
    let match;
    while ((match = wtRegex.exec(pBlock)) !== null) {
      wtTags.push({
        fullMatch: match[0],
        attributes: match[1],
        text: match[2],
        startInPBlock: match.index,
        endInPBlock: wtRegex.lastIndex,
      });
    }

    if (wtTags.length === 0) {
      return pBlock;
    }

    // Assemble plainText by decoding XML entities
    let plainText = "";
    interface CharObj {
      value: string;
      wtIndex: number;
    }
    const chars: CharObj[] = [];

    for (let i = 0; i < wtTags.length; i++) {
      const tag = wtTags[i];
      const decodedText = unescapeXml(tag.text);
      for (let j = 0; j < decodedText.length; j++) {
        chars.push({
          value: decodedText[j],
          wtIndex: i,
        });
      }
      plainText += decodedText;
    }

    const hasBracket = plainText.includes("[");
    const hasSpecial = plainText.includes("KT. TRƯỞNG PHÒNG");
    if (!hasBracket && !hasSpecial) {
      return pBlock;
    }

    // Check for optional placeholders that require paragraph removal
    const hasGdv2Placeholder = plainText.includes("[Cấp bậc GĐV 2]") || plainText.includes("[Họ và tên GĐV 2]");
    if (hasGdv2Placeholder && (!caseData.examiners || !caseData.examiners[1])) {
      return "";
    }

    const hasAssistant2Placeholder = plainText.includes("[Trợ lý 2]");
    if (hasAssistant2Placeholder && (!caseData.assistants || !caseData.assistants[1])) {
      return "";
    }

    const hasAssistant1Placeholder = plainText.includes("[Trợ lý 1]");
    if (hasAssistant1Placeholder && (!caseData.assistants || !caseData.assistants[0])) {
      return "";
    }

    // Check if the entire paragraph should be removed/filtered out by checking replaced text
    const replacedParagraphText = performReplacementOnServer(plainText, caseData);
    if (replacedParagraphText.trim() === "") {
      return ""; // Completely remove the paragraph
    }

    interface ReplacementMatch {
      start: number;
      end: number;
      text: string;
    }
    const matches: ReplacementMatch[] = [];

    // Find all [placeholder] brackets
    const bracketRegex = /\[[^\]]+\]/g;
    let bMatch;
    while ((bMatch = bracketRegex.exec(plainText)) !== null) {
      matches.push({
        start: bMatch.index,
        end: bracketRegex.lastIndex,
        text: bMatch[0],
      });
    }

    // Find special targets
    const specialTargets = [
      "KT. TRƯỞNG PHÒNG\nPHÓ TRƯỞNG PHÒNG",
      "KT. TRƯỞNG PHÒNG\r\nPHÓ TRƯỞNG PHÒNG",
      "KT. TRƯỞNG PHÒNG PHÓ TRƯỞNG PHÒNG"
    ];
    for (const target of specialTargets) {
      let idx = 0;
      while ((idx = plainText.indexOf(target, idx)) !== -1) {
        const overlap = matches.some(existing => 
          (idx >= existing.start && idx < existing.end) ||
          (idx + target.length > existing.start && idx + target.length <= existing.end)
        );
        if (!overlap) {
          matches.push({
            start: idx,
            end: idx + target.length,
            text: target,
          });
        }
        idx += target.length;
      }
    }

    // Sort matches from left to right
    matches.sort((a, b) => a.start - b.start);

    // Apply the replacements to the chars array
    for (const matchObj of matches) {
      const replacementValue = performReplacementOnServer(matchObj.text, caseData);
      
      if (chars[matchObj.start]) {
        chars[matchObj.start].value = replacementValue;
      }
      for (let k = matchObj.start + 1; k < matchObj.end; k++) {
        if (chars[k]) {
          chars[k].value = "";
        }
      }
    }

    // Reconstruct the text for each <w:t> tag
    const newWtTexts: string[] = Array(wtTags.length).fill("");
    for (const charObj of chars) {
      newWtTexts[charObj.wtIndex] += charObj.value;
    }

    // Rebuild the paragraph XML block with updated <w:t> tags
    let newPBlock = "";
    let lastIdx = 0;
    for (let i = 0; i < wtTags.length; i++) {
      const tag = wtTags[i];
      newPBlock += pBlock.substring(lastIdx, tag.startInPBlock);
      
      const escapedText = escapeXml(newWtTexts[i]);
      newPBlock += `<w:t${tag.attributes}>${escapedText}</w:t>`;
      lastIdx = tag.endInPBlock;
    }
    newPBlock += pBlock.substring(lastIdx);
    return newPBlock;
  });

  zip.file(docXmlPath, docXml);
  return await zip.generateAsync({ type: "nodebuffer" });
}

function findTemplateFile(filename: string, DATA_DIR: string): string | null {
  const templatesDir = path.join(DATA_DIR, "BIEUMAU");
  if (!fs.existsSync(templatesDir)) return null;

  // Try exact match
  let fullPath = path.join(templatesDir, filename);
  if (fs.existsSync(fullPath)) return fullPath;

  // Try replacing .doc with .docx or vice-versa
  if (filename.endsWith(".doc")) {
    const alternative = filename + "x";
    fullPath = path.join(templatesDir, alternative);
    if (fs.existsSync(fullPath)) return fullPath;
  } else if (filename.endsWith(".docx")) {
    const alternative = filename.slice(0, -1);
    fullPath = path.join(templatesDir, alternative);
    if (fs.existsSync(fullPath)) return fullPath;
  }

  // Fallback: search for a file in BIEUMAU that contains the same prefix (e.g. "1_B3-", "2_B4-", etc.)
  try {
    const files = fs.readdirSync(templatesDir);
    const prefix = filename.split("-")[0] || filename.substring(0, 4);
    const found = files.find(f => f.toLowerCase().startsWith(prefix.toLowerCase()));
    if (found) {
      return path.join(templatesDir, found);
    }
  } catch (e) {
    console.error("Error searching in BIEUMAU folder:", e);
  }

  return null;
}

async function generateCaseFilesLocally(caseObj: any, DATA_DIR: string) {
  if (caseObj.isDeleted) return;

  const FIELD_FOLDERS: Record<string, string> = {
    DUONGVAN: "DUONGVAN",
    TAILIEU: "TAILIEU",
    SUNGDAN: "SUNGDAN",
  };

  const fieldFolder = FIELD_FOLDERS[caseObj.field] || caseObj.field;
  if (!fieldFolder) return;

  const caseFolder = `${caseObj.caseNumber}_GT-${caseObj.caseYearSuffix}`.replace('/', '_');
  const targetDir = path.join(DATA_DIR, fieldFolder, caseFolder);

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // List of the 8 default documents
  const templates = [
    "1_B3-THONG KE TAI LIEU CO TRONG HO SO.docx",
    "2_B4-DANH SACH NGUOI NGHIEN CUU HO SO.docx",
    "3_B1-QUYET DINH LAP HO SO.docx",
    "4_QUYET DINH PHAN CONG.docx",
    "5_B1-QUYET DINH KET THUC HO SO.docx",
    "6_B15-BAN DINH THOI HAN BAO QUAN HO SO.docx",
    "7_PHIEU CHAM DIEM.docx",
    "X_B11-THONG BAO THONG TIN VE HO SO GDTP.docx"
  ];

  for (const filename of templates) {
    const filePath = path.join(targetDir, filename);
    const templatePath = findTemplateFile(filename, DATA_DIR);
    if (templatePath) {
      try {
        const templateBuffer = fs.readFileSync(templatePath);
        const processedBuffer = await replacePlaceholdersInDocx(templateBuffer, caseObj);
        fs.writeFileSync(filePath, processedBuffer);
        console.log(`[Auto-Sync] Đã tự động tạo/cập nhật tài liệu: ${filename} -> ${filePath}`);
      } catch (err) {
        console.error(`[Auto-Sync] Lỗi khi tạo tài liệu tự động cho ${filename}:`, err);
      }
    } else {
      console.warn(`[Auto-Sync] Không thấy tệp mẫu BIEUMAU cho ${filename} tại ${DATA_DIR}/BIEUMAU`);
    }
  }
}

let isSyncing = false;

async function syncWithCloud(DATA_DIR: string, CASES_FILE: string) {
  // If we are running on Cloud Run, process.env.K_SERVICE is set.
  // We only run outgoing synchronization if we are running locally (Windows App).
  if (process.env.K_SERVICE) {
    return;
  }

  if (isSyncing) return;
  isSyncing = true;

  try {
    const CLOUD_URL = process.env.CLOUD_URL || "https://ais-pre-xkhzcjnlv5ewzetdbzqmah-965793150291.asia-east1.run.app";
    
    if (!fs.existsSync(CASES_FILE)) {
      isSyncing = false;
      return;
    }
    const localData = fs.readFileSync(CASES_FILE, "utf-8");
    const localCases = JSON.parse(localData);

    const response = await fetch(`${CLOUD_URL}/api/sync-bulk`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cases: localCases }),
    });

    if (!response.ok) {
      throw new Error(`Cloud server returned HTTP ${response.status}`);
    }

    const result = await response.json();
    const mergedCases = result.cases;

    if (Array.isArray(mergedCases)) {
      const localMap = new Map<string, any>(localCases.map((c: any) => [c.id, c]));
      let localChanged = false;

      for (const mCase of mergedCases) {
        const local = localMap.get(mCase.id);
        const mTime = new Date(mCase.updatedAt || mCase.createdAt || 0).getTime();
        const lTime = local ? new Date(local.updatedAt || local.createdAt || 0).getTime() : 0;

        if (!local || mTime > lTime || local.isDeleted !== mCase.isDeleted) {
          localMap.set(mCase.id, mCase);
          localChanged = true;

          if (!mCase.isDeleted) {
            // Generate/compile the 8 files locally on disk
            await generateCaseFilesLocally(mCase, DATA_DIR);
          } else {
            // Clean up files locally on disk
            const FIELD_FOLDERS: Record<string, string> = {
              DUONGVAN: "DUONGVAN",
              TAILIEU: "TAILIEU",
              SUNGDAN: "SUNGDAN",
            };
            const fieldFolder = FIELD_FOLDERS[mCase.field] || mCase.field;
            if (fieldFolder) {
              const caseFolder = `${mCase.caseNumber}_GT-${mCase.caseYearSuffix}`.replace('/', '_');
              const targetDir = path.join(DATA_DIR, fieldFolder, caseFolder);
              if (fs.existsSync(targetDir)) {
                fs.rmSync(targetDir, { recursive: true, force: true });
                console.log(`[Auto-Sync] Đã dọn dẹp thư mục bị xóa: ${targetDir}`);
              }
            }
          }
        }
      }

      if (localChanged) {
        fs.writeFileSync(CASES_FILE, JSON.stringify(Array.from(localMap.values()), null, 2), "utf-8");
        console.log("[Auto-Sync] Đồng bộ thành công: Cơ sở dữ liệu nội bộ đã cập nhật đồng nhất.");
      }
    }
  } catch (err: any) {
    console.error("[Auto-Sync] Lỗi trong lúc đồng bộ đám mây:", err.message);
  } finally {
    isSyncing = false;
  }
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json());

  const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
  const CASES_FILE = path.join(DATA_DIR, "cases.json");

  // Ensure data directory and cases.json file exist
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CASES_FILE)) {
    fs.writeFileSync(CASES_FILE, JSON.stringify([], null, 2), "utf-8");
  }

  // API Routes
  app.get("/api/cases", (req, res) => {
    try {
      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      // Filter out soft-deleted cases from frontend view
      const activeCases = cases.filter((c: any) => !c.isDeleted);
      res.json(activeCases);
    } catch (error) {
      console.error("Error reading cases:", error);
      res.status(500).json({ error: "Cannot read cases database" });
    }
  });

  app.post("/api/cases", (req, res) => {
    try {
      const newCase = req.body;
      if (!newCase || !newCase.id) {
        return res.status(400).json({ error: "Invalid case data" });
      }
      
      // Stamp modified timestamp
      newCase.updatedAt = new Date().toISOString();
      newCase.isDeleted = false;

      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      cases.push(newCase);
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");

      // Trigger cloud sync instantly in the background
      syncWithCloud(DATA_DIR, CASES_FILE).catch(console.error);

      res.status(201).json(newCase);
    } catch (error) {
      console.error("Error creating case:", error);
      res.status(500).json({ error: "Cannot save case to database" });
    }
  });

  app.put("/api/cases/:id", (req, res) => {
    try {
      const { id } = req.params;
      const updatedCase = req.body;
      
      // Stamp modified timestamp
      updatedCase.updatedAt = new Date().toISOString();

      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      const index = cases.findIndex((c: any) => c.id === id);
      if (index === -1) {
        return res.status(404).json({ error: "Case not found" });
      }
      
      cases[index] = { ...cases[index], ...updatedCase };
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");

      // Trigger cloud sync instantly in the background
      syncWithCloud(DATA_DIR, CASES_FILE).catch(console.error);

      res.json(cases[index]);
    } catch (error) {
      console.error("Error updating case:", error);
      res.status(500).json({ error: "Cannot update case in database" });
    }
  });

  app.delete("/api/cases/:id", (req, res) => {
    try {
      const { id } = req.params;
      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      const index = cases.findIndex((c: any) => c.id === id);
      if (index === -1) {
        return res.status(404).json({ error: "Case not found" });
      }

      // Perform soft delete for sync compatibility
      cases[index].isDeleted = true;
      cases[index].updatedAt = new Date().toISOString();
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");

      // Physically delete the local directory on Windows
      if (!process.env.K_SERVICE && cases[index].field) {
        const FIELD_FOLDERS: Record<string, string> = {
          DUONGVAN: "DUONGVAN",
          TAILIEU: "TAILIEU",
          SUNGDAN: "SUNGDAN",
        };
        const fieldFolder = FIELD_FOLDERS[cases[index].field] || cases[index].field;
        const caseFolder = `${cases[index].caseNumber}_GT-${cases[index].caseYearSuffix}`.replace('/', '_');
        const targetDir = path.join(DATA_DIR, fieldFolder, caseFolder);
        if (fs.existsSync(targetDir)) {
          fs.rmSync(targetDir, { recursive: true, force: true });
          console.log(`[Auto-Sync] Đã xóa thư mục vật lý do hồ sơ bị xóa: ${targetDir}`);
        }
      }

      // Trigger cloud sync instantly in the background
      syncWithCloud(DATA_DIR, CASES_FILE).catch(console.error);

      res.json({ success: true, message: "Case deleted successfully" });
    } catch (error) {
      console.error("Error deleting case:", error);
      res.status(500).json({ error: "Cannot delete case from database" });
    }
  });

  // Bulk Sync route for two-way synchronization
  app.post("/api/sync-bulk", (req, res) => {
    try {
      const { cases: incomingCases } = req.body;
      if (!incomingCases || !Array.isArray(incomingCases)) {
        return res.status(400).json({ error: "Invalid sync data" });
      }

      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const localCases = JSON.parse(data);
      const localMap = new Map<string, any>(localCases.map((c: any) => [c.id, c]));

      let localChanged = false;

      for (const inc of incomingCases as any[]) {
        if (!inc.id) continue;
        const local = localMap.get(inc.id);

        if (!local) {
          // Case only exists on remote
          localMap.set(inc.id, inc);
          localChanged = true;
        } else {
          // Compare timestamps
          const incTime = new Date(inc.updatedAt || inc.createdAt || 0).getTime();
          const localTime = new Date(local.updatedAt || local.createdAt || 0).getTime();

          if (incTime > localTime) {
            localMap.set(inc.id, { ...local, ...inc });
            localChanged = true;
          }
        }
      }

      const mergedCases = Array.from(localMap.values());

      if (localChanged) {
        fs.writeFileSync(CASES_FILE, JSON.stringify(mergedCases, null, 2), "utf-8");
      }

      res.json({ cases: mergedCases });
    } catch (error) {
      console.error("Error in sync-bulk:", error);
      res.status(500).json({ error: "Cannot process bulk synchronization" });
    }
  });

  // Export case folders and files directly to physical disk (e.g. D:\GIAMDINH)
  app.post("/api/export-case", async (req, res) => {
    try {
      const { fieldFolder, caseFolder, files, caseData } = req.body;
      if (!fieldFolder || !caseFolder || !files || !Array.isArray(files)) {
        return res.status(400).json({ error: "Thiếu thông tin xuất dữ liệu" });
      }

      // Root of GIAMDINH is DATA_DIR itself (e.g., D:\GIAMDINH)
      // The target directory on physical disk: DATA_DIR / fieldFolder / caseFolder
      const targetDir = path.join(DATA_DIR, fieldFolder, caseFolder);

      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      for (const file of files) {
        const filePath = path.join(targetDir, file.filename);
        let fileWritten = false;

        // If template exists on the server, load it, replace placeholders, and write
        if (caseData) {
          const templatePath = findTemplateFile(file.filename, DATA_DIR);
          if (templatePath) {
            try {
              const templateBuffer = fs.readFileSync(templatePath);
              const processedBuffer = await replacePlaceholdersInDocx(templateBuffer, caseData);
              fs.writeFileSync(filePath, processedBuffer);
              fileWritten = true;
              console.log(`Đã xuất tệp thành công từ biểu mẫu mẫu: ${templatePath} -> ${filePath}`);
            } catch (err) {
              console.error(`Lỗi khi sử dụng biểu mẫu mẫu ${templatePath} cho tệp ${file.filename}, sử dụng bản tạo sẵn:`, err);
            }
          }
        }

        // Fallback: if template was not found or failed, write the client-generated docx
        if (!fileWritten) {
          const buffer = Buffer.from(file.contentBase64, "base64");
          fs.writeFileSync(filePath, buffer);
        }
      }

      res.json({ success: true, path: targetDir });
    } catch (error: any) {
      console.error("Lỗi khi xuất thư mục hồ sơ ra ổ đĩa:", error);
      res.status(500).json({ error: error.message || "Không thể lưu tệp tin trực tiếp ra ổ đĩa" });
    }
  });

  // Serve static UI assets and Vite HMR in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Robust detection: check if index.html is in the same directory (as in Electron production where server.cjs is next to index.html)
    const distPath = fs.existsSync(path.join(__dirname, "index.html"))
      ? __dirname
      : path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
    
    // Periodically run cloud sync if running as a local client (Windows app server)
    if (!process.env.K_SERVICE) {
      console.log("[Auto-Sync] Đã khởi chạy vòng lặp đồng bộ hóa tự động (mỗi 5 giây)...");
      // Initial sync on startup
      syncWithCloud(DATA_DIR, CASES_FILE).catch(console.error);
      // Scheduled sync every 5 seconds
      setInterval(() => {
        syncWithCloud(DATA_DIR, CASES_FILE).catch(console.error);
      }, 5000);
    }
  });
}

startServer();
