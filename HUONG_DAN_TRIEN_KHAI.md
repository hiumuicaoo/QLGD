# HƯỚNG DẪN CHI TIẾT TRIỂN KHAI PHẦN MỀM QUẢN LÝ HỒ SƠ GIÁM ĐỊNH

Tài liệu này hướng dẫn chi tiết hai nội dung bạn yêu cầu:
1. **Phần 1**: Đóng gói thành phần mềm máy tính ngoại tuyến (`.EXE` chạy trên Windows) lưu dữ liệu trực tiếp vào ổ đĩa vật lý `D:\GIAMDINH`.
2. **Phần 2**: Triển khai trang quản lý tập trung (Dashboard) lên máy chủ (Server/VPS) chạy Docker Compose, định tuyến bảo mật qua mạng ảo Tailscale trên cổng `3092`.

---

## PHẦN 1: ĐÓNG GÓI THÀNH PHẦN MỀM MÁY TÍNH (`.EXE`) CHẠY TRÊN WINDOWS

Ứng dụng của bạn đã được tích hợp đầy đủ cấu hình **Electron** và **Electron Builder** để đóng gói thành tệp cài đặt Windows dạng `.EXE`.

### 1. Chuẩn bị trên máy tính đóng gói (Windows)
* Đảm bảo máy tính của bạn đã cài đặt **Node.js** (Khuyến nghị phiên bản LTS v20 hoặc v22). Tải từ [nodejs.org](https://nodejs.org/).
* Giải nén thư mục mã nguồn mà bạn tải về từ AI Studio.

### 2. Các tệp tin cấu hình đã được thêm vào dự án
* **`electron.cjs`**: Tệp khởi chạy Electron chính. Nó sẽ tự động khởi động một máy chủ Node.js Express chạy ẩn ở cổng `3000`, thiết lập đường dẫn lưu trữ cơ sở dữ liệu và thư mục hồ sơ ưu tiên tại `D:\GIAMDINH` (và có cơ chế tự động chuyển sang `AppData` nếu máy tính không có ổ đĩa D để tránh lỗi crash phần mềm).
* **`electron-builder.json`**: Định nghĩa cấu hình đóng gói cho Windows, bao gồm việc tạo biểu tượng, cấu hình trình cài đặt NSIS (cho phép chọn thư mục cài đặt, tự động tạo lối tắt trên Desktop và Start Menu).
* **`package.json`**: Đã cập nhật các lệnh chạy và build, thêm các thư viện cần thiết như `electron`, `electron-builder`, `concurrently`, `wait-on`.

### 3. Thực hiện đóng gói trên máy tính Windows của bạn
Mở chương trình Command Prompt (cmd) hoặc PowerShell tại thư mục gốc của dự án và chạy các lệnh sau:

```bash
# 1. Cài đặt toàn bộ thư viện cần thiết cho dự án
npm install

# 2. Chạy thử phần mềm ở chế độ nhà phát triển (để kiểm tra trước khi đóng gói)
npm run electron:dev

# 3. Đóng gói thành phần mềm cài đặt .EXE hoàn chỉnh
npm run electron:build
```

### 4. Kết quả nhận được
* Sau khi quá trình `electron:build` hoàn tất, thư mục **`dist-electron/`** sẽ xuất hiện ở thư mục gốc của dự án.
* Bên trong đó, bạn sẽ thấy tệp cài đặt dạng: **`QuanLyHoSoGiamDinh Setup 0.0.0.exe`** (hoặc tệp `.exe` độc lập).
* Bạn chỉ cần gửi tệp này cho các máy tính của giám định viên để cài đặt và sử dụng offline cực kỳ mượt mà.

### 5. Cơ chế lưu trữ dữ liệu offline của bản EXE
* Khi khởi chạy bản EXE, chương trình sẽ tự động kiểm tra sự tồn tại của ổ đĩa `D:`.
* Nếu có ổ đĩa `D:`, toàn bộ cơ sở dữ liệu `cases.json` cùng với toàn bộ tệp tin biểu mẫu `.docx` được xuất ra sẽ nằm gọn tại đường dẫn vật lý: **`D:\GIAMDINH\`**.
* Giám định viên chỉ việc click nút **"ĐẨY TRỰC TIẾP VÀO D:\GIAMDINH"** trên giao diện, phần mềm sẽ tự tạo thư mục chuyên đề, thư mục hồ sơ riêng biệt và ghi thẳng tệp `.docx` vào đó mà không cần qua bước tải xuống trung gian.

---

## PHẦN 2: TRIỂN KHAI DASHBOARD TRÊN SERVER VỚI DOCKER COMPOSE & TAILSCALE (CỔNG 3092)

Để quản lý hồ sơ tập trung, bạn có thể triển khai dự án lên một máy chủ Linux (Ubuntu, Debian, v.v.) hoặc Windows Server có cài đặt Docker và Tailscale.

### 1. Chuẩn bị trên máy chủ (Server)
1. Cài đặt **Docker** và **Docker Compose**:
   ```bash
   # Lệnh cài đặt nhanh cho Ubuntu/Debian:
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   ```
2. Cài đặt **Tailscale** trên máy chủ và đăng nhập để máy chủ gia nhập vào mạng lưới VPN nội bộ của bạn:
   ```bash
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up
   ```
   * *Sau khi đăng nhập thành công, máy chủ sẽ có một địa chỉ IP Tailscale riêng tư duy nhất (Ví dụ: `100.101.102.103`).*

### 2. Các tệp tin triển khai đã được tạo trong dự án
* **`Dockerfile`**: Sử dụng kỹ thuật đóng gói nhiều giai đoạn (Multi-stage build). Tải mã nguồn, biên dịch giao diện React tối ưu, biên dịch backend Express thành một tệp CJS duy nhất, sau đó loại bỏ toàn bộ file rác và devDependencies để giữ dung lượng ảnh Docker ở mức nhỏ nhất, bảo mật tốt nhất.
* **`docker-compose.yml`**: Định nghĩa container, cấu hình ánh xạ cổng từ cổng `3092` ở ngoài host vào cổng `3000` của container, đồng thời gắn phân vùng dữ liệu để lưu trữ lâu dài.

### 3. Thực hiện triển khai trên Server
Tải mã nguồn dự án lên một thư mục trên máy chủ (ví dụ: `/opt/giamdinh`) và chạy lệnh sau tại thư mục đó:

```bash
# Khởi dựng container chạy nền (detched mode)
sudo docker compose up -d --build
```

Để kiểm tra trạng thái hoạt động của container:
```bash
sudo docker compose ps
sudo docker compose logs -f
```

### 4. Cách thức truy cập qua Tailscale ở cổng 3092
Sau khi cấu hình như trên, ứng dụng sẽ lắng nghe trên cổng `3092` của máy chủ. Do máy chủ đã kết nối vào mạng Tailscale, bạn có thể truy cập trang Dashboard này từ **bất cứ thiết bị nào** (điện thoại, máy tính cá nhân, máy tính bảng) miễn là thiết bị đó cũng có cài đặt Tailscale và đã kết nối cùng mạng ảo Tailscale của bạn.

* **Địa chỉ truy cập**: `http://<IP-Tailscale-Của-Server>:3092`
  *(Ví dụ: nếu IP Tailscale của máy chủ là `100.115.22.45`, bạn truy cập bằng đường dẫn `http://100.115.22.45:3092`)*

### 5. Quản lý và bảo mật nâng cao qua Tailscale (Khuyên dùng)
Nếu bạn muốn ứng dụng **chỉ chấp nhận các kết nối đi qua mạng VPN Tailscale** và hoàn toàn chặn truy cập từ môi trường internet công cộng (chống hack, quét cổng từ bên ngoài), hãy sửa cấu hình ports trong tệp `docker-compose.yml` của bạn:

Thay thế dòng:
```yaml
    ports:
      - "3092:3000"
```
Thành:
```yaml
    ports:
      - "100.xx.yy.zz:3092:3000"
```
*(Trong đó `100.xx.yy.zz` là IP Tailscale chính xác của máy chủ của bạn).*

**Ý nghĩa**: Khi liên kết cổng trực tiếp với IP Tailscale, các cổng này sẽ không bao giờ được mở trên địa chỉ IP công cộng (Public IP) của máy chủ, đảm bảo an toàn tuyệt mật cho toàn bộ hồ sơ nghiệp vụ điều tra giám định.

---

## TỔNG KẾT CÁC TỆP DỰ ÁN ĐÃ ĐƯỢC CẬP NHẬT TRỌN VẸN
1. **`package.json`**: Tích hợp các script chạy song song Dev, Electron Dev, và đóng gói.
2. **`electron.cjs`**: Tệp lõi điều hành Electron, thiết lập cầu nối cổng tự động khởi chạy Express và liên kết thư mục vật lý `D:\GIAMDINH`.
3. **`electron-builder.json`**: Cấu hình đóng gói xuất trực tiếp ra phần mềm `.exe`.
4. **`server.ts`**: Hỗ trợ xuất trực tiếp dữ liệu ra ổ đĩa từ giao diện, tự động nhận cấu hình `PORT` và `DATA_DIR` của container.
5. **`Dockerfile`** & **`docker-compose.yml`**: Thiết lập đóng gói Docker, định tuyến cổng `3092` và tạo phân vùng lưu trữ lâu dài.
6. **`src/components/FolderTree.tsx`**: Thêm tính năng **"Đẩy trực tiếp vào D:\GIAMDINH"** trực quan với nút tương tác, phản hồi kết quả trực tiếp ngay trên giao diện.
