# Ảnh minh chứng OfficeHours Mobile

Ảnh chụp ngày 06/12/2026 trên điện thoại Android RMX3563, sử dụng bản debug kết nối với backend Spring Boot local. Mỗi ảnh là PNG kích thước 1080 × 2259 px sau khi cắt thanh trạng thái và thanh điều hướng hệ thống.

Các màn hình hồ sơ và danh sách quản trị dùng tài khoản demo `officehours.dev`. Chân dung mặc định là ảnh Unsplash minh họa. [Nguồn ảnh](../assets/portraits/README.md) · [Báo cáo kỹ thuật](../docs/OFFICEHOURS-MOBILE-REPORT.md)

| Nhóm | Ảnh | Chú thích gợi ý |
| --- | --- | --- |
| Xác thực | [01 Đăng nhập](01-dang-nhap.png), [02 Quên mật khẩu](02-quen-mat-khau.png), [03 Đăng ký](03-dang-ky.png) | Các điểm vào cho người dùng. Ảnh quên mật khẩu minh họa giao diện nhập email. |
| Sinh viên | [04 Trang chủ](04-sv-trang-chu.png), [05 Tìm giảng viên](05-sv-tim-giang-vien.png), [06 Hồ sơ giảng viên](06-sv-ho-so-giang-vien.png) | Sinh viên xem lịch sắp tới, lọc giảng viên và xem thông tin văn phòng. |
| Đặt lịch | [07 Khung giờ](07-sv-khung-gio.png), [08 Gửi yêu cầu](08-sv-form-dat-lich.png), [09 Chờ duyệt](09-sv-lich-cho-duyet.png) | Sinh viên chọn khung giờ, nhập nội dung và theo dõi yêu cầu đã gửi. |
| Bản đồ | [10 Bản đồ 3D](10-ban-do-3d.png), [11 Danh sách phòng theo tầng](11-so-do-tang.png) | Chọn Block 11 và xem các phòng theo tầng trong bản đồ campus. |
| Hồ sơ và lịch bận | [12 Hồ sơ sinh viên](12-sv-ho-so.png), [13 Lịch bận](13-sv-lich-ban.png), [14 Nhập PDF](14-sv-nhap-pdf.png) | Hồ sơ sinh viên, lịch bận theo ngày và điểm vào chọn file thời khóa biểu. |
| Giảng viên | [15 Trang chủ](15-gv-trang-chu.png), [16 Hàng chờ duyệt](16-gv-hang-cho-duyet.png), [17 Lịch đã duyệt](17-gv-lich-da-duyet.png) | Giảng viên nhận và duyệt đúng yêu cầu ở ảnh 09. Lịch xuất hiện trong danh sách sắp tới. |
| Chi tiết và chat | [18 Diễn biến](18-gv-chi-tiet-lich.png), [19 Chat](19-gv-chat.png), [20 Hồ sơ giảng viên](20-gv-ho-so.png), [21 Hồ sơ giảng viên thứ hai](21-gv-thu-hai-ho-so.png) | Chi tiết lịch hiển thị hai mốc gửi yêu cầu và xác nhận. Chat được mở theo lịch đã xác nhận. |
| Quản trị | [22 Tìm người dùng](22-ad-quan-ly-nguoi-dung.png), [23 Chỉnh sửa người dùng](23-ad-chinh-sua-nguoi-dung.png), [24 Hồ sơ quản trị](24-ad-ho-so.png) | Kết quả tìm kiếm giới hạn ở email demo. Phiếu chỉnh sửa mở để minh họa thao tác quản trị. |

Luồng 07–09 và 16–19 dùng cùng một lịch online demo ngày 07/12/2026 lúc 10:30. Bộ ảnh cho thấy thao tác trên app và trạng thái sau khi gọi backend. Ảnh bản đồ minh họa xem tòa và phòng. Ảnh PDF dừng ở giao diện chọn file.

## Nghiệm thu Android ngày 07/12/2026

Ảnh chụp debug trên RMX3563, Android 14. Kết quả và các ca còn mở được ghi trong [checklist nghiệm thu](../docs/CSW434-COMPLETION-CHECKLIST.md#5-nhật-ký-nghiệm-thu-android-debug-ngày-07122026).

| Nhóm | Minh chứng |
| --- | --- |
| Bản đồ | [Booking](25-qa-map-booking.png), [campus](26-qa-map-campus.png), [Block 11](27-qa-map-block11.png), [phòng 201.B11](28-qa-map-floor-room.png), [GPS](31-qa-map-gps.png), [chọn tầng tay](59-qa-map-manual-floor.png), [giảm chuyển động](61-qa-map-reduced-motion.png). |
| Firestore | [Chi tiết chờ duyệt](33-qa-firestore-pending.png), [chi tiết tự cập nhật](34-qa-firestore-confirmed.png), [danh sách chờ duyệt sau lần xác nhận thứ hai](35-qa-firestore-pending-list-after.png). |
| PDF và OCR | [Review PDF trực tiếp](39-qa-pdf-review.png), [ảnh cắt từ PDF dùng cho Gemini](62-qa-ocr-aao-input.png), [kết quả OCR](41-qa-ocr-aao-review.png), [sửa thứ và ngày](42-qa-ocr-aao-edited.png), [lưu](43-qa-ocr-aao-saved.png), [lịch sử nhập](44-qa-ocr-import-history.png), [ảnh mờ](45-qa-ocr-blurred-rejected.png), [ảnh không có thời khóa biểu](46-qa-ocr-nontimetable-rejected.png), [ngày theo tuần đang hiển thị](63-qa-ocr-schedule-display.png). |
| Biên bản | [Đầu vào trống](47-qa-summary-empty.png), [ghi chú demo](48-qa-summary-input.png), [mất mạng](49-qa-summary-offline.png), [Gemini trả bản nháp](50-qa-summary-draft.png), [lỗi lưu trước khi đánh dấu đã gặp](53-qa-summary-save-conflict.png), [áp dụng bản đã sửa](55-qa-summary-completed-applied.png), [quay lại chi tiết sau khi lưu](56-qa-summary-saved.png). |
| Performance | [Danh sách booking](57-qa-perf-bookings.png), [bản đồ có GPS](58-qa-perf-gps.png), [thời lượng trace từ SDK Android](60-qa-perf-native-log.txt). |

## Bản đồ kiến trúc trên Android

Chụp trực tiếp trên RMX3563. Có thể mở từng tầng bằng cách chạm mô hình mặt cắt hoặc dùng bộ chọn tầng. [Campus](64-qa-architecture-campus.png) · [Mặt cắt Block 11](65-qa-architecture-block11-cutaway.png) · [Tầng 2](66-qa-architecture-block11-floor2.png) · [Tầng 3](67-qa-architecture-block11-floor3.png)

Mặt bằng tầng 2 Block 11 được dựng theo bản vẽ ngày 18/02/2025. Nội thất, mái và cảnh quan là minh họa.


Ảnh bản đồ kiến trúc bổ sung gồm [campus](64-qa-architecture-campus.png), [cutaway Block 11](65-qa-architecture-block11-cutaway.png), [sơ đồ tầng 2](66-qa-architecture-block11-floor2.png) và [tầng 3](67-qa-architecture-block11-floor3.png). Bố cục tầng 2 dựa trên bản vẽ trường ngày 18.02.2025. Các tầng khác còn dùng mô hình khái quát.
