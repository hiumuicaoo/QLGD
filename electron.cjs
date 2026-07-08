const { app, BrowserWindow, shell } = require('electron');
const path = require('path');
const { fork } = require('child_process');
const fs = require('fs');

let serverProcess = null;
let mainWindow = null;

// Determine path for cases database
let dataDir = 'D:\\GIAMDINH';

try {
  // Check if D:\ exists or if we can write to it. If not, fallback to appData to prevent crashes.
  if (process.platform === 'win32' && fs.existsSync('D:\\')) {
    dataDir = 'D:\\GIAMDINH';
  } else {
    const userDataPath = app.getPath('userData');
    dataDir = path.join(userDataPath, 'data');
  }
  
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
} catch (err) {
  console.error('Không thể tạo thư mục D:\\GIAMDINH, đang dùng fallback AppData:', err);
  const userDataPath = app.getPath('userData');
  dataDir = path.join(userDataPath, 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function startServer() {
  const serverPath = path.join(__dirname, 'dist', 'server.cjs');

  // Spawn the server in a separate Node thread
  // We pass DATA_DIR so that cases are saved in the persistent Windows AppData folder
  serverProcess = fork(serverPath, [], {
    env: { 
      ...process.env, 
      NODE_ENV: 'production', 
      PORT: '3000',
      DATA_DIR: dataDir 
    }
  });

  serverProcess.on('error', (err) => {
    console.error('Không thể khởi động Server nội bộ:', err);
  });

  serverProcess.on('exit', (code, signal) => {
    console.log(`Server nội bộ đã thoát với code: ${code}, signal: ${signal}`);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    title: 'Phần Mềm Quản Lý Hồ Sơ Giám Định - Công An Tỉnh Khánh Hòa',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load local Express server URL
  mainWindow.loadURL('http://localhost:3000');

  // Handle external links by opening them in the default system browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', () => {
  // 1. Start backend server
  startServer();
  
  // 2. Wait for server port bind then open BrowserWindow
  setTimeout(createWindow, 1500);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('quit', () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});
