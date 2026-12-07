# Checklist hoàn thiện OfficeHours Mobile trước buổi bảo vệ CSW434

Cập nhật ngày 07/12/2026. Đối chiếu với đề `Project Requirements.pdf`. Tick từng mục khi có kết quả chạy hoặc bằng chứng tương ứng. Checklist phát triển toàn bộ app nằm ở [CHECKLIST.md](../CHECKLIST.md).

[Bàn giao kiểm thử AI, Firestore và Performance](CSW434-TEST-HANDOFF.md) có lệnh chạy và kịch bản nghiệm thu cho phiên chat mới.

## 1. Hạng mục bắt buộc theo đề

### Hai tính năng AI

- [x] **Tóm tắt biên bản họp.** Nối Gemini vào màn Biên bản. Cho giảng viên xem, sửa và xác nhận bản nháp trước khi lưu. Thử với ghi chú demo tiếng Việt, đầu vào trống và lỗi mạng.
- [x] **OCR thời khóa biểu từ ảnh.** Chọn ảnh, nhận dạng bằng Gemini, chuyển kết quả thành các dòng lịch có thể sửa, rồi lưu qua luồng import batch sẵn có. Thử ít nhất một ảnh rõ và một ảnh khó đọc.
- [x] Lưu ảnh hoặc video thể hiện đầu vào, kết quả AI và thao tác duyệt của người dùng cho cả hai tính năng. Luồng nhập PDF AAO hiện tại đọc lớp văn bản và phân tích theo quy tắc. Bằng chứng AI thứ hai lấy từ luồng OCR ảnh.

Hai luồng AI đã chạy trên Android với Gemini thật sau khi đăng ký App Check debug token. Nhật ký bên dưới ghi thêm các lỗi phát hiện ở luồng nhập PDF, lịch theo ngày và lưu biên bản khi chưa xác nhận đã gặp.

### Firebase, dữ liệu và hiệu năng

- [ ] Xác nhận với giảng viên cách chấm yêu cầu Firebase là database chính cho kiến trúc hiện tại. PostgreSQL giữ dữ liệu nghiệp vụ, Firestore nhận dữ liệu từ backend, RTDB giữ dữ liệu phiên vị trí và chat chạy qua Spring Boot/WebSocket. Lưu xác nhận để dùng khi bảo vệ.
- [ ] Tích hợp một truy vấn Firestore thực tế, chẳng hạn danh sách thông báo của người dùng, có bộ lọc, sắp xếp, giới hạn trang, cursor và index phù hợp. Kiểm tra sang trang, cập nhật realtime và quyền đọc. Lưu cấu hình index nếu truy vấn cần composite index.
- [x] Nối listener Firestore vào ít nhất một màn hình chính. Dùng hai tài khoản để xác minh thao tác duyệt lịch cập nhật đến màn hình bên kia mà không cần tải lại thủ công.
- [ ] Tích hợp Firebase Performance Monitoring. Đo thời gian tải một danh sách thường dùng và trace `location_to_render` hoặc `presence_publish`. Chạy trên Android thật và lưu ảnh số liệu trên Firebase Console.
- [ ] Chuẩn bị minh chứng cho phân trang REST, FlashList, cache React Query và import batch. Ghi số bản ghi, số request hoặc thời gian đo cho ít nhất một kịch bản có dữ liệu đủ để tải nhiều trang.

Listener booking đã được xác nhận trên Cloud Firestore và Android. Bộ lọc Firestore còn thiếu composite index. Ba trace đã có log SDK trên Android. Dashboard Firebase Performance vẫn cần được xác nhận từ phiên Console có quyền.

## 2. Nghiệm thu luồng demo realtime

RTDB transport và phần nhận push trên Android đã có mã. Push nghiệp vụ riêng tư cần đăng ký thiết bị ở backend. [Cách kiểm thử RTDB và FCM](CSW434-TEST-HANDOFF.md#rtdb--chia-sẻ-giữa-hai-thiết-bị)

- [ ] Dùng hai tài khoản demo trên hai máy Android. Sinh viên đặt lịch, giảng viên duyệt, hai bên thấy lịch cập nhật và trao đổi được trong chat của booking.
- [ ] Transport RTDB đã tích hợp cho `/bookingLive/{bookingId}/{uid}`. Còn thử hai máy thấy GPS của nhau khi cả hai đồng ý chia sẻ và booking còn hiệu lực. Kiểm tra giới hạn tần suất ghi, tắt chia sẻ, mất kết nối và hết phiên.
- [ ] Gửi FCM từ backend đến điện thoại thật. Xác minh thông báo xuất hiện khi app ở background và mở đúng booking hoặc phòng chat khi chạm. Lưu bằng chứng nhận trên thiết bị.
- [ ] Chạy lại các bài test liên quan và ghi kết quả nghiệm thu trên bản Android release. Ghi commit, mẫu máy, phiên bản Android và điều kiện thử GPS.

## 3. Bản đồ mới · Campus → Block 11 → tầng → phòng

GPS là phần trình diễn cảm biến và realtime của OfficeHours. Đề không bắt buộc GPS hay bản đồ 3D. Phạm vi demo đề xuất là **Block 11 và một phòng hẹn đã xác minh**.

Luồng mở từ booking và chuyển campus → tòa → tầng đã có mã. Thiết bị thật và khảo sát Block 11 dùng để xác nhận dữ liệu phòng, độ chính xác GPS và chuyển động.

### Dữ liệu và luồng giao diện

- [ ] Xác minh đường viền Block 11, lối vào, số tầng, hành lang và vị trí phòng mẫu. Ghi nguồn và đánh dấu dữ liệu ước lượng. Chỉ hiển thị chỉ đường chi tiết qua các đoạn đã xác minh.
- [ ] Thêm điểm vào **Đến phòng hẹn** từ chi tiết booking trực tiếp đã xác nhận. Mở bản đồ với block, tầng và phòng đích lấy từ dữ liệu cuộc hẹn. Có trạng thái rõ ràng khi booking thiếu phòng. Đã xác nhận nhánh có phòng trên debug.
- [x] Ở mức campus, hiện chấm GPS, vòng sai số, tòa nhà đích và nút đưa bản đồ về vị trí của mình. Chọn tòa nhà để đưa camera đến block.
- [ ] Ở mức tòa nhà, tách nhẹ các tầng khi chuyển cảnh, làm nổi bật tầng đích và cho chọn tầng. Giữ thao tác quay lại campus và dùng hình khối nhẹ trên bản đồ 3D hiện có.
- [ ] Ở mức tầng, mở sơ đồ 2D và tô sáng phòng hẹn. Hiện hành lang, cầu thang hoặc thang máy khi có dữ liệu. Quay lại tổng quan tòa nhà mà vẫn giữ phòng đang chọn.

### Cảm biến và nghiệm thu

- [ ] Thử GPS ngoài trời khi đi giữa các mốc đã biết. Kiểm tra vòng sai số và các trạng thái GPS yếu, bị từ chối quyền hoặc ở ngoài campus. Vẫn mở được sơ đồ phòng đích khi chưa lấy được vị trí thiết bị.
- [ ] Hiện nguồn tầng rõ ràng khi dùng barometer hoặc chọn tay. Thử cả máy có và máy không có cảm biến áp suất. Phòng đích hiển thị theo booking, còn chấm người dùng thể hiện vị trí thiết bị hoặc tầng ước lượng.
- [ ] Quay video toàn bộ luồng booking → campus → Block 11 → tầng → phòng trên bản release. Kiểm tra độ mượt khi zoom, tách tầng và quay lại. Ghi kết quả đo, thời gian tải cảnh và các đoạn giật nếu có.

## 4. Slide và hồ sơ bảo vệ

- [x] Bổ sung slide **References** vào [bản trình bày tiếng Anh](OFFICEHOURS-PRESENTATION.html). Deck có 15 slide.
- [x] Cập nhật slide với kết quả nghiệm thu Android và các số liệu Performance. Ba trace dùng log SDK, chờ xác nhận Console.
- [x] Đối chiếu đủ tám mục của đề. Giới thiệu, công nghệ, kiến trúc, tính năng, tối ưu hiệu năng, kết quả, hướng phát triển và tài liệu tham khảo.
- [ ] Cập nhật [báo cáo kỹ thuật](OFFICEHOURS-MOBILE-REPORT.md) và [ảnh minh chứng](../report-screenshots/README.md) với hai luồng AI, số liệu Performance, định vị hai máy và bản đồ mới. Chụp bằng tài khoản demo.
- [ ] Chuẩn bị một kịch bản demo xuyên suốt và một video hoặc bộ ảnh dự phòng. Đảm bảo cả hai thành viên có thể trình bày và tái hiện các luồng theo yêu cầu của đề.

App có 28 màn hình trong danh mục và deck có 15 slide. Bộ ảnh báo cáo ngày 06/12 có 24 ảnh. Bộ ảnh nghiệm thu bổ sung nằm trong mục 5. Lần kiểm tra gần nhất ghi trong bàn giao có 48 bộ Jest với 536 test đạt.

## 5. Nhật ký nghiệm thu Android debug ngày 07/12/2026

Khoảng 12:29–13:06 (UTC+7). Mobile `main` tại `374b8e5` với working tree đang sửa, APK debug ARM64 có sẵn trong repo và được cài đè lúc 12:30. RMX3563, Android 14, Wi‑Fi, REST và Metro qua ADB reverse USB. Spring Boot `feature/realtime-hybrid` tại `e07a53c`, PostgreSQL local (Flyway V16), Redis trả `PONG`, health `UP`. Android và backend dùng Firebase `officehours-a5acd`.

| Ca | Kết quả trên thiết bị và bằng chứng |
| --- | --- |
| **MAP-01** — Booking → campus → Block 11 → tầng → phòng | **Đạt trên debug.** Booking trực tiếp đã xác nhận mở đúng Block 11, tầng 2, phòng 201.B11 khi định vị hệ thống tắt. Nút **Xem tòa nhà** zoom và tách tầng. **Sơ đồ tầng** chọn sẵn tầng 2, có điểm đánh dấu và dòng 201 được tô sáng. Đổi sang tầng 3, quay lại tầng 2, về tòa, **Toàn campus** và quay lại booking đều hoạt động. Khung campus ban đầu đặt B11 sát mép trên và tòa chạm mép trái/phải khi zoom. Pan và nút thu phóng hoạt động. [Booking](../report-screenshots/25-qa-map-booking.png), [campus](../report-screenshots/26-qa-map-campus.png), [tòa](../report-screenshots/27-qa-map-block11.png), [phòng](../report-screenshots/28-qa-map-floor-room.png), [đổi tầng](../report-screenshots/29-qa-map-floor-switch.png), [pan](../report-screenshots/30-qa-map-campus-pan.png). |
| **MAP-02** — Định vị và cảm biến | **Đạt một phần.** App vẫn mở phòng khi định vị hệ thống tắt. Khi bật, có chấm, vòng sai số, trạng thái **Ngoài campus**, dòng **Máy không có barometer** và nút đưa camera về vị trí. Khi app ước lượng vị trí ở B11, chọn tay tầng 2 hiện nhãn **B11 · tầng 2 (tự chọn)**. Bật **Remove animations** trên Android và xác nhận vẫn mở được tòa và sơ đồ. Còn khảo sát GPS, lối vào, tọa độ thật, GPS yếu, quyền bị từ chối, pinch/xoay hai ngón và hiệu năng release. [GPS](../report-screenshots/31-qa-map-gps.png), [đưa camera về vị trí](../report-screenshots/32-qa-map-gps-recenter.png), [chọn tầng tay](../report-screenshots/59-qa-map-manual-floor.png), [giảm chuyển động](../report-screenshots/61-qa-map-reduced-motion.png). |
| **FS-01** — Duyệt booking và nhân bản Firestore | **Đạt.** Hai booking chuyển `PENDING` → `CONFIRMED`. Cả tài liệu sinh viên và giảng viên đổi `updatedAt` trên Cloud Firestore. Android cập nhật trong tối đa 2,65 giây ở chi tiết và 1,73 giây ở danh sách chờ duyệt, qua quan sát ảnh liên tiếp, không kéo tải lại. Backend ghi `GET` chi tiết sau duyệt. Hai thông báo `BOOKING_CONFIRMED` có trong Cloud Firestore. Tài khoản thứ ba bị từ chối đọc booking (`403`). Đổi sinh viên → giảng viên → sinh viên trên Android hiển thị giao diện đúng vai trò. Next.js chạy Webpack do Turbopack lặp tải, và trang chi tiết web gặp lỗi `Too many re-renders`. Gửi yêu cầu duyệt qua REST từ phiên giảng viên đã đăng nhập trên trình duyệt. [Trước](../report-screenshots/33-qa-firestore-pending.png), [sau](../report-screenshots/34-qa-firestore-confirmed.png), [danh sách sau duyệt](../report-screenshots/35-qa-firestore-pending-list-after.png). |
| **FS-02** — Thông báo và cursor | **Bị chặn.** Tài khoản sinh viên đọc được thông báo riêng trên Cloud Firestore. Truy vấn `read == false` theo `createdAt desc` trả `400` do thiếu index. Không có index cho collection group `notifications`; yêu cầu chỉ tạo index trong repo trả `403` do quyền. Chưa thử trang tiếp hoặc đánh dấu đã đọc. Không tìm thấy điểm vào **Thông báo** từ giao diện sinh viên, nên ca duyệt lần hai giữ app ở danh sách chờ duyệt. |
| **AI-01** — Tóm tắt biên bản | **Đạt sau khi đánh dấu Đã gặp.** Nút tạo bản nháp bị vô hiệu khi ghi chú trống. Khi ngắt Wi‑Fi qua chế độ máy bay, app báo lỗi và giữ ghi chú. Khi có mạng, Gemini tạo bản nháp tiếng Việt và giữ nguyên ghi chú cho đến khi chọn **Dùng bản tóm tắt**. Sửa bản nháp rồi lưu thành công với `PATCH` HTTP `200` sau khi API `complete` trả `200`. Đã đối chiếu nội dung sửa trong PostgreSQL. Điểm vào **Biên bản** của booking còn `CONFIRMED` cho mở màn nhưng lưu trả `409`. [Trống](../report-screenshots/47-qa-summary-empty.png), [mất mạng](../report-screenshots/49-qa-summary-offline.png), [bản nháp](../report-screenshots/50-qa-summary-draft.png), [lỗi lưu](../report-screenshots/53-qa-summary-save-conflict.png), [áp dụng sau khi đánh dấu đã gặp](../report-screenshots/55-qa-summary-completed-applied.png), [sau lưu](../report-screenshots/56-qa-summary-saved.png). |
| **AI-02** — Nhận dạng ảnh và lưu lịch | **Đạt OCR và lưu.** Ban đầu Gemini trả `401` App Check. Đăng ký debug token cho RMX3563 và mở lại app, sau đó thử ảnh bản cắt từ trang 1 PDF người dùng. Gemini đọc được một dòng CSW 309, ngày 25/11, 07:30–11:30, LAB403.B08. Sửa Thứ 5 thành Thứ 4 theo bản gốc, nhập ngày đầy đủ `25/11/2026`, chọn **Gộp thêm**. Batch HTTP `201`, thêm 1, bỏ qua 0, thay 0. Đã đối chiếu dòng lưu và lịch sử import qua REST. Ảnh mờ và ảnh không có thời khóa biểu đều báo chưa đọc được dòng nào và không lưu. Màn review sau OCR vẫn ghi **Đọc từ file PDF**. Màn **Lịch của tôi** hiển thị theo thứ trong tuần hiện tại, nên dòng 25/11 xuất hiện dưới 09/12 dù REST lưu đúng ngày. [Ảnh đầu vào](../report-screenshots/62-qa-ocr-aao-input.png), [bản nháp](../report-screenshots/41-qa-ocr-aao-review.png), [đã sửa](../report-screenshots/42-qa-ocr-aao-edited.png), [đã lưu](../report-screenshots/43-qa-ocr-aao-saved.png), [lịch sử nhập](../report-screenshots/44-qa-ocr-import-history.png), [ảnh mờ](../report-screenshots/45-qa-ocr-blurred-rejected.png), [ảnh khác](../report-screenshots/46-qa-ocr-nontimetable-rejected.png), [ngày hiển thị](../report-screenshots/63-qa-ocr-schedule-display.png). |
| **PDF-01** — Chọn PDF trực tiếp | **Lỗi parser.** Tệp AAO mới trong Download mở được và hiện 4 dòng, cả 4 cần sửa. PDF có giờ ở cả bốn dòng (07:30–11:30, 12:30–14:30, và hai dòng 14:30–16:30) nhưng parser để trống giờ bắt đầu và kết thúc. Ca PDF dừng ở review. Dòng lưu ở ca AI-02 đến từ ảnh cắt trang 1. [Review PDF](../report-screenshots/39-qa-pdf-review.png). |
| **PERF-01** — Firebase Performance | **Đạt ở log SDK, chờ Console.** Build debug ARM64 tạm có `firebase_performance_logcat_enabled`. `booking_list_fetch` 29 mẫu, trung vị 64,200 ms (28,192–437,149); `booking_projection_refresh` 6 mẫu, trung vị 73,433 ms (65,869–102,353); `location_to_render` 3 mẫu, trung vị 0,961 ms (0,801–4,201). Đây là thời lượng trace SDK. Giá trị counter `capture_to_frame_ms` và tổng hợp Cloud chưa được xác nhận. Console chuyển tới trang đăng nhập Google. `presence_publish` chờ ca RTDB hai máy. [Màn booking](../report-screenshots/57-qa-perf-bookings.png), [GPS](../report-screenshots/58-qa-perf-gps.png), [log SDK](../report-screenshots/60-qa-perf-native-log.txt). |

Backend local chỉ có phòng B08 và B09. Ca MAP dùng bản ghi mẫu 201.B11 từ danh mục của app, tọa độ tạm ở tâm Block 11, và gán vào hồ sơ giảng viên demo trong phiên test. Đã khôi phục phòng 101.B08, xóa phòng tạm, hủy bốn booking QA để trả slot và cài lại APK debug gốc. Giữ một dòng OCR đã nhập vào tài khoản sinh viên demo, bản biên bản của booking demo hiện hữu và mục App Check debug đã đăng ký. Đã khôi phục cài đặt vị trí, hiệu ứng hệ thống, bàn phím, chế độ máy bay và phiên sinh viên trên điện thoại.

### Ca cần thiết bị thứ hai hoặc điều kiện riêng

- **Cần Android thứ hai:** booking/chat đồng thời trên hai máy và toàn bộ ca GPS hai chiều qua RTDB trong giờ hẹn. Kiểm tra cả hai node UID, tắt chia sẻ, chạy nền, mất mạng, hết giờ và dọn node. Đo `presence_publish` trong ca này. Để đối chiếu barometer, dùng máy thứ hai có cảm biến áp suất.
- **Một Android và một phiên web đủ:** duyệt lịch, listener Firestore và kiểm tra thông báo cập nhật giữa hai tài khoản demo.
- **Một Android đủ cho FCM test:** cần quyền gửi test tới token riêng và kiểm tra foreground/background/đã đóng. Push nghiệp vụ riêng tư còn cần backend quản lý đăng ký thiết bị để gửi đích danh.
- **Firebase Console:** xác nhận custom traces sau khi dữ liệu được gửi và xử lý. Ca Firestore cursor cần composite index đã sẵn sàng.


### Bản đồ kiến trúc và hồ sơ sau commit

Mốc mã mobile 4f98b78 gồm bảy commit tính năng. Cutaway có tầng mở, bố cục B11 tầng 2 theo bản vẽ ngày 18.02.2025 và lõi cầu thang/thang máy. Nội thất các tầng khác còn khái quát. Nhãn hiện dùng tầng 1 là trệt theo PDF, cần đối chiếu quy ước trong phác thảo người dùng với thực địa.

[Campus](../report-screenshots/64-qa-architecture-campus.png) · [Cutaway](../report-screenshots/65-qa-architecture-block11-cutaway.png) · [Tầng 2](../report-screenshots/66-qa-architecture-block11-floor2.png) · [Tầng 3](../report-screenshots/67-qa-architecture-block11-floor3.png)

Bộ trình bày được cập nhật thành 15 slide, có ảnh map mới, hai luồng AI, số liệu log SDK Performance và ghi chú người thuyết trình. TypeScript, ESLint, 536 test trong 48 bộ đạt ở lượt trước commit. Backend, Metro, web và container OfficeHours đã dừng.
