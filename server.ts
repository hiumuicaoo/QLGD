import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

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
      res.json(JSON.parse(data));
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
      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      cases.push(newCase);
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");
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
      const data = fs.readFileSync(CASES_FILE, "utf-8");
      const cases = JSON.parse(data);
      const index = cases.findIndex((c: any) => c.id === id);
      if (index === -1) {
        return res.status(404).json({ error: "Case not found" });
      }
      cases[index] = { ...cases[index], ...updatedCase };
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");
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
      let cases = JSON.parse(data);
      const initialLength = cases.length;
      cases = cases.filter((c: any) => c.id !== id);
      if (cases.length === initialLength) {
        return res.status(404).json({ error: "Case not found" });
      }
      fs.writeFileSync(CASES_FILE, JSON.stringify(cases, null, 2), "utf-8");
      res.json({ success: true, message: "Case deleted successfully" });
    } catch (error) {
      console.error("Error deleting case:", error);
      res.status(500).json({ error: "Cannot delete case from database" });
    }
  });

  // Export case folders and files directly to physical disk (e.g. D:\GIAMDINH)
  app.post("/api/export-case", async (req, res) => {
    try {
      const { fieldFolder, caseFolder, files } = req.body;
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
        const buffer = Buffer.from(file.contentBase64, "base64");
        fs.writeFileSync(filePath, buffer);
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
  });
}

startServer();
