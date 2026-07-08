/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TemplateDefinition {
  id: string;
  filename: string;
  title: string;
  content: string;
}

export const DEFAULT_TEMPLATES: TemplateDefinition[] = [
  {
    id: 'thong_ke_tai_lieu',
    filename: '1_B3-THONG KE TAI LIEU CO TRONG HO SO.docx',
    title: 'Thống kê tài liệu có trong hồ sơ',
    content: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
---------------

THỐNG KÊ TÀI LIỆU CÓ TRONG HỒ SƠ GIÁM ĐỊNH

Số đăng ký: [Số đăng ký]

STT  | Tên tài liệu, văn bản | Ngày ban hành | Số trang | Ghi chú
1    | Quyết định trưng cầu  |               |          |
2    | Quyết định lập hồ sơ  |               |          |
3    | Quyết định phân công  |               |          |
`
  },
  {
    id: 'nguoi_nghien_cuu',
    filename: '2_B4-DANH SACH NGUOI NGHIEN CUU HO SO.docx',
    title: 'Danh sách người nghiên cứu hồ sơ',
    content: `CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
Độc lập - Tự do - Hạnh phúc
---------------

DANH SÁCH NGƯỜI NGHIÊN CỨU HỒ SƠ GIÁM ĐỊNH

Số đăng ký: [Số đăng ký]

STT  | Họ và tên | Chức vụ / Đơn vị | Ngày nghiên cứu | Nội dung nghiên cứu | Ký tên
1    |           |                  |                 |                     |
`
  },
  {
    id: 'quyet_dinh_lap',
    filename: '3_B1-QUYET DINH LAP HO SO.docx',
    title: 'Quyết định lập hồ sơ',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------
Số: [Quyết định lập số]/QĐ-LTHS

Khánh Hòa, ngày [dd] tháng [mm] năm [yyyy]

QUYẾT ĐỊNH
Về việc lập hồ sơ giám định kỹ thuật hình sự

Căn cứ Quyết định trưng cầu số [Quyết định trưng cầu số] của [Cơ quan trưng cầu];
Xét yêu cầu công tác giám định đối với vụ việc: [Trích yếu] (Vụ số: [Vụ số]);

QUYẾT ĐỊNH:

Điều 1. Lập hồ sơ giám định kỹ thuật hình sự đối với vụ việc nêu trên.
Phân công Giám định viên thực hiện:
- Họ và tên: [Họ và tên GĐV]
- Cấp bậc: [Cấp bậc GĐV]
- Chức vụ: [Chức vụ GĐV]

Điều 2. Quyết định này có hiệu lực kể từ ngày ký. Giám định viên có tên tại Điều 1 chịu trách nhiệm thi hành quyết định này theo đúng quy định của pháp luật.

KT. TRƯỞNG PHÒNG
PHÓ TRƯỞNG PHÒNG

[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  },
  {
    id: 'quyet_dinh_phan_cong',
    filename: '4_QUYET DINH PHAN CONG.docx',
    title: 'Quyết định phân công',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------
Số: [Vụ số chỉ lấy số]/QĐ-PC-GĐV

Khánh Hòa, ngày [dd] tháng [mm] năm [yyyy]

QUYẾT ĐỊNH
Phân công Giám định viên và Trợ lý giám định

Căn cứ Quyết định trưng cầu số [Quyết định trưng cầu số] của [Cơ quan trưng cầu];
Xét năng lực của cán bộ và yêu cầu công tác giám định vụ việc: [Trích yếu] (Vụ số: [Vụ số]);

QUYẾT ĐỊNH:

Điều 1. Phân công các đồng chí có tên sau đây tiến hành giám định vụ việc:
- [Cấp bậc GĐV 1] [Họ và tên GĐV 1]\t- Giám định viên
- [Cấp bậc GĐV 2] [Họ và tên GĐV 2]\t- Giám định viên
- [Trợ lý 1]\t- Trợ lý
- [Trợ lý 2]\t- Trợ lý

Điều 2. Thời hạn tiến hành giám định:
Từ ngày: [Ngày bắt đầu] đến ngày: [Ngày kết thúc]

Điều 3. Các đồng chí có tên tại Điều 1 có trách nhiệm thực hiện công tác giám định theo đúng quy định của pháp luật và báo cáo kết quả kịp thời.

KT. TRƯỞNG PHÒNG
PHÓ TRƯỞNG PHÒNG

[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  },
  {
    id: 'quyet_dinh_ket_thuc',
    filename: '5_B1-QUYET DINH KET THUC HO SO.docx',
    title: 'Quyết định kết thúc hồ sơ',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------

QUYẾT ĐỊNH KẾT THÚC HỒ SƠ GIÁM ĐỊNH

Căn cứ kết quả giám định vụ việc: [Trích yếu] (Vụ số: [Vụ số]);
Phân công Giám định viên thực hiện: [Cấp bậc GĐV] [Chức vụ GĐV] [Họ và tên GĐV];

QUYẾT ĐỊNH:

Điều 1. Kết thúc hồ sơ giám định kỹ thuật hình sự đối với vụ việc nêu trên kể từ ngày ký quyết định này.

Điều 2. Giám định viên có trách nhiệm sắp xếp, bàn giao hồ sơ vào lưu trữ theo đúng thời hạn quy định.

KT. TRƯỞNG PHÒNG
PHÓ TRƯỞNG PHÒNG

[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  },
  {
    id: 'han_bao_quan',
    filename: '6_B15-BAN DINH THOI HAN BAO QUAN HO SO.docx',
    title: 'Bản định thời hạn bảo quản hồ sơ',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------

BẢN ĐỊNH THỜI HẠN BẢO QUẢN HỒ SƠ GIÁM ĐỊNH

Số đăng ký: [Số đăng ký]
Vụ việc: [Trích yếu] (Vụ số: [Vụ số])

Người lập hồ sơ: [Cấp bậc GĐV] [Chức vụ GĐV] [Họ và tên GĐV]
Năm mở hồ sơ: [yyyy]
Thời hạn bảo quản: 60 năm (đến năm [yyyy+60])

Ý kiến của Lãnh đạo Phòng:
Đồng ý với thời hạn bảo quản đề xuất.

Lãnh đạo ký duyệt:
[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  },
  {
    id: 'phieu_cham_diem',
    filename: '7_PHIEU CHAM DIEM.docx',
    title: 'Phiếu chấm điểm hồ sơ',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------

PHIẾU CHẤM ĐIỂM HỒ SƠ GIÁM ĐỊNH

Số đăng ký: [Số đăng ký]
Vụ việc: [Trích yếu] (Vụ số: [Vụ số])
Giám định viên thực hiện: [Cấp bậc GĐV] [Họ và tên GĐV]

NỘI DUNG CHẤM ĐIỂM:
1. Tính pháp lý của hồ sơ: ... / 30 điểm
2. Chất lượng tài liệu nghiên cứu: ... / 40 điểm
3. Hình thức trình bày, sắp xếp: ... / 30 điểm

TỔNG ĐIỂM: ... / 100 điểm
Xếp loại hồ sơ: ...

KT. TRƯỞNG PHÒNG
PHÓ TRƯỞNG PHÒNG

[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  },
  {
    id: 'thong_bao_thong_tin',
    filename: 'X_B11-THONG BAO THONG TIN VE HO SO GDTP.docx',
    title: 'Thông báo thông tin về hồ sơ GDTP',
    content: `CÔNG AN TỈNH KHÁNH HÒA
PHÒNG KỸ THUẬT HÌNH SỰ
---------------
Khánh Hòa, ngày [dd] tháng [mm] năm [yyyy]

THÔNG BÁO THÔNG TIN VỀ HỒ SƠ GIÁM ĐỊNH TƯ PHÁP

Kính gửi: Các đơn vị có liên quan

Thông tin hồ sơ giám định tư pháp đã đăng ký:
- Số đăng ký: [Số đăng ký]
- Vụ số: [Vụ số]
- Trích yếu vụ việc: [Trích yếu]
- Giám định viên đảm nhiệm: [Cấp bậc GĐV] [Chức vụ GĐV] [Họ và tên GĐV]

Thông báo để các đơn vị được biết phối hợp.

KT. TRƯỞNG PHÒNG
PHÓ TRƯỞNG PHÒNG

[Cấp bậc lãnh đạo] [Họ và tên lãnh đạo]
`
  }
];
