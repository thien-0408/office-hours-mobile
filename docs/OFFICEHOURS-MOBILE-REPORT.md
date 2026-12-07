# Tư liệu viết báo cáo đồ án OfficeHours Mobile

**Môn học:** CSW434 — Advanced Mobile Programming

**Bối cảnh:** Eastern International University (EIU)

**Bản đối chiếu:** 07/12/2026. Mobile trên nhánh main tại 4f98b78, gồm bảy commit theo tính năng. Backend local feature/realtime-hybrid tại e07a53c. Android RMX3563, Android 14, debug ARM64.

**Kết quả nghiệm thu 07/12/2026.** Hai luồng Gemini đã chạy thật sau khi đăng ký App Check debug token. Firestore cập nhật booking trên Android trong tối đa 2,65 giây ở chi tiết và 1,73 giây ở danh sách. Ba trace Performance có log SDK. Bản đồ có cutaway và sơ đồ phòng Block 11 theo bản vẽ. Chi tiết lỗi và ca còn mở nằm trong [checklist nghiệm thu](CSW434-COMPLETION-CHECKLIST.md).

Tài liệu dùng để viết báo cáo kỹ thuật, chuẩn bị hình minh họa và bảo vệ đồ án. Khi nộp, cập nhật tên thành viên, giảng viên, phiên bản bàn giao và số liệu đo của nhóm. Kết quả kiểm chứng gồm lượt chạy trên Android, kiểm tra API với backend local và kiểm tra project Firebase dev. [Ảnh Android và chú thích](../report-screenshots/README.md) · [Kết quả kiểm tra backend và Firebase](BACKEND-FIREBASE-SETUP.md)

## 1. Tóm tắt có thể dùng trong báo cáo

OfficeHours Mobile là ứng dụng React Native hỗ trợ sinh viên EIU tìm giảng viên, đặt lịch tư vấn và tìm phòng hẹn. Giảng viên thiết lập khung giờ tiếp sinh viên, xử lý yêu cầu và ghi nhận kết quả buổi gặp. Ứng dụng dùng Spring Boot chung với web, gọi REST cho nghiệp vụ và dùng STOMP trên WebSocket để chat theo lịch hẹn. PostgreSQL lưu dữ liệu nghiệp vụ chính. Firestore báo thay đổi booking và thông báo, còn Realtime Database giữ vị trí chia sẻ theo phiên hẹn. Bản đồ khuôn viên dẫn từ booking đến tòa, tầng và phòng, kết hợp GPS và ước lượng tầng bằng cảm biến áp suất. Gemini hỗ trợ tóm tắt ghi chú và trích xuất thời khóa biểu từ ảnh. Người dùng xem và có thể chỉnh sửa nội dung trước khi lưu. [Trạng thái nghiệm thu và kịch bản Android](CSW434-TEST-HANDOFF.md)

**Từ khóa:** React Native, đặt lịch tư vấn, STOMP, WebSocket, React Query, PostgreSQL, Firebase, GPS, bản đồ 3D, trích xuất PDF.

## 2. Bài toán, mục tiêu và phạm vi

### 2.1 Bài toán

- Việc hỏi giờ rảnh qua email hoặc tin nhắn có thể tạo nhiều lượt trao đổi và khó đối chiếu với thời khóa biểu. Đây là động cơ thiết kế. Nếu báo cáo cần khẳng định mức độ phổ biến, nhóm cần bổ sung phỏng vấn, khảo sát hoặc số liệu có phương pháp thu thập.
- Một lịch hẹn cần nối ba thông tin: giờ giảng viên có thể tiếp, giờ sinh viên có thể tham gia và trạng thái xác nhận. Dữ liệu có thể thay đổi sau khi một người mở màn hình chọn slot.
- Sau khi đặt, người dùng cần biết lịch hẹn còn hiệu lực, phòng hoặc link họp, thay đổi gần nhất và kênh trao đổi đúng ngữ cảnh.
- Trong khuôn viên, GPS hữu ích để ước lượng block và hướng tiếp cận. Dữ liệu phòng đích đến từ hồ sơ giảng viên. Bài toán nhận diện phòng chính xác trong nhà nằm ngoài khả năng của GPS trên điện thoại.

### 2.2 Tác nhân và trường hợp sử dụng

| Tác nhân | Nhu cầu | Chức năng liên quan |
|---|---|---|
| Sinh viên (`STUDENT`) | Tìm người tư vấn và giờ phù hợp, biết địa điểm, theo dõi kết quả | Tìm giảng viên, chọn slot, gửi yêu cầu, đổi hoặc hủy, danh sách chờ, lịch bận, chat, tìm phòng |
| Giảng viên (`LECTURER`) | Chỉ mở các khung tiếp phù hợp, xử lý yêu cầu, ghi kết quả | Availability, ngoại lệ, hàng đợi duyệt, lịch hẹn, chat, đã gặp/vắng mặt, ghi chú biên bản |
| Quản trị viên (`ADMIN`) | Quản lý tài khoản và theo dõi trạng thái hệ thống | Danh sách và chỉnh sửa user, vai trò, khoa, vô hiệu hóa, thông báo. Thống kê campus có route mẫu |
| Hệ thống | Duy trì tính nhất quán và chuyển dữ liệu đúng kênh | Kiểm tra quyền và xung đột, xử lý offer, lưu timeline, đồng bộ bản sao sau commit theo kiến trúc backend |

Đề tài tập trung vào đặt lịch cá nhân, lịch bận, chat, bản đồ và vận hành app mobile. Đặt nhóm, đặt định kỳ, dashboard phân tích nghiên cứu và thuật toán chỉ đường nội bộ nằm trong phần mở rộng. Một số tính năng web/backend có phạm vi rộng hơn mobile. [Kế hoạch mobile](../MOBILE-PLAN.md) · [Hợp đồng API](../../office-hours/docs/capstone-api-endpoints.md)

### 2.3 Đối chiếu mục tiêu môn học

| Mục tiêu trong kế hoạch CSW434 | Bằng chứng đang có | Cần bổ sung khi nộp |
|---|---|---|
| Chủ đề realtime, giao tiếp hai chiều | Chat STOMP gửi/nhận, typing, read, tải bù qua REST. Có kiểm thử client và quản lý kết nối | Quay luồng trên hai thiết bị hoặc hai client với backend thật, ghi điều kiện mạng |
| Tối thiểu 20 màn hình | Đăng ký 28 route, gồm Welcome số 0 và màn số 1–27. Campus Activity dùng placeholder. Một số luồng có TODO | Đếm theo tiêu chí chấm của môn và lập bảng ảnh màn hình thực tế |
| Firebase là database chính theo đề | PostgreSQL giữ dữ liệu nghiệp vụ. Android đã dùng Firebase Auth. Backend đã ghi dữ liệu thử vào Firestore và RTDB. Rules RTDB đã qua kiểm thử emulator | Xác nhận bằng văn bản việc chấp nhận hybrid, kể cả việc chat chạy trên Spring Boot. Đã xác minh listener booking. Còn GPS hai máy, push đích danh thiết bị và xác nhận kiến trúc hybrid theo yêu cầu môn |
| Filter, index, phân trang | REST lọc theo vai trò, trạng thái, khoa hoặc khoảng ngày tùy API. Danh sách REST dùng page index, chat dùng cursor, schema mô tả index | Đưa ví dụ query thật và chỉ số phản hồi. Nếu yêu cầu Firestore filter/index, cần có truy vấn và bằng chứng riêng |
| Batch, lazy loading, cache | Import PDF qua batch, React Query dùng cache trong bộ nhớ, FlashList ở một số danh sách, tải trang tiếp | Đo thời gian, bộ nhớ và request theo cỡ dữ liệu. Kiểm tra riêng cache bền vững nếu đề yêu cầu offline |
| Firebase Performance Monitoring | Ba trace đã ghi log SDK Android | Xác nhận dữ liệu trên Console và đo presence_publish trong ca hai máy |
| Tối thiểu hai tính năng AI | Gemini tóm tắt biên bản và OCR ảnh, người dùng sửa trước khi lưu | Bổ sung đánh giá chất lượng trên tập dữ liệu lớn hơn. PDF text có ca thiếu giờ |
| Thuyết trình 10–15 slide | Có thể dùng các sơ đồ, bảng tính năng và kịch bản demo ở cuối file | Đối chiếu 8 mục của đề gốc, bổ sung ảnh thật và số liệu có nguồn |

## 3. Kiến trúc hệ thống

### 3.1 Ba repository

| Repo | Vai trò | Điểm tham chiếu |
|---|---|---|
| `office-hours-mobile` | React Native, tích hợp hệ điều hành, UI theo vai trò, cache, chat, bản đồ, PDF | `App.tsx`, `src/`, `android/`, `modules/`, `__tests__/` |
| `office-hours` | Web Next.js và tài liệu hợp đồng dùng chung | `docs/PROJECT-HUB.md`, `docs/capstone-api-endpoints.md`, `docs/capstone-db-schema.md` |
| `office-hours-backend` | Spring Boot dùng chung cho web và mobile, nhánh `feature/realtime-hybrid` | `OfficeHours/ARCHITECTURE.md`, module nghiệp vụ, DTO và migration |

Backend được tổ chức theo modular monolith. Mỗi module nghiệp vụ có trách nhiệm riêng và giao tiếp với module khác qua `spi` hoặc sự kiện. Có thể trình bày các cụm `auth/user`, `availability/schedule/semester`, `booking/allocation`, `chat`, `notification`, `realtime`. Transaction đặt ở tầng service. Spring Modulith và ArchUnit kiểm tra ranh giới module theo tài liệu backend. [Bản đồ dự án](../../office-hours/docs/PROJECT-HUB.md) · [Kiến trúc backend](../../office-hours-backend/OfficeHours/ARCHITECTURE.md)

```mermaid
flowchart LR
    M[OfficeHours Mobile] -->|REST với JWT| B[Spring Boot]
    W[OfficeHours Web] -->|REST với JWT| B
    M <-->|STOMP trên WebSocket| B
    B -->|Giao dịch nghiệp vụ| PG[(PostgreSQL)]
    B -->|Cache slot và giới hạn tần suất| R[(Redis)]
    M -->|Custom token| A[Firebase Auth]
    B -->|Projection sau commit| F[(Firestore)]
    B -->|Metadata phiên vị trí| D[(Realtime Database)]
    B -.->|API FCM đã kiểm tra validate_only| C[FCM]
    F -->|Listener làm mới cache REST| M
    M -.->|Ghi tọa độ qua SDK| D
    D -.->|Đọc tọa độ qua SDK| M
    C -.->|Nhận push, chờ nghiệm thu thiết bị| M
    M -->|Đọc PDF cục bộ| P[Expo module Kotlin và PDFBox]
    M -->|Vị trí và áp suất| S[Cảm biến thiết bị]
```

Đường nét đứt thể hiện luồng chưa nghiệm thu trên app. Đường nối cảm biến và PDF đi qua native module. Web và mobile dùng chung backend và hợp đồng dữ liệu.

### 3.2 Tổ chức mobile

| Vị trí | Trách nhiệm |
|---|---|
| `App.tsx` | Khởi tạo Inter, gesture root, safe area, QueryClient, SessionProvider, lớp giao diện và NavigationContainer |
| `src/navigation/` | Chọn auth stack hoặc navigator theo vai trò. Khai báo route, param và component |
| `src/features/` | Logic nghiệp vụ và UI theo nhóm auth, booking, schedule, chat, campus, profile, admin… |
| `src/api/` và `src/api/hooks/` | HTTP client, DTO, xử lý token/lỗi, query keys, hooks đọc/ghi và phân trang |
| `src/realtime/stomp/` | Quản lý WebSocket STOMP, vòng đời kết nối, đăng ký lại subscription |
| `src/realtime/location/` | Điều kiện chia sẻ, payload, giới hạn ghi và interface bộ truyền vị trí |
| `src/firebase/` | Đồng bộ phiên Firebase Auth trên Android, khởi tạo Gemini và App Check |
| `src/campus/` | Hình học, dữ liệu khuôn viên, bản đồ 3D, bản đồ đường phố, cảm biến và consent |
| `src/components/`, `src/theme/` | Token giao diện, thành phần dùng chung, motion, haptics |
| `modules/pdf-text/`, `android/`, `ios/` | Cầu nối Kotlin đọc PDF và cấu hình native. Android là mục tiêu kiểm chứng cho tính năng PDF |
| `database.rules.json`, `firebase/`, `__tests__/` | Quy tắc truy cập RTDB, emulator tests và bộ test ứng dụng |

### 3.3 Công nghệ và lý do lựa chọn

Phiên bản dưới đây lấy từ `package.json` trong cây làm việc.

| Công nghệ | Phiên bản khai báo | Vai trò và đánh đổi |
|---|---|---|
| React Native / React / TypeScript | `0.88.1` / `19.3.0` / `^6.0.3` | Dùng TypeScript cho DTO, route params và trạng thái. Tích hợp cảm biến/native module cần build riêng và thử trên thiết bị |
| Expo modules | Expo `~58.0.0` | Dùng location, sensors, SecureStore, DocumentPicker, file/image, haptics và GL trong app có thư mục native |
| React Navigation | 7.x | Native stack, bottom tabs, tham số route có kiểu và cấu hình theo role |
| TanStack React Query | `^5.107.1` | Cache, fetch, retry và invalidate theo query key. Cache có thể cũ, nên backend luôn kiểm lại thao tác ghi |
| FlashList | `2.3.2` | Ảo hóa view danh sách dài. Là giải pháp render, còn phân trang quyết định lượng dữ liệu tải |
| STOMP.js | `^7.5.0` | Tách đích gửi và kênh subscribe trên WebSocket. REST bổ sung lịch sử và đồng bộ sau reconnect |
| Three.js / React Three Fiber / Expo GL | `^0.187.0` / `^9.8.2` / `~58.0.4` | Render campus 3D từ hình học cục bộ. Chi phí GPU cần đo trên máy phổ thông |
| Reanimated / Gesture Handler | `4.7.1` / `~3.3.0` | Animation, cử chỉ, phản hồi chuyển màn và điều khiển bản đồ |
| Firebase app, Auth, AI và App Check | `27.2.0` | Android dùng custom token cho Firebase Auth. AI Logic và App Check đã có cấu hình khởi tạo |
| PDFBox Android / Jest | Theo Gradle / Jest `^29.6.3` | PDFBox trích text và tọa độ trên Android. Jest kiểm thử logic, UI, API giả lập và rules qua emulator riêng |

## 4. Thiết kế ứng dụng và điều hướng

App chờ nạp font và phục hồi phiên. Khi chưa có phiên, auth stack chọn Welcome hoặc Login dựa trên cờ đã xem Welcome. Khi đăng nhập, `ROLE_SPECS` quyết định tab và các màn chi tiết. Tham số như `bookingId`, `lecturerId` hoặc `slotId` nối màn hình với dữ liệu thực và hỗ trợ truy vấn chi tiết riêng. Mỗi tab là một điểm truy cập chính, còn stack giữ ngữ cảnh quay lại khi mở thông tin chi tiết.

| Vai trò | Tab |
|---|---|
| Sinh viên | Trang chủ, Giảng viên, Lịch hẹn, Bản đồ, Tôi |
| Giảng viên | Trang chủ, Duyệt, Lịch, Bản đồ, Tôi |
| Admin | Người dùng, Campus, Thông báo, Tôi |

### 4.1 Danh mục 28 route

`SV` = sinh viên, `GV` = giảng viên, `AD` = quản trị viên. Cột cuối mô tả những gì thấy từ đường gọi trong app. Tích hợp end-to-end cần môi trường chạy tương ứng.

| STT | Route | Tác nhân | Nội dung và tình trạng |
|---:|---|---|---|
| 0 | `Welcome` | Khách | Giới thiệu, cờ đã xem |
| 1 | `Login` | Khách | Đăng nhập email/mật khẩu qua REST, nạp hồ sơ |
| 2 | `Register` | Khách | Form đăng ký, kiểm tra dữ liệu đầu vào |
| 3 | `ForgotPassword` | Khách | Gửi yêu cầu đặt lại mật khẩu |
| 4 | `ResetPassword` | Khách | Nhập token và mật khẩu mới |
| 5 | `Dashboard` | SV, GV | Tổng quan theo role, lịch hẹn sắp tới. Một số dữ liệu booking polling 60 giây |
| 6 | `Profile` | SV, GV, AD | Xem và sửa thông tin được hỗ trợ. UI chọn phòng làm việc của GV còn TODO |
| 7 | `Settings` | SV, GV, AD | Cài đặt tài khoản, đổi mật khẩu, quyền riêng tư và quản lý consent |
| 8 | `Notifications` | SV, GV, AD | Danh sách REST, trạng thái đã đọc, liên kết sang booking hoặc waitlist khi có đích phù hợp |
| 9 | `Help` | SV, GV, AD | Trợ giúp, giải thích ứng dụng và quyền riêng tư |
| 10 | `LecturerSearch` | SV | Tìm kiếm, lọc khoa và tải danh sách giảng viên |
| 11 | `LecturerDetail` | SV | Hồ sơ, phòng, slot và trạng thái slot theo tuần |
| 12 | `BookSlot` | SV | Nhập chủ đề và tạo booking từ slot đã chọn |
| 13 | `BookingList` | SV, GV | Danh sách hẹn theo trạng thái, tải trang tiếp |
| 14 | `BookingDetail` | SV, GV | Chi tiết, timeline và thao tác theo quyền, trạng thái, thời điểm |
| 15 | `Reschedule` | SV | Chọn slot mới của cùng giảng viên và gửi yêu cầu đổi |
| 16 | `Waitlist` | SV | Danh sách chờ qua REST, đồng hồ hết hạn offer, chấp nhận hoặc từ chối |
| 17 | `MySchedule` | SV, GV | Lịch bận, thêm/xóa mục, lịch sử import |
| 18 | `ScheduleScan` | SV, GV | Chọn PDF AAO hoặc ảnh OCR Gemini, sửa các dòng và lưu batch |
| 19 | `Chat` | SV, GV | Chat STOMP, lịch sử REST, typing, read, gửi lại và điểm danh GV khi đủ điều kiện |
| 20 | `CampusMap` | SV, GV | Campus 3D, block/tầng/phòng, vị trí máy và bản đồ đường phố ngoài campus |
| 21 | `LocationConsent` | SV, GV | Giải thích, ghi nhận đồng ý, xin quyền vị trí hệ điều hành |
| 22 | `LiveMeeting` | SV, GV | Giao diện chia sẻ theo booking và trạng thái vị trí. Transport RTDB, đăng ký xóa khi ngắt kết nối trước khi ghi |
| 23 | `Availability` | GV | Quy tắc giờ tiếp lặp và ngoại lệ theo học kỳ |
| 24 | `ReviewQueue` | GV | Duyệt/từ chối, xem hàng đợi liên quan |
| 25 | `MeetingRecord` | GV | Ghi điểm danh và ghi chú qua REST. Gemini tạo bản nháp có thể sửa và áp dụng trước khi lưu |
| 26 | `UserAdmin` | AD | Danh sách, bộ lọc, chỉnh sửa và vô hiệu hóa. Tìm tên/email trên các trang đã tải |
| 27 | `CampusActivity` | AD | Route placeholder cho thống kê hoạt động campus |

Danh mục khớp với `SCREEN_NUMBER` và `SCREEN_COMPONENTS`. Kế hoạch ghi “27 màn hình” theo số thứ tự 1–27 và Welcome được đánh số 0. [Cấu hình vai trò](../src/navigation/roleConfig.ts) · [Registry màn hình](../src/navigation/screenComponents.ts)

### 4.2 Giao diện và khả năng sử dụng

- Quy tắc giao diện hiện hành ở mục 8 của tài liệu Mochy. Hệ màu tối và gradient hỗ trợ phân cấp, chữ mô tả hành động, biểu tượng ưu tiên thao tác hoặc trạng thái. Giao diện thực tế dùng component và token trong repo mobile.
- Dùng `AppText`, `Button`, `Field`, `Card`, `TopNav`, `StatusGlyph`, `Seg` để trang lại cùng một hệ thống chữ, khoảng cách, trạng thái và thao tác. Safe area dành chỗ cho tai thỏ và thanh hệ thống.
- Có loading/empty/error ở các luồng tương ứng, trong đó lỗi mạng khác lỗi nghiệp vụ. Sheet và motion dùng gesture, spring, phản hồi haptic và thiết lập giảm chuyển động ở thành phần có hỗ trợ.
- Trạng thái booking nên đi với chữ và glyph để màu chỉ là tín hiệu bổ trợ. Trên map, chú thích cho biết phòng đích, độ mới vị trí và nguồn tầng. Map dùng lớp bề mặt đục khi cần tránh blur đè lên GL canvas.
- Khi đưa ảnh vào báo cáo, chụp đủ ngữ cảnh thao tác: trạng thái trước và sau, thông báo lỗi, xác nhận của người dùng. Mock HTML hữu ích để minh họa thiết kế ban đầu, còn ảnh app thể hiện triển khai.

Nguồn: [Quy tắc giao diện §8](STYLE-MOCHY.md#8-quy-tắc-giao-diện-đã-chốt-12112026) · [Mock giao diện](mockups-mochy/index.html) · [Theme](../src/theme/tokens.ts)

## 5. REST, phiên đăng nhập và quản lý dữ liệu

### 5.1 Hợp đồng chung

- API có tiền tố `/api/v1`. JSON dùng `camelCase`, ID nghiệp vụ phần lớn là UUID. `booking_events` và `chat_messages` có ID số, dùng được cho timeline và cursor.
- Thời điểm tuyệt đối ở dạng ISO-8601/UTC. Giao diện trình bày giờ theo `Asia/Ho_Chi_Minh`. Ngày trong tuần theo ISO từ Thứ Hai = 1 đến Chủ Nhật = 7. Rule lặp theo giờ địa phương khác với thời điểm bắt đầu/kết thúc của một slot cụ thể.
- Request có `Accept: application/json`, `Accept-Language`, `X-Request-Id` và Bearer token cho endpoint cần xác thực. Timeout mặc định 15 giây. HTTP `204` được xử lý như phản hồi rỗng.
- Phân trang REST dạng `{ content, totalElements, totalPages, page, size }`, với `page` bắt đầu từ 0. Chat trả mảng và dùng `before`/`after`. Một số endpoint như lịch bận và waitlist cá nhân trả mảng trực tiếp.
- Lỗi hệ thống theo `{ status, error, message, path, timestamp, details? }`. UI dựa vào mã `error` và HTTP `status`, hiển thị lỗi theo trường hoặc dòng nếu hợp đồng có chi tiết. Ví dụ `409` cho tranh chấp trạng thái, `422` cho xung đột nghiệp vụ hoặc dòng import, và `429` cho giới hạn tần suất.

### 5.2 Luồng phiên

1. App gửi `POST /auth/login`, nhận bộ token và ghi qua Expo SecureStore.
2. `GET /users/me` trả hồ sơ và vai trò. `SessionProvider` công bố `signedIn`, rồi navigator chuyển vào tab của role.
3. Lúc khởi động lại, app đọc bộ token và lấy lại hồ sơ. Thiếu token hoặc phiên hết hạn đưa ứng dụng về auth stack.
4. Với `401 INVALID_TOKEN` hoặc `401 UNAUTHENTICATED` trên request phù hợp, API client dùng một promise refresh chung cho nhiều request cùng gặp lỗi. Refresh thành công lưu cả access token và refresh token mới rồi thử lại request một lần. Client có kiểm tra token đã được thay bởi request khác để tránh refresh lặp.
5. Lỗi mạng khi refresh giữ token để có thể phục hồi trong lần thử sau. Lỗi refresh còn lại xóa token và phát sự kiện hết phiên. Đăng xuất dọn cache và dữ liệu phiên cục bộ kể cả khi gọi backend gặp lỗi.
6. Sau khi xác thực được phiên REST, Android lấy custom token, đăng nhập Firebase và đối chiếu UID. App dọn phiên Firebase khi đăng xuất hoặc hết phiên REST.

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant M as Mobile
    participant S as SecureStore
    participant B as Spring Boot
    U->>M: Đăng nhập
    M->>B: POST /auth/login
    B-->>M: accessToken và refreshToken
    M->>S: Lưu bộ token
    M->>B: GET /users/me
    B-->>M: Hồ sơ và role
    M-->>U: Mở tab theo role
    M->>B: Request cần JWT
    B-->>M: 401 INVALID_TOKEN
    M->>B: POST /auth/refresh
    B-->>M: Bộ token mới
    M->>S: Ghi bộ token mới
    M->>B: Gửi lại request một lần
```

Access token là JWT ngắn hạn, refresh token được quay vòng theo tài liệu backend. Điều hướng theo vai trò là kiểm soát giao diện. Server vẫn xác thực và phân quyền từng request theo vai trò và tài nguyên. [HTTP client](../src/api/client.ts) · [Lưu token](../src/api/tokenStore.ts) · [SessionProvider](../src/features/auth/session/SessionProvider.tsx)

### 5.3 Cache và cập nhật UI

- Query keys nhóm dữ liệu theo miền, khóa lọc và ID. `staleTime` mặc định 30 giây. Client retry lỗi mạng hoặc `5xx` với tối đa hai lần thử lại. Mutation mặc định tắt retry, phù hợp với nghiệp vụ có tác động dữ liệu.
- Màn hình danh sách dùng `useInfiniteQuery` tùy luồng, bắt đầu trang 0, kích thước mặc định 20 từ helper. App nối `content` đã tải và dừng khi đến `totalPages`. Admin tìm tên/email trong tập đã tải, nên kết quả phụ thuộc số trang đang có.
- Mutation thành công làm mới hoặc cập nhật cache liên quan theo hook. Ví dụ một thay đổi booking ảnh hưởng danh sách, chi tiết, timeline hoặc slot khả dụng. Khi người dùng đổi tài khoản, cache phiên trước được xóa.
- Dashboard có polling booking 60 giây ở các query liên quan và điều kiện foreground. Notifications và Waitlist có REST. Listener Firestore booking/thông báo làm mới cache REST. FCM đã có xử lý nhận và điều hướng trên Android.
- Một slot trong Firestore là dữ liệu dùng chung. Backend vẫn cần kiểm tra lịch bận và booking của sinh viên cụ thể trước khi trả slot cá nhân hóa hoặc chấp nhận yêu cầu.

Nguồn: [QueryClient](../src/api/queryClient.ts) · [Hooks API](../src/api/hooks/) · [Polling Dashboard](../src/features/dashboard/hooks.ts)

### 5.4 Bảng endpoint phục vụ mô tả và demo

Các path dưới đây đã lược tiền tố `/api/v1`. Ký hiệu `{id}` là ID của tài nguyên ở cụm tương ứng.

| Nghiệp vụ | API chính | Ghi chú |
|---|---|---|
| Xác thực | `POST /auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password` | Xác thực thường và vòng đời token |
| Tài khoản | `GET/PATCH /users/me`, `POST /users/me/change-password` | Hồ sơ và đổi mật khẩu |
| Danh bạ | `GET /departments`, `/lecturers`, `/lecturers/{id}`, `/lecturers/{id}/slots`, `/users/me/suggested-slots` | Danh sách khoa, tìm kiếm, phòng làm việc, slot và gợi ý |
| Học kỳ | `GET /semesters`, `/semesters/active` | Học kỳ là phạm vi áp dụng lịch và availability |
| Availability | `GET/POST /lecturers/{id}/availability-rules`, `PATCH/DELETE /availability-rules/{id}`, `GET/POST /lecturers/{id}/availability-exceptions`, `DELETE /availability-exceptions/{id}` | Quy tắc và ngoại lệ |
| Lịch bận | `GET/POST /users/me/schedule-entries`, `DELETE /schedule-entries/{id}`, `POST /users/me/schedule-entries/batch`, `GET /users/me/schedule-imports` | Lịch thủ công, lô import, lịch sử |
| Booking | `POST/GET /bookings`, `GET /bookings/{id}`, `/bookings/{id}/timeline`, `PATCH /bookings/{id}` | Tạo, liệt kê, xem, xem lịch sử và cập nhật link họp |
| Hành động booking | `POST /bookings/{id}/confirm`, `/decline`, `/cancel`, `/reschedule`, `/complete`, `/no-show` | Chuyển trạng thái theo vai trò và quy tắc |
| Biên bản | `PATCH /bookings/{id}/meeting-record` | `{ attended, notes? }` |
| Waitlist | `POST /slots/{id}/waitlist`, `GET /waitlist/me`, `DELETE /waitlist/{id}`, `POST /waitlist/{id}/accept`, `/decline` | Vào/rời, nhận hoặc từ chối offer |
| Hàng chờ GV | `GET /lecturers/me/slot-waitlist`, `GET /slots/{id}/waitlist` | Danh sách hàng đợi theo slot |
| Chat | `GET /bookings/{id}/messages`, `POST /bookings/{id}/messages/read`, WebSocket `/ws` | Lịch sử, đã đọc và trao đổi hai chiều |
| Thông báo | `GET /notifications`, `POST /notifications/{id}/read`, `/notifications/read-all` | REST có bộ lọc và đánh dấu đã đọc |
| Campus | `GET /campus/rooms` | Tùy chọn `buildingCode`, dữ liệu phòng đích |
| Admin | `GET /users`, `GET/PATCH/DELETE /users/{id}` | Danh sách, chi tiết, cập nhật và vô hiệu hóa |
| Firebase | `POST /realtime/firebase-token` | Android gọi khi đăng nhập và khi khôi phục phiên REST |

**Chỗ cần đối chiếu khi chốt hợp đồng:** tài liệu API mục 5 ghi `participants?` trong mô tả response booking. `BookingResponse.java` ở backend và type `Booking` của mobile hiện thiếu trường này, phù hợp với phạm vi đặt cá nhân. Tài liệu màn hình viết `offerExpiresAt` cho bộ đếm của waitlist, còn `GET /waitlist/me` trả `offeredExpiresAt` theo hợp đồng API mục 6 và `MyWaitlistResponse.java`. `offerExpiresAt` xuất hiện ở dữ liệu projection Firestore và DTO hàng đợi trong ngữ cảnh riêng. Giữ nguyên tên từng hợp đồng khi vẽ bảng dữ liệu. [Đặc tả API](../../office-hours/docs/capstone-api-endpoints.md) · [DTO booking backend](../../office-hours-backend/OfficeHours/src/main/java/eiu/officehours/booking/spi/BookingResponse.java) · [DTO waitlist backend](../../office-hours-backend/OfficeHours/src/main/java/eiu/officehours/allocation/model/responses/MyWaitlistResponse.java) · [DTO mobile](../src/api/domainTypes.ts)

## 6. Nghiệp vụ đặt lịch, danh sách chờ và biên bản

### 6.1 Availability, lịch bận và slot

- **Availability rule** là mẫu thời gian tiếp sinh viên của giảng viên theo học kỳ và thứ trong tuần. Rule chứa thời điểm trong ngày và tham số chia slot. **Exception** sửa lịch ở một khoảng cụ thể, ví dụ chặn một ngày bận (`BLOCK`) hoặc thêm khung khác (`ADD`). **Schedule entry** là khoảng đã bận, lấy từ PDF hoặc nhập tay.
- **Slot** là khung giờ cụ thể có ID để booking và waitlist cùng tham chiếu. Theo tài liệu backend, slot được materialize, có thể cache ngắn hạn; khi hiển thị, backend áp thêm dữ liệu trùng lịch của người yêu cầu. `available: false` và `conflict: true` mô tả những tình huống khác nhau.
- **Booking** là yêu cầu hay lịch hẹn của sinh viên cho một slot. ID này dùng cho timeline, chat, biên bản và chuyến chia sẻ vị trí. Link họp hiệu lực lấy từ override của booking hoặc link của slot. `meetingUrl = null` đi với luồng gặp trực tiếp.
- Gợi ý slot theo backend dùng cửa sổ ứng viên 14 ngày và loại các khoảng trùng trước khi áp giới hạn. Đây là lọc/gợi ý theo điều kiện nghiệp vụ.

### 6.2 Vòng đời booking

```mermaid
stateDiagram-v2
    [*] --> PENDING: Sinh viên gửi yêu cầu
    PENDING --> CONFIRMED: Giảng viên duyệt
    PENDING --> DECLINED: Từ chối, thua cạnh tranh hoặc quá giờ
    PENDING --> CANCELLED: Rút hoặc đổi lịch
    CONFIRMED --> CANCELLED: Hủy hoặc đổi đúng điều kiện
    CONFIRMED --> COMPLETED: Đã gặp hoặc job theo hợp đồng
    CONFIRMED --> NO_SHOW: Giảng viên xác nhận vắng
    CANCELLED --> [*]
    DECLINED --> [*]
    COMPLETED --> [*]
    NO_SHOW --> [*]
```

Luồng chấp nhận offer có thể tạo booking `CONFIRMED` trực tiếp theo hợp đồng waitlist. Đổi lịch hủy booking cũ và tạo booking mới `PENDING` trong một giao dịch. Timeline ghi sự kiện chuyển trạng thái. Trong trường hợp job tự đánh `COMPLETED` sau 24 giờ kể từ `endAt`, booking có thể chưa có meeting record, nên trạng thái kết thúc cần đọc cùng bằng chứng điểm danh.

1. Sinh viên chọn giảng viên, tuần và slot, gửi `{ slotId, topic? }`.
2. Server kiểm tra slot, lịch bận và booking đang hoạt động. Có thể có nhiều yêu cầu `PENDING` cho một slot, nhưng sinh viên gửi lặp có thể nhận `BOOKING_ALREADY_REQUESTED`. Tranh chấp hoặc slot đã có lịch xác nhận có thể trả `409`; lỗi trùng lịch theo hợp đồng có thể trả `422`.
3. Khi giảng viên xác nhận, thao tác thắng cập nhật booking và từ chối các yêu cầu cạnh tranh theo hợp đồng backend. Lớp dữ liệu dùng ràng buộc loại trừ GiST trên giảng viên và `time_range` cho trạng thái `CONFIRMED`. Hai khoảng `[start, end)` liền nhau không giao nhau tại điểm kết thúc.
4. Hủy booking `CONFIRMED` áp mốc báo trước 24 giờ theo hợp đồng, có ngoại lệ Admin ở backend. Nếu đổi lịch, slot mới thuộc cùng giảng viên và qua lại kiểm tra xung đột, quy tắc báo trước.
5. Từ lúc bắt đầu, giảng viên có thể chọn đã gặp hoặc vắng mặt theo quy tắc quyền/trạng thái. Ghi nhận thủ công có ý nghĩa nghiệp vụ độc lập với GPS. Biên bản có thể lưu thêm ghi chú.

### 6.3 Danh sách chờ

- Mỗi entry gắn với một slot. Nếu slot không còn chỗ phù hợp và backend cho phép, sinh viên vào hàng `WAITING`. App có thể nhận `OFFERED` và hiển thị thời gian còn lại từ `offeredExpiresAt`.
- Khi sinh viên chấp nhận, backend tái kiểm tra quyền, thời hạn và xung đột, rồi trả booking xác nhận nếu thành công. Offer hết hạn có thể trả `WAITLIST_OFFER_EXPIRED`. Một lỗi xung đột `422` khi accept có thể giữ entry ở `OFFERED` theo wrapper/hợp đồng.
- Các trạng thái DTO gồm `WAITING`, `OFFERED`, `FULFILLED`, `CANCELLED`, `EXPIRED`. Bộ đếm trên thiết bị giúp UX, thời điểm backend quyết định offer còn hiệu lực là mốc nghiệp vụ.
- Các chính sách `FCFS`, `NEED`, `ROUND_ROBIN`, `HYBRID` thuộc backend. Báo cáo mobile có thể trình bày tính minh bạch của trạng thái/offer và giới hạn quan sát của client. So sánh công bằng của thuật toán cần dữ liệu thử nghiệm riêng.

Nguồn: [Hợp đồng API §5–7](../../office-hours/docs/capstone-api-endpoints.md) · [Schema booking và allocation](../../office-hours/docs/capstone-db-schema.md) · [Booking API mobile](../src/api/bookings.ts) · [Waitlist API mobile](../src/api/waitlist.ts)

### 6.4 Các thực thể dữ liệu chính

| Nhóm | Quan hệ và ý nghĩa thiết kế |
|---|---|
| Danh tính | `users` có role. `lecturer_profiles` bổ sung hồ sơ GV và liên quan `campus_rooms`. Token đặt lại và refresh có bảng riêng |
| Lịch | `semesters` gom rule, slot, lịch bận. `availability_rules` tạo mẫu, `availability_exceptions` điều chỉnh, `schedule_entries` cho biết thời gian đã bận |
| Import | `schedule_imports` ghi lịch sử lô, chế độ, nguồn và số lượng thay đổi. Các mục lịch mới đi vào `schedule_entries` |
| Booking | `slots` có thể có nhiều yêu cầu. `bookings` tham chiếu slot và người tham gia. Ràng buộc chống trùng nằm ở lớp lưu trữ |
| Lịch sử và kết quả | `booking_events` là nhật ký bổ sung theo thời gian. `meeting_records` lưu điểm danh/ghi chú. `chat_messages` thuộc booking |
| Danh sách chờ | `waitlist_entries` theo slot. `allocation_policies` và `allocation_events` phục vụ phân bổ và truy vết |
| Thông báo | `notifications` lưu thông báo theo người dùng, phục vụ danh sách, bộ lọc và đọc/chưa đọc |

```mermaid
erDiagram
    USERS ||--o| LECTURER_PROFILES : has
    CAMPUS_ROOMS o|--o{ LECTURER_PROFILES : office
    USERS ||--o{ SCHEDULE_ENTRIES : owns
    SEMESTERS ||--o{ SCHEDULE_ENTRIES : groups
    SEMESTERS ||--o{ AVAILABILITY_RULES : scopes
    USERS ||--o{ AVAILABILITY_RULES : publishes
    USERS ||--o{ AVAILABILITY_EXCEPTIONS : adjusts
    SEMESTERS ||--o{ SLOTS : groups
    USERS ||--o{ SLOTS : offers
    SLOTS ||--o{ BOOKINGS : receives
    USERS ||--o{ BOOKINGS : requests
    BOOKINGS ||--o{ BOOKING_EVENTS : tracks
    BOOKINGS ||--o| MEETING_RECORDS : records
    BOOKINGS ||--o{ CHAT_MESSAGES : contains
    SLOTS ||--o{ WAITLIST_ENTRIES : queues
    USERS ||--o{ WAITLIST_ENTRIES : joins
    USERS ||--o{ NOTIFICATIONS : receives
```

Sơ đồ là lát cắt nghiệp vụ để trình bày trong báo cáo. Khóa, cột, nullable, index và đối tượng mở rộng cần trích trực tiếp từ schema. [Schema PostgreSQL](../../office-hours/docs/capstone-db-schema.md)

## 7. Realtime qua STOMP và thiết kế Firebase

### 7.1 Chat theo lịch hẹn

- Kết nối native WebSocket vào `/api/v1/ws`, dùng `ws` hoặc `wss` theo URL môi trường. JWT nằm trong frame `CONNECT`. Backend xác thực `SUBSCRIBE`/`SEND` theo vai trò và thành viên booking. Admin có quyền đọc lịch sử qua REST theo hợp đồng, còn subscribe phòng chat chỉ dành cho hai người tham gia.
- App gửi `{ clientMessageId, body }` vào `/app/bookings/{id}/messages`. Subscribe `/topic/bookings/{id}/messages` để nhận `MESSAGE`, `READ`, `ROOM_CLOSED`, `/topic/bookings/{id}/typing` nhận typing, `/user/queue/chat-errors` nhận lỗi riêng của người gửi.
- UI có trạng thái `pending`, `sent`, `failed`. Tin tạm được hòa giải với phản hồi server bằng `clientMessageId` và ID server. Backend dùng `clientMessageId` để retry cùng nội dung không nhân bản dòng. Client có timeout gửi 10 giây và cho gửi lại. Theo hợp đồng, `Idempotency-Key` của POST nghiệp vụ thông thường còn deferred, khác với cơ chế idempotency chat.
- Lịch sử đầu tải 50 tin. Cuộn lên dùng `before=<id cũ nhất>`. Reconnect dùng `after=<id mới nhất>` theo thứ tự tăng dần để lấy phần thiếu, giới hạn số trang bù trong client. Merge nhiều nguồn tin theo ID giúp tránh trùng giữa response REST và broadcast.
- Typing là dữ liệu tạm thời. Client giới hạn tần suất phát và tự ẩn indicator khi hết TTL. Đã xem gửi `POST /bookings/{id}/messages/read` với `upToId` và cập nhật theo sự kiện `READ`.
- Quyền gửi gắn với `CONFIRMED`. Khi có `ROOM_CLOSED`, giao diện khóa nhập và giữ khả năng đọc lịch sử. Tin `SYSTEM` có key ổn định để dịch theo ngôn ngữ giao diện.
- Trình bày độ tin cậy bằng đặc tính quan sát được: mất kết nối, nối lại, tải bù, kiểm tra tin trùng và trường hợp bị từ chối quyền phát/subscribe. Các giới hạn gửi phía backend theo tài liệu là tối đa 2.000 code point/tin và giới hạn tần suất theo người gửi và booking.

```mermaid
sequenceDiagram
    participant A as App người gửi
    participant B as Backend STOMP và REST
    participant P as PostgreSQL
    participant C as App người nhận
    A->>B: SEND với clientMessageId
    B->>P: Kiểm quyền và lưu tin
    B-->>A: MESSAGE với ID server
    B-->>C: MESSAGE
    C->>B: POST messages/read với upToId
    B-->>A: READ
    Note over C,B: Sau gián đoạn, client subscribe lại
    C->>B: GET messages?after=lastId
    B-->>C: Tin bị lỡ để hòa vào lịch sử
```

Nguồn: [Chat hook](../src/features/chat/useChatRoom.ts) · [Ghép tin và typing](../src/features/chat/logic.ts) · [STOMP manager](../src/realtime/stomp/StompManager.ts) · [Hợp đồng STOMP](../../office-hours/docs/capstone-api-endpoints.md#5-slots--conflict-aware-booking-fr-6-fr-7-uc1-uc2-workflow-91)

### 7.2 Tại sao dùng kiến trúc hybrid

PostgreSQL xử lý giao dịch, điều kiện tranh chấp và ràng buộc dữ liệu. Redis tăng tốc một số lượt đọc slot và hỗ trợ giới hạn tần suất theo backend. Firestore phù hợp với việc phát tín hiệu cập nhật đến client qua listener. RTDB giữ vị trí có vòng đời ngắn. FCM gửi thông báo khi người dùng đang ở ngoài màn hình, tùy tích hợp. Các kênh này có yêu cầu độ bền và vòng đời khác nhau.

| Lớp dữ liệu | Ví dụ | Quyền ghi hoặc cơ chế |
|---|---|---|
| PostgreSQL | User, lịch, slot, booking, chat, biên bản, thông báo, allocation | Backend ghi qua transaction |
| Redis | Cache slot, giới hạn tần suất | Backend quản lý |
| Firestore | `users/{uid}/bookings/{bookingId}`, `users/{uid}/notifications/{id}`, `users/{uid}/waitlist/{entryId}`, `lecturerSlots/{lecturerId}` | Backend projection sau commit. Client được cấp quyền đọc theo đường |
| RTDB | `/activeBookings/{bookingId}` | Metadata hai người và khung giờ do backend ghi |
| RTDB | `/bookingLive/{bookingId}/{uid}` | Client có quyền chỉ ghi node của chính mình trong phòng hợp lệ, mobile đã dùng SDK RTDB, ca hai máy còn chờ nghiệm thu |
| RTDB | `/presence/{uid}` | Theo rules hiện tại, giảng viên chỉ ghi node của mình. Mobile có UI trạng thái cục bộ |
| FCM | Topic `user-<uuid>` theo kiến trúc backend | Android đã xử lý nhận và điều hướng. Push riêng tư còn cần backend quản lý token thiết bị |

Backend thiết kế projection chạy sau commit để dữ liệu gốc vẫn nhất quán khi Firebase tạm lỗi. Sự khác biệt giữa thời điểm commit và thời điểm bản sao xuất hiện là eventual consistency. Client dùng trạng thái REST cho quyết định nghiệp vụ và có thể tải lại khi nhận tín hiệu. Không đưa nội dung nhạy cảm vào dữ liệu hiển thị trên màn hình khóa khi kiểm thử push. Camera, GPS và danh sách lớp nên dùng dữ liệu demo đã được phép.

### 7.3 Xác thực và rules RTDB

Luồng Android là đăng nhập REST → `POST /realtime/firebase-token` với access token → nhận `{ firebaseToken }` → `signInWithCustomToken`. UID Firebase trùng UUID của user, còn ID token có claim `role`. `SessionProvider` thực hiện lại luồng này khi khôi phục phiên và dọn phiên Firebase khi đăng xuất hoặc hết phiên REST. Khi backend trả `503 REALTIME_DISABLED`, app vẫn sử dụng REST. Push đích danh thiết bị còn cần nghiệm thu.

| Đường | Quy tắc và lý do |
|---|---|
| `/activeBookings/{id}` | Chỉ hai người đọc từng booking của mình. Client bị chặn ghi và liệt kê toàn bộ |
| `/bookingLive/{id}` | Hai người tham gia đọc được dữ liệu phòng. Quyền truy cập dựa vào metadata do backend tạo |
| `/bookingLive/{id}/{uid}` | UID đang đăng nhập phải trùng UID path và là người tham gia. Ghi vị trí từ `startAtMs` tới `endAtMs + 900000` khi metadata tồn tại. Có thể xóa node của mình ngoài khung giờ khi metadata còn |
| Payload vị trí | `building` 1–16 ký tự, `x/z` ±1.000 m, `acc` 0–200, `updatedAt` lệch `now` tối đa 60 giây. `floor` số nguyên −2..20 và `floorSource` thuộc `baro`, `manual`, `room` khi có. Field ngoài schema bị chặn |
| `/presence/{uid}` | Người đã xác thực đọc theo rules. Chỉ giảng viên được ghi/xóa node của chính mình. Giá trị `IN_ROOM`, `ON_CAMPUS`, `AWAY` theo proposal trong tài liệu |
| Đường khác | Mặc định chặn đọc/ghi |

Transport RTDB đăng ký onDisconnect().remove() trước khi ghi. Nếu backend đã xóa `/activeBookings/{id}`, điều kiện truy cập phòng thay đổi ngay cả khi chưa hết 15 phút gia hạn. Việc tắt chia sẻ khi app background, theo dõi trạng thái mất tín hiệu và dọn node cần được xác minh riêng trên hai Android trong giờ hẹn. Các bài test emulator kiểm chứng chính sách dữ liệu độc lập với native app.

Nguồn: [Firebase và danh sách màn hình](../SCREENS-FIREBASE.md) · [Hướng dẫn Firebase backend](BACKEND-FIREBASE-SETUP.md) · [RTDB rules](../database.rules.json) · [Mô tả rules và emulator](../firebase/README.md) · [Transport hiện tại](../src/realtime/location/transport.ts)

## 8. GPS, bản đồ khuôn viên và ước lượng tầng

Bản đồ mới có campus, cutaway theo tầng và sơ đồ 2D. Block 11 tầng 2 dùng bố cục chép từ SO DO PHONG B11-T2.pdf ngày 18.02.2025 với hai dãy phòng, lõi thang bộ và thang máy. Các tầng còn lại và B8–B10 dùng sơ đồ khái quát. Mã phòng và tỷ lệ cục bộ của bản vẽ được giữ riêng với tọa độ GPS. Dữ liệu hiện dùng tầng 1 là trệt, 2xx là tầng 2 theo nhãn bản vẽ. Quy ước khác trong phác thảo người dùng cần đối chiếu ngoài thực địa trước khi đổi dữ liệu.


### 8.1 Dữ liệu và bản đồ

- Seed khuôn viên chứa gốc tọa độ, ranh giới, polygon block và đường. Dữ liệu phòng bổ sung mã tòa, tầng và tọa độ đích nếu có. Một số block trong tài liệu nghiên cứu là ước tính, đặc biệt Block 8–11. Độ chính xác thực địa còn cần đo.
- Trong campus, mô hình Three.js/R3F dùng đa giác footprint và khối đơn giản, chạm chọn block, điều khiển pan/pinch/rotate và nút zoom. Giao diện có vị trí, vòng sai số và thông tin phòng/tầng khi có dữ liệu phù hợp.
- Ngoài campus có bản đồ đường phố raster OpenStreetMap dùng Web Mercator, mức zoom 13–18 và cache ảnh tile trên đĩa qua `expo-image`. Có thể mở liên kết dẫn đường bên ngoài và fallback `geo:` theo nền tảng. A* cho mạng lối đi nội bộ nằm ở kế hoạch.
- Vị trí phòng làm việc là dữ liệu hồ sơ, GPS là số đo vị trí thiết bị. Một số nhãn hiện tại suy luận “tại phòng” khi cùng block và tầng với phòng đích. Khi báo cáo độ chính xác, ghi đây là suy luận giao diện, cần đo hoặc xác minh độc lập nếu muốn chứng minh đến đúng phòng.
- Dữ liệu OpenStreetMap cần gắn attribution `© OpenStreetMap contributors`. Với sơ đồ trường và dữ liệu phòng, ghi nguồn và quyền sử dụng trước khi đưa ảnh vào báo cáo công khai. File tham chiếu riêng của trường được giữ cục bộ theo quy ước dự án.

### 8.2 Chuỗi xử lý GPS

1. App kiểm tra consent và quyền vị trí foreground. Hook chỉ watch khi được bật và app active, với khoảng yêu cầu khoảng 2 giây. Đây là tham số yêu cầu, tần suất thực phụ thuộc hệ điều hành và cảm biến.
2. Loại fix có `accuracy` trên 25 m, giá trị âm hoặc không hợp lệ. Fix nhảy với vận tốc suy ra trên 15 m/s bị loại trong bộ lọc hiện tại.
3. Đổi vĩ/kinh độ sang mét quanh gốc campus. Với `lat0` tính bằng độ, công thức dùng `cos(lat0 × π / 180)`:

   ```text
   x = (lng - lng0) × 111320 × cos(lat0 × π / 180)
   z = (lat - lat0) × 110540
   ```

4. Làm mượt theo EMA, với `p_mới = α × p_thô + (1 − α) × p_trước`. Hệ số cơ sở `α = 0,35` được điều chỉnh theo độ chính xác. Làm mượt giảm rung, đổi lại marker có thể trễ khi người dùng rẽ hoặc đi nhanh.
5. Kiểm tra điểm trong đa giác block, xét khoảng cách tới cạnh nếu trong vùng đệm mặc định 3 m. Cần hai lần đọc liên tiếp cùng kết quả ứng viên để đổi block đã xác nhận. Cơ chế này giảm nhảy trạng thái cạnh ranh giới.
6. Publisher gửi fix đầu tiên, rồi gửi lại khi cách lần ghi trước ít nhất 5 giây, vị trí dịch ít nhất 5 m hoặc đổi block. Khoảng 5 giây là ngưỡng theo thời gian, vẫn có lần ghi sớm hơn khi di chuyển đủ xa hoặc đổi block. Với chuỗi đứng yên có fix đều và chưa tính mạng, nhánh thời gian cho khoảng tối đa 12 lượt/phút về mặt lý thuyết. Hãy đo thực tế nếu dùng số liệu này trong phần đánh giá.
7. Overlay hiển thị marker và độ mới. Dữ liệu peer quá 30 giây được gắn “mất tín hiệu”. Luồng time gate của vị trí bắt đầu khi giờ hẹn tới, trong khi một số CTA có thể xuất hiện trước giờ hẹn 15 phút để người dùng chuẩn bị.

### 8.3 Tầng gần đúng bằng áp suất

- Barometer đo áp suất tương đối, với mốc `p0` tại lúc vào block được xem là tầng 1. Áp suất tính theo hPa. `h ≈ (p0 − p) × 8,3 m`, rồi `floor = 1 + round(h / floorHeight)` và giới hạn trong số tầng tòa.
- Logic hiện dùng chiều cao tầng mặc định 3,6 m trong bộ ước lượng được hook gọi. Chỉ chuyển tầng khi độ lệch vượt 60% chiều cao tầng và ứng viên ổn định ít nhất 3 giây. Lựa chọn tay được ưu tiên tới khi rời block, máy thiếu barometer dùng hành vi dự phòng và có thể chọn tầng tay ở màn phù hợp.
- Ví dụ minh họa công thức: giảm 0,45 hPa tương đương khoảng 3,74 m, gần một tầng mặc định. Đây là phép tính minh họa. Chênh áp do thời tiết, điều hòa, sai số thiết bị và việc lấy mốc ở tầng khác có thể làm dự đoán lệch.
- `baro`, `manual`, `room` ghi nguồn trên UI/payload khi phù hợp. Các nguồn này cho biết cách có nhãn, hữu ích khi giải thích dữ liệu trong demo.

### 8.4 Quyền riêng tư và giới hạn

Consent của app và quyền hệ điều hành giải quyết hai việc khác nhau. Hệ điều hành cho quyền truy cập GPS, còn consent và công tắc phiên thể hiện lựa chọn chia sẻ. Tọa độ chia sẻ trong thiết kế dùng hệ mét cục bộ, giới hạn vòng đời theo booking, và vẫn là dữ liệu vị trí cần quản lý quyền. PostgreSQL giữ kết quả nghiệp vụ như đã gặp/vắng mặt. Hướng kiểm thử quan trọng gồm từ chối quyền, tắt công tắc, chuyển background, rời màn hình, hết giờ và mất kết nối. Ở bản hiện có, có thể trình diễn vị trí cục bộ và logic peer qua test hoặc stub. Demo liên thiết bị phụ thuộc Firebase transport thật và dữ liệu permission từ backend.

Nguồn: [Dữ liệu campus](campus/) · [Kế hoạch nghiên cứu campus](../MOBILE-PLAN.md#3-kết-quả-tìm-hiểu-campus-eiu) · [Hình học GPS và tầng](../src/campus/geo.ts) · [Theo dõi vị trí](../src/campus/location/useCampusLocation.ts) · [Bộ ước lượng tầng](../src/campus/location/useFloorEstimate.ts) · [Map 3D](../src/campus/map/CampusMapView.tsx) · [Bản đồ 2D](../src/campus/map/StreetMapView.tsx) · [Giới hạn phiên chia sẻ](../src/realtime/location/gating.ts)

## 9. Nhập thời khóa biểu PDF và trạng thái AI

### 9.1 Vì sao dùng PDF AAO

PDF AAO có lớp text giúp đọc ký tự và tọa độ trực tiếp, tránh lỗi nhận dạng ảnh do góc chụp, ánh sáng và ảnh mờ. Màn `ScheduleScan` giữ tên route từ kế hoạch cũ. Phần triển khai Android hiện là trích xuất tài liệu theo quy tắc, sau đó có bước kiểm duyệt của người dùng. Tự động hóa ở đây đến từ cấu trúc mẫu PDF, tính toán theo tọa độ và kiểm tra dữ liệu.

### 9.2 Pipeline xử lý

1. `expo-document-picker` cho chọn nhiều PDF trên Android. Reader nhận URI cục bộ, kiểm tra kiểu file, gom danh sách tên nguồn và giới hạn tối đa 20 file nguồn cho payload.
2. Expo module Kotlin `PdfText` gọi PDFBox Android. Kết quả trả từng trang với chiều rộng, chiều cao và các run `{ text, x, y }` trong hệ tọa độ PDF. Module xử lý URI `file://`/`content://`. Việc đọc file diễn ra trên thiết bị.
3. Parser chuẩn hóa text, đọc thông tin tiêu đề, tìm cột ngày từ Thứ Hai đến Chủ Nhật, gán text vào cột gần nhất theo `x`, bỏ vùng thước giờ và dùng chuỗi “Phòng:” làm điểm neo gom các text gần nhau trên trục `y`.
4. Trích trường bằng các quy tắc cho khung giờ, mã và tên học phần, nhóm, phòng, giảng viên. Chuẩn hóa thứ và sắp dòng theo ngày/giờ. Mẫu lạ hoặc trang ảnh thường không đủ text/neo để dựng dòng.
5. Màn rà soát cho sửa hoặc bỏ dòng, kiểm tra khung giờ, tiêu đề và trường cần thiết trước khi gửi. App ánh xạ `rowIndex` trong lỗi `422` về đúng dòng của lô đã gửi.
6. `POST /users/me/schedule-entries/batch` gửi `{ semesterId, mode, sourceFiles, rows }` gồm dữ liệu có cấu trúc và tên file. Giới hạn hợp đồng là tối đa 2.000 dòng và 1 MiB cho request. Kết quả có `importId`, `addedCount`, `skippedCount`, `replacedCount` để hiển thị và theo dõi lịch sử.
7. `REPLACE` thay các dòng đã import của người dùng trong học kỳ, vẫn giữ dòng thủ công. `MERGE` bổ sung và bỏ qua bản trùng theo khóa. Backend kiểm tra cả batch trước khi thay đổi dữ liệu, nên một dòng sai có thể làm cả batch bị từ chối.

```mermaid
flowchart LR
    A[Chọn PDF AAO] --> B[PDFBox đọc text và tọa độ]
    B --> C[Parser gán cột ngày và nhóm text]
    C --> D[Người dùng soát lại]
    D --> E[REST batch]
    E --> F[Lịch bận và lịch sử import]
    E -->|422 và rowIndex| D
    F --> G[Kiểm tra trùng lịch khi đặt]
```

### 9.3 Trình bày kết quả nhập PDF

- Phân biệt PDF có text, PDF ảnh, file hỏng, PDF khác mẫu và PDF nhiều trang. Bố cục AAO thay đổi là rủi ro với parser theo tọa độ, nên cố định một bộ fixture đã biết và thêm bộ tài liệu kiểm thử độc lập khi đánh giá độ đúng.
- Cần ground truth đánh dấu tay theo file và mẫu. Báo cáo số dòng trích đúng, dòng thiếu, dòng thừa và tỷ lệ sai theo trường giờ, thứ, mã môn, phòng. Nếu chỉnh sửa sau import, ghi tỷ lệ dòng người dùng phải sửa dưới dạng chỉ số riêng.
- Đường đọc PDF dùng native module Android. Phép thử parser chạy Jest chứng minh xử lý text đã trích, còn build và test với URI thật trên Android kiểm chứng đoạn native.
- File gốc xử lý cục bộ, song tên nguồn và lịch đã chuẩn hóa đi vào backend. Khi quay/chụp demo, có thể dùng file đã ẩn tên, mã sinh viên hoặc dữ liệu tổng hợp.

Nguồn: [Màn nhập PDF](../src/features/schedule/screens/ScheduleScanScreen.tsx) · [PDF reader](../src/features/schedule/pdf/readTimetablePdfs.ts) · [Parser](../src/features/schedule/pdf/parseTimetablePdf.ts) · [Native module](../modules/pdf-text/android/src/main/java/expo/modules/pdftext/PdfTextModule.kt) · [Kiểm thử PDF](../__tests__/timetable-pdf.test.ts) · [Hợp đồng batch](../../office-hours/docs/capstone-api-endpoints.md#4-schedule-import--conflict-source-fr-5-fr-5a-uc10)

### 9.4 Hai luồng Gemini đã nghiệm thu

Gemini AI Logic dùng model gemini-3.5-flash-lite và App Check. Debug token của RMX3563 đã được đăng ký sau khi nhận lỗi 401. Biên bản giữ nguyên ghi chú khi bản nháp xuất hiện, cho sửa và áp dụng trước khi lưu. Ca mất mạng giữ được đầu vào. Sau thao tác Đã gặp, PATCH biên bản trả 200 và PostgreSQL có nội dung đã sửa. Mở Biên bản ở booking còn CONFIRMED cho phép nhập nhưng lưu trả 409.

OCR ảnh trích được một dòng CSW 309, ngày 25/11, 07:30–11:30 và phòng LAB403.B08 từ ảnh trang 1 PDF AAO. Kết quả chọn sai thứ, người dùng sửa Thứ 5 thành Thứ 4 và nhập ngày đầy đủ trước khi MERGE. Batch trả 201, thêm 1, bỏ qua 0, thay 0. Ảnh mờ và ảnh không có lịch báo chưa đọc được dòng nào.

PDF text trực tiếp đọc ra bốn dòng nhưng thiếu cả giờ bắt đầu và kết thúc. Màn lịch đang lọc theo thứ nên dòng ngày 25/11 xuất hiện ở Thứ 4 của tuần 7–13/12. Đây là các ca lỗi còn mở.

[Ảnh và kết quả AI](CSW434-COMPLETION-CHECKLIST.md#5-nhật-ký-nghiệm-thu-android-debug-ngày-07122026)

## 10. Bảo mật, quyền riêng tư và độ tin cậy

| Rủi ro hoặc tình huống | Cơ chế trong dự án | Cách trình bày và kiểm chứng |
|---|---|---|
| Truy cập tài nguyên của người khác | JWT, role, kiểm tra ownership trên backend và rules Firebase theo UID | Test REST bằng hai tài khoản và một người ngoài booking. Test Firebase độc lập với RTDB emulator |
| Token hết hạn khi có nhiều request | SecureStore, refresh single-flight, chỉ retry request đủ điều kiện, xóa cache lúc kết thúc phiên | Mô phỏng hai request `401`, kiểm tra một lần refresh và token mới được dùng |
| Hai người tranh cùng slot | Kiểm tra service, transaction, ràng buộc GiST cho `CONFIRMED`, phản hồi xung đột | Tạo hai yêu cầu `PENDING` cùng slot, xác nhận và kiểm tra timeline, response và kết quả lưu |
| Cập nhật từ Firebase tới muộn | Projection sau commit, REST giữ trạng thái nghiệp vụ, app invalidate cache theo listener Firestore | So timestamp backend và listener khi tích hợp. Ghi trường hợp Firebase lỗi nhưng REST vẫn trả kết quả |
| Chat chập chờn hoặc gửi lại | `clientMessageId`, merge theo server ID, REST `after`, trạng thái gửi lại | Ngắt mạng, gửi từ máy kia, nối lại và đếm đúng số tin mỗi ID |
| Lộ tọa độ thiết bị | Consent, quyền foreground, giới hạn booking/UID/thời gian, dọn node theo vòng đời thiết kế | Phân biệt GPS cục bộ và chia sẻ. Test bên thứ ba, bật/tắt và hết giờ trên hai thiết bị khi đã tích hợp |
| Tệp nhập sai hoặc lỗi từng dòng | Native reader + parser, màn soát lại, validate toàn batch, hiển thị `rowIndex` | Thử PDF ảnh/hỏng, dòng giờ sai hoặc trùng và kiểm lịch trước/sau khi batch thất bại |
| Dữ liệu thật xuất hiện trong báo cáo | Dùng tài khoản và PDF thử, ẩn ID/token/tên thật, giữ service account ngoài git | Soát ảnh chụp, video, log và phụ lục trước khi gửi |
| Xuất hiện nội dung sai trong tóm tắt AI | Kiến trúc đề xuất đặt giảng viên ở bước xác nhận bản nháp, cấu hình App Check cho app | Sau tích hợp, dùng ghi chú tổng hợp và so từng mệnh đề với nội dung gốc. App Check xác thực nguồn app, quyền nghiệp vụ vẫn do auth và backend quản lý |

## 11. Môi trường chạy và kiểm thử

### 11.1 Chạy môi trường phát triển Android

1. Dùng Node.js từ `22.11.0`, JDK 21 và Android SDK theo repo. Gradle hiện khai báo `minSdkVersion 24`, `targetSdkVersion 36`. Trên Windows, giữ đường dẫn dự án gọn, không dấu, và đối chiếu lưu ý CMake/đường dẫn dài trong quy ước mobile nếu build native gặp lỗi.
2. Cài dependency theo lockfile bằng `npm ci` trong repo mobile. Chạy Spring Boot từ `office-hours-backend/OfficeHours` trên nhánh `feature/realtime-hybrid` với môi trường được cấp, database và dữ liệu thử phù hợp.
3. API mặc định `http://localhost:8080/api/v1`. Với thiết bị Android có ADB, `adb reverse tcp:8080 tcp:8080` trỏ localhost của thiết bị về máy chạy backend. Cấu hình khác có thể dùng `10.0.2.2` cho emulator hoặc IP LAN cho điện thoại, theo `src/api/config.ts`. Bản triển khai cần URL HTTPS/WSS phù hợp.
4. Khi build cây hiện tại có Google Services, dùng file cấu hình Android của Firebase đặt đúng package `vn.edu.eiu.officehours` tại `android/app/google-services.json`. File service account chỉ dùng phía server và giữ ở ngoài git. Cấu hình AI/App Check theo tài liệu nếu kiểm thử phần AI.
5. Chạy Metro và dựng app từ hai terminal. Luồng PDF, GPS, barometer và App Check cần build native. Thiết lập hai tài khoản test và hai thiết bị cho các kịch bản đồng bộ.

```powershell
npm ci
adb devices
adb reverse tcp:8080 tcp:8080
npm start
```

```powershell
npm run android
```

Nguồn: [Quy ước mobile](../CONVENTIONS.md) · [API base URL](../src/api/config.ts) · [Gradle Android](../android/build.gradle) · [Cấu hình Firebase](../SCREENS-FIREBASE.md#2-cài-firebase)

### 11.2 Kết quả đã chạy khi soạn tài liệu

Môi trường kiểm thử là Windows, Node `v24.19.0`, npm `12.0.2`, Java `21.0.8`, dependency của checkout nêu đầu tài liệu.

| Lệnh | Kết quả | Phạm vi chứng minh |
|---|---|---|
| `npm test -- --runInBand` | 48 suites, 536 test đạt | Tích hợp phiên Firebase với mock, logic nghiệp vụ, component, HTTP/STOMP và parser PDF với fixture |
| `npm run lint` | Mã thoát 0 | ESLint trên repo |
| `npm run test:rules` | 1 suite, 34 test đạt | Quyền đọc/ghi, UID, khung giờ, ràng buộc payload, presence trên RTDB emulator `demo-officehours` |
| `npx tsc --noEmit` | Mã thoát 0 | Kiểm tra kiểu TypeScript |
| Build và cài APK debug | Thành công trên Android RMX3563 qua USB | Kiểm tra khởi động app, Firebase Auth, khôi phục phiên và đăng xuất |

Jest có cảnh báo `act(...)` quanh việc nạp font trong test App và cảnh báo Three.js CommonJS. Các lệnh npm có cảnh báo cấu hình `allow-git` của máy. Test rules dùng dữ liệu và danh tính giả lập trên emulator.

| Kiểm tra trên môi trường dev | Kết quả |
|---|---|
| Android và REST | Đăng nhập bốn tài khoản demo để chụp 24 ảnh. Sinh viên đặt lịch, giảng viên duyệt, timeline hiển thị trạng thái và phòng chat mở theo lịch đã xác nhận. |
| Firebase Auth | Ba tài khoản demo đổi custom token thành ID token với UID và role đúng. Trên Android, thử đăng nhập, mở lại app để khôi phục phiên và đăng xuất. |
| Firestore và RTDB cloud | Booking demo khớp PostgreSQL. Firestore có bản sao booking, thông báo xác nhận và dữ liệu slot. RTDB có metadata đúng UID và khung giờ. Hai người tham gia đọc được dữ liệu được cấp quyền, tài khoản ngoài booking và truy cập ẩn danh bị chặn. |
| FCM | API v1 trả `200` với `validate_only`. Nghiệm thu push đích danh thiết bị còn chờ. |

Firestore booking và hai luồng Gemini đã được xác minh trên Android debug. GPS qua RTDB giữa hai máy, push đích danh, index thông báo, Performance Console và số liệu release còn chờ. [Ảnh minh chứng Android](../report-screenshots/README.md) · [Ghi chú kiểm tra Firebase](BACKEND-FIREBASE-SETUP.md)

### 11.3 Ma trận kiểm thử cho báo cáo

Số liệu từ log SDK debug ARM64 trên RMX3563, Wi-Fi cho Firebase và USB reverse cho REST/Metro ngày 07/12/2026.

| Trace | Số mẫu | Trung vị | Khoảng |
|---|---:|---:|---:|
| booking_list_fetch | 29 | 64,200 ms | 28,192–437,149 ms |
| booking_projection_refresh | 6 | 73,433 ms | 65,869–102,353 ms |
| location_to_render | 3 | 0,961 ms | 0,801–4,201 ms |

Đây là thời lượng trace SDK. Counter capture_to_frame_ms, tổng hợp Firebase Console và presence_publish chưa có kết quả nghiệm thu. [Log gốc](../report-screenshots/60-qa-perf-native-log.txt)


| Mã | Tình huống | Kết quả mong đợi | Bằng chứng cần ghi |
|---|---|---|---|
| TC01 | Đăng nhập SV/GV/AD và mở lại app | Vào đúng tab, khôi phục hồ sơ từ phiên hợp lệ | Ảnh/tab theo role, log đã che token |
| TC02 | Access token hết hạn khi có hai request | Refresh một lần, hai request tiếp tục nếu refresh hợp lệ | Số lần gọi refresh và mã HTTP |
| TC03 | SV có lịch học trùng slot | Slot bị lọc hoặc yêu cầu bị backend từ chối theo tình huống | Fixture lịch, khoảng thời gian, response |
| TC04 | Hai SV gửi cùng một slot, GV xác nhận | Một lịch xác nhận, yêu cầu cạnh tranh được xử lý, timeline khớp | Hai booking ID giả lập, trạng thái và sự kiện |
| TC05 | Đổi/hủy trước và sau ngưỡng báo trước | Sửa trạng thái theo quy tắc. Đổi tạo yêu cầu `PENDING` mới | Ảnh, mã lỗi, trạng thái cũ/mới |
| TC06 | Vào waitlist, offer hợp lệ hoặc hết hạn | Giao diện đếm và backend quyết định đúng khi accept | Thời điểm, trạng thái, booking tạo ra nếu có |
| TC07 | Chat hai bên, đang gõ, đã đọc | Tin hiển thị một lần ở mỗi bên, typing/read cập nhật | Video hai máy, ID tin nhắn |
| TC08 | Mất mạng trong lúc chat và kết nối lại | Rà lịch sử bằng `after`, khử trùng, trạng thái gửi lại đúng | Mốc ngắt/nối mạng, số ID nhận được |
| TC09 | Người ngoài booking truy cập chat hoặc RTDB | Server/rules chặn theo hợp đồng | Kết quả REST/STOMP và test emulator, phân biệt hai tầng |
| TC10 | Import PDF AAO nhiều file rồi chỉnh/sửa dòng | Hiện preview, mode đúng, lịch sử và số lượng khớp | File thử, số dòng, `importId`, ảnh preview |
| TC11 | PDF khác mẫu/hỏng và batch có dòng không hợp lệ | Thông báo theo trường hợp, batch lỗi giữ nguyên lịch | Ảnh lỗi, lịch trước/sau, `rowIndex` |
| TC12 | GPS bị từ chối, tắt quyền, vào/ra block | UI phản hồi phù hợp, marker và trạng thái thay đổi theo logic | Thiết bị, điều kiện, video, dữ liệu đã ẩn |
| TC13 | Đi qua ranh giới block và đổi tầng | Tỷ lệ nhận diện và độ trễ chuyển trạng thái đo được | Điểm mốc thực địa, tầng xác nhận, độ chính xác GPS |
| TC14 | Hai người chia sẻ khi đến giờ và một người background | Sau khi nối RTDB, xác minh update, mất tín hiệu và dọn node | Hai thiết bị, log test đã ẩn tọa độ/UID, rule version |
| TC15 | Đã gặp/vắng mặt và lưu biên bản | Đúng vai trò, đúng ngưỡng thời gian, timeline phù hợp | Trạng thái và ảnh biên bản |
| TC16 | Tích hợp Firebase AI và dùng bản nháp | Chạy trên Android, người dùng sửa/duyệt trước khi lưu | Input tổng hợp, kết quả, thời gian và các loại lỗi |

### 11.4 Đề cương đo hiệu năng

Ghi thiết bị, Android, loại build, backend commit, kết nối mạng, cỡ dữ liệu, thời điểm, cách lấy mẫu và số lượt `n`. Với thao tác tương tác, có thể báo median và p95. Tách nhóm cold start và warm start, máy yếu và máy mạnh, Wi-Fi và mạng di động nếu đủ mẫu. Cột kết quả dùng dấu trống cho tới khi đo.

| Chỉ số | Điểm đầu → điểm cuối | Cách báo cáo |
|---|---|---|
| Khởi động app | Bấm mở → màn có thể tương tác | ms, cold/warm, điều kiện có hoặc không có phiên |
| Tải slot | Request → response và render | ms, kích thước response, số slot, cache hit/miss nếu quan sát được |
| Độ trễ chat | Bấm gửi → server xác nhận hoặc máy kia thấy tin | ms. Khi đo máy-máy cần đồng bộ clock hoặc dùng video cùng khung giờ |
| Khôi phục chat | WebSocket nối lại → nhận đủ tin thiếu | ms, số tin mất/trùng, số trang truy vấn |
| Render map | GPS callback hợp lệ → marker cập nhật | ms, mục tiêu trace `location_to_render` |
| Gửi vị trí | Publisher chọn gửi → ghi RTDB xác nhận | ms, lượt ghi/phút và byte/phút, sau tích hợp `presence_publish` hoặc trace riêng đúng với dữ liệu đo |
| Độ đúng block và tầng | Nhãn app đối chiếu vị trí/tầng xác nhận tại hiện trường | Số lần đúng/tổng, sai số mét, tỷ lệ fix bị lọc, độ trễ đổi block/tầng |
| PDF | Chọn/tải URI → preview và preview → lưu xong | ms theo file/trang/dòng, tỷ lệ trích đúng, lỗi theo trường và mẫu |
| Pin và render | Cùng kịch bản map/GPS trên thiết bị thật | Thời lượng thử, % pin hoặc năng lượng, FPS/khung hình trễ, cấu hình màn hình |
| LLM | Bấm tóm tắt → có bản nháp | ms, tỷ lệ lỗi, tiêu chí chất lượng và tỷ lệ sửa. Chỉ đo sau khi nối chức năng |

Mẫu câu ghi kết quả: “Trên [thiết bị] chạy [build], nhóm lặp [n] lần qua [mạng]. Median [x] ms, p95 [y] ms, với [cỡ dữ liệu]. [z] trường hợp gặp [lỗi].” Tránh dùng thời gian Jest làm số liệu hiệu năng sản phẩm.

## 12. Tình trạng bàn giao và những điểm cần bảo vệ

| Hạng mục | Hiện trạng có căn cứ | Phần mở cần ghi trong kết luận |
|---|---|---|
| UI theo vai trò và REST | Đã đăng nhập các vai trò sinh viên, giảng viên và quản trị viên trên Android và có bộ ảnh minh chứng | Kiểm tra thêm luồng lỗi, kết nối gián đoạn và các thiết bị mục tiêu |
| Booking, waitlist, lịch | Đã chạy luồng đặt và duyệt booking demo, có ảnh trước và sau xác nhận. Có UI và wrapper REST cho waitlist và lịch bận | Đo cạnh tranh slot, notice period và luồng offer của waitlist |
| Chat | Client STOMP, tải bù, retry, typing/read, đóng phòng | Chạy hai thiết bị, kiểm tra sau mất mạng và đo độ trễ |
| Campus map và GPS | Map 3D/2D, permission, thuật toán lọc/smoothing, ước lượng tầng | Đo thực địa Block 8–11, ước lượng indoor, đánh giá hiệu năng trên thiết bị mục tiêu |
| Chia sẻ vị trí | Android đã có phiên Firebase. Backend ghi được `/activeBookings`; rules RTDB đã thử trên cloud và emulator. Mobile dùng SDK RTDB và onDisconnect | Thử chia sẻ giữa hai máy trong khung giờ thật |
| Firebase projection/push | Firestore và RTDB đã nhận dữ liệu demo từ backend. FCM đạt kiểm tra `validate_only` | Listener booking đã nghiệm thu. Còn index thông báo, push thiết bị và Performance Console |
| Nhập thời khóa biểu | Đã thay kế hoạch camera/ML Kit bằng PDF text, có parser và kiểm thử | Test native với nhiều file dạng thực tế, ghi giới hạn bố cục và PDF ảnh |
| Hai tính năng AI | Hai luồng Gemini đã chạy, sửa và lưu bằng REST | Mở rộng tập đánh giá, sửa lỗi PDF thiếu giờ và lịch theo ngày |
| Admin Campus Activity | Route placeholder | Hoàn thiện thống kê tổng hợp nếu đưa vào phạm vi bàn giao |
| Cache offline và performance | Cache React Query trong bộ nhớ, FlashList, cache tile ảnh. Ba trace Firebase có log SDK Android | Chứng minh offline persistence riêng nếu làm, điền số liệu pin, trace, mạng và cỡ dữ liệu |

`MOBILE-PLAN.md` mô tả mục tiêu, `CHECKLIST.md` theo dõi task, còn `SCREENS-FIREBASE.md` ghi đặc tả màn hình và cách tích hợp. Khi có điểm lệch với mã, dùng mô tả có phiên bản và dẫn đường dẫn minh chứng. Ví dụ route `ScheduleScan` vẫn giữ tên cũ sau khi chuyển nguồn dữ liệu sang PDF trong commit `2e0b940`. [Kế hoạch mobile](../MOBILE-PLAN.md) · [Checklist mobile](../CHECKLIST.md) · [Danh mục màn hình và Firebase](../SCREENS-FIREBASE.md)

## 13. Dàn ý báo cáo, hình minh họa và thuyết trình

### 13.1 Dàn ý chương

| Chương | Nội dung | Tư liệu có thể đưa vào |
|---|---|---|
| 1. Giới thiệu | Bài toán, EIU, đối tượng và mục tiêu môn | Tóm tắt, vấn đề định tính, bảng đối chiếu yêu cầu |
| 2. Phân tích yêu cầu | Tác nhân, FR/NFR, quy tắc đặt lịch và quyền | Bảng vai trò, use case đặt/duyệt/chat/import, acceptance criteria |
| 3. Thiết kế | Kiến trúc ba repo, dữ liệu, REST, realtime, bảo mật | Sơ đồ kiến trúc, ERD rút gọn, state machine, sequence đăng nhập/chat |
| 4. Triển khai mobile | Điều hướng, giao diện, cache, booking, chat, map, PDF và AI | Bảng 28 route, sơ đồ GPS, luồng PDF, chú thích ảnh thật |
| 5. Kiểm thử và đánh giá | Unit/component/emulator, end-to-end, hiệu năng, rủi ro | Bảng test, thiết bị/môi trường, biểu đồ hoặc bảng số đo, phân tích lỗi |
| 6. Kết luận và hướng phát triển | Đóng góp, giới hạn, bước phát triển | Bảng hiện trạng, công việc còn lại và điều kiện xác nhận |
| Phụ lục | Lệnh chạy, hợp đồng API, từ điển, phân công có chứng cứ | Commit, PR, checklist, mẫu dữ liệu đã ẩn, bảng mapping ảnh |

### 13.2 Bộ hình minh chứng

Tất cả ảnh hiện có và chú thích chi tiết nằm trong [mục lục ảnh chụp Android](../report-screenshots/README.md).

| Hình | Ảnh có thể dùng | Điểm cần diễn giải |
|---|---|---|
| H1 | [Trang chủ sinh viên](../report-screenshots/04-sv-trang-chu.png), [trang chủ giảng viên](../report-screenshots/15-gv-trang-chu.png) | Điểm vào và chỉ số khác nhau theo vai trò |
| H2 | [Tìm giảng viên](../report-screenshots/05-sv-tim-giang-vien.png), [hồ sơ](../report-screenshots/06-sv-ho-so-giang-vien.png), [chọn slot](../report-screenshots/07-sv-khung-gio.png) | Sinh viên tìm đúng người và chọn khung giờ khả dụng |
| H3 | [Chờ duyệt](../report-screenshots/09-sv-lich-cho-duyet.png), [hàng chờ giảng viên](../report-screenshots/16-gv-hang-cho-duyet.png), [lịch và timeline](../report-screenshots/18-gv-chi-tiet-lich.png) | Cùng một booking chuyển từ `PENDING` sang `CONFIRMED` |
| H4 | [Chat theo lịch](../report-screenshots/19-gv-chat.png) | Tin nhắn demo trong đúng phòng chat của một lịch đã xác nhận |
| H5 | [Bản đồ 3D](../report-screenshots/10-ban-do-3d.png), [phòng theo tầng](../report-screenshots/11-so-do-tang.png) | Chọn Block 11 và xem phòng theo tầng |
| H6 | [Quản lý người dùng](../report-screenshots/22-ad-quan-ly-nguoi-dung.png), [phiếu chỉnh sửa](../report-screenshots/23-ad-chinh-sua-nguoi-dung.png) | Tìm tài khoản demo và mở màn hình chỉnh sửa vai trò hoặc khoa |
| H7 | [Lịch bận](../report-screenshots/13-sv-lich-ban.png), [màn chọn PDF](../report-screenshots/14-sv-nhap-pdf.png) | Lịch theo ngày và điểm vào import. Bộ ảnh dừng ở màn chọn tệp |

Chụp bổ sung màn rà soát PDF, biên bản, GPS hai máy và ảnh số liệu hiệu năng nếu các kịch bản đó được nghiệm thu trước buổi bảo vệ.

### 13.3 Kịch bản demo 5–7 phút

1. Giới thiệu bài toán và đăng nhập hai tài khoản thử, lần lượt hiển thị home sinh viên và hàng đợi giảng viên.
2. Chọn giảng viên, kiểm tra slot và gửi yêu cầu. Đổi thiết bị hoặc cửa sổ sang giảng viên để xác nhận.
3. Mở timeline, gửi tin nhắn và làm tín hiệu đã đọc. Nếu đã chạy thử phục hồi kết nối, dùng kịch bản ngắn để hiện tin bù.
4. Mở map, chọn block/phòng và giải thích khác biệt giữa phòng đích, vị trí GPS và ước lượng tầng. Trình bày consent và nguồn tầng. Mở cutaway, chọn tầng rồi đối chiếu phòng đích.
5. Chọn ảnh lịch AAO qua OCR Gemini, đối chiếu thứ và ngày, sửa một dòng rồi lưu bằng Gộp thêm. Mở lịch bận và cho thấy vì sao một khoảng giờ đã có lớp ảnh hưởng đặt lịch.
6. Mở biên bản và ghi kết quả buổi gặp khi dữ liệu demo thỏa điều kiện thời gian. Chốt bằng bảng kết quả kiểm thử, mục tiêu đo và phần Firebase/AI ở đúng trạng thái bàn giao.

### 13.4 Bộ thuyết trình 15 slide

Bộ HTML gồm giới thiệu, bài toán, tác nhân, kiến trúc, booking, chat, bản đồ, nhập lịch, Firebase, kiểm thử, AI, Performance, demo, kết luận và tài liệu tham khảo. Đối chiếu đủ tám nội dung của đề gồm giới thiệu, công nghệ, kiến trúc, tính năng, tối ưu hiệu năng, kết quả, hướng phát triển và tài liệu tham khảo.

### 13.5 Câu hỏi thường gặp khi bảo vệ

| Câu hỏi | Trọng tâm trả lời |
|---|---|
| Vì sao chọn hybrid? | PostgreSQL giữ invariant và transaction, Firebase dùng dữ liệu realtime phù hợp với vòng đời ngắn hoặc bản sao. Cần bằng chứng phù hợp đề cho cách dùng Firebase |
| Vì sao vẫn có trùng sau khi UI thấy slot rảnh? | Màn hình đọc ở một thời điểm. Các request từ máy khác có thể thay đổi slot trước thao tác ghi. Backend kiểm lại và DB bảo vệ trạng thái `CONFIRMED` |
| Vì sao dùng STOMP và REST cho chat? | STOMP chuyển sự kiện hai chiều, REST lấy lịch sử có cursor và bù mất kết nối. ID nghiệp vụ giúp ghép kết quả |
| Refresh token single-flight giải quyết gì? | Nhiều request cùng gặp access token hết hạn dùng chung một lần refresh. Điều này phù hợp backend có quay vòng refresh token |
| PDF import có phải AI? | Mã hiện tại đọc lớp text và gán trường theo mẫu. Pipeline có kiểm duyệt người dùng và test parser. Phần AI sinh nội dung là đề mục riêng |
| GPS cho biết người dùng đứng trong phòng nào? | GPS cung cấp vị trí ước lượng, tòa xác định theo polygon và tầng có thể dùng barometer. Phòng đích lấy từ dữ liệu hồ sơ và kết quả gặp do giảng viên ghi |
| Test rules có chứng minh hai máy thấy nhau? | Rules test chứng minh các trường hợp quyền và payload trong emulator. Luồng hai máy cần Auth, transport, backend node và ứng dụng thật |
| Vì sao test tự động đạt mà vẫn cần thử Android? | Jest có mock native, mạng và vị trí. Thiết bị thật kiểm bridge PDF, permission, GPS, cảm biến, GL và cấu hình Firebase |
| Đo app nhanh bằng cách nào? | Tách thời gian mạng, xử lý local và render. Cố định môi trường, thu nhiều mẫu, ghi p50/p95 và điều kiện cache |
| Gemini lưu nội dung như thế nào? | Thiết kế giữ bản tóm tắt ở dạng nháp cho giảng viên duyệt rồi mới gọi API biên bản. Đã xác minh bản nháp, thao tác áp dụng và lưu REST trên booking đã hoàn thành |

## 14. Nguồn nội bộ nên trích dẫn

| Nguồn | Dùng khi viết |
|---|---|
| [MOBILE-PLAN.md](../MOBILE-PLAN.md) | Mục tiêu CSW434, nghiên cứu campus, rủi ro và các phase |
| [CHECKLIST.md](../CHECKLIST.md), [SCREENS-FIREBASE.md](../SCREENS-FIREBASE.md), [CONVENTIONS.md](../CONVENTIONS.md) | Phạm vi, màn hình, Firebase và quy ước mobile |
| [STYLE-MOCHY.md §8](STYLE-MOCHY.md#8-quy-tắc-giao-diện-đã-chốt-12112026), [Mock UI](mockups-mochy/index.html) | Cơ sở quyết định UI và ảnh thiết kế ban đầu |
| [PROJECT-HUB.md](../../office-hours/docs/PROJECT-HUB.md), [Quy ước chung](../../office-hours/docs/CONVENTIONS.md) | Ranh giới ba repo, kiến trúc tổng quan, ID và các quy ước dữ liệu |
| [API endpoint specification](../../office-hours/docs/capstone-api-endpoints.md), [Database schema specification](../../office-hours/docs/capstone-db-schema.md) | Bảng hợp đồng, rule nghiệp vụ và ERD |
| [Backend architecture](../../office-hours-backend/OfficeHours/ARCHITECTURE.md) | Module Spring Boot, JWT, giao dịch và Firebase projection |
| [eiu-osm-seed.json](campus/eiu-osm-seed.json), [eiu-rooms.json](campus/eiu-rooms.json) | Dữ liệu map và phòng, đọc cùng phần giới hạn thực địa trong kế hoạch |
| [Jest ứng dụng](../__tests__/), [RTDB rules tests](../firebase/tests/database.rules.test.ts) | Dẫn chứng kiểm thử và phương pháp kiểm tra quyền |

Khi xuất báo cáo ra PDF hoặc gửi cho người không có bản clone, đổi đường dẫn repo tương đối thành permalink phù hợp hoặc trích tên file, repo và commit. Repo backend là riêng tư. Báo cáo có thể kèm sơ đồ tự vẽ, ảnh đã ẩn dữ liệu và trích yếu hợp đồng để người đọc vẫn hiểu được kiến trúc.
