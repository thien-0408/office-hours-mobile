# OfficeHours · Kiểm tra cấu hình backend và Firebase

Kiểm tra ngày 06/12/2026 trên backend local `feature/realtime-hybrid` tại `e07a53c`, app debug trên Android RMX3563 và Firebase project `officehours-a5acd`. Spring Boot chạy với PostgreSQL, Redis và Firebase Admin. Phạm vi dưới đây áp dụng cho môi trường dev. Trạng thái VM triển khai vẫn cần xác nhận.

## Kết quả nhanh

| Hạng mục | Đã xác nhận | Việc còn lại |
|---|---|---|
| Android · Firebase App | APK debug đã build với package `vn.edu.eiu.officehours`. Firebase Console và `android/app/google-services.json` cùng dùng project `officehours-a5acd`. | Đặt file `google-services.json` của project vào `android/app/` trên mỗi máy build. |
| Backend · Firebase Admin | Health trả `UP`, Redis trả `PONG`. REST login, hồ sơ, booking, timeline, thông báo và lịch sử chat đều trả `200` với dữ liệu demo. | Kiểm tra cấu hình riêng nếu triển khai VM. |
| Firebase Authentication | Ba tài khoản demo đổi custom token thành ID token với đúng UID, vai trò và project. Trên Android đã xác nhận đăng nhập, khôi phục phiên khi mở lại app và xóa phiên Firebase khi đăng xuất. | Dùng `firebaseUserId` đã xác thực để bắt đầu nghe Firestore và Realtime Database. |
| Realtime Database | Backend ghi `/activeBookings/{id}` khớp PostgreSQL, gồm hai UID và khung giờ. Rules cloud khớp repo. Người trong booking đọc được dữ liệu còn người ngoài và truy cập ẩn danh bị chặn. 34 test rules emulator đạt. | Thay transport giả trên app bằng SDK Database, rồi nghiệm thu chia sẻ GPS hai máy và dọn node khi ngắt kết nối. |
| Cloud Firestore | Rules database `(default)` khớp repo backend. Booking demo, thông báo và bản ghi slot đã có trên cloud. Tài khoản tham gia đọc được dữ liệu được cấp quyền. Client bị chặn ghi và tài khoản ngoài booking bị chặn đọc. | Nối listener trên mobile để cập nhật booking, thông báo, waitlist và các luồng slot. |
| Firebase Cloud Messaging | FCM v1 trả `200` ở chế độ `validate_only`, xác nhận quyền gửi và payload. | Tích hợp SDK Messaging trên Android, rồi kiểm tra thiết bị nhận push thật khi app ở nền và mở đúng màn hình khi chạm. |
| Firebase AI Logic | Android có SDK AI và App Check. `getGeminiModel()` dùng Gemini Developer API. | Xác nhận provider trên Console, đăng ký debug token và thử prompt từ Android. Nối nút tóm tắt biên bản (MO-28). |
| Firebase Performance Monitoring | MO-29 có trong kế hoạch. Android chưa có SDK/plugin Performance và chưa có các trace theo kế hoạch. | Thêm SDK/plugin khi làm MO-29, đo `location_to_render` và `presence_publish`, kiểm tra có dữ liệu trên Console. |

Đối chiếu với [MOBILE-PLAN.md §5–6](../MOBILE-PLAN.md#5-thư-viện), [SCREENS-FIREBASE.md §2](../SCREENS-FIREBASE.md), [CHECKLIST.md](../CHECKLIST.md) và [kiến trúc backend](https://github.com/chaunhattang/office-hours/blob/feature/realtime-hybrid/OfficeHours/ARCHITECTURE.md#hybrid-realtime-postgres--firebase). Backend BE-26 và BE-31 đã có mã. Việc bật cấu hình và xác nhận trên project thật vẫn cần thực hiện.

## 1. Firebase Console và rules

1. **Chốt project.** Mở [Firebase Console của `officehours-a5acd`](https://console.firebase.google.com/project/officehours-a5acd/overview) bằng tài khoản được cấp quyền. Kiểm tra app Android `vn.edu.eiu.officehours` trong Project settings. Nếu nhóm đã có project Firebase dùng chung khác, xác nhận project cần dùng trước khi sửa JSON Android hoặc cấu hình backend.
2. **Authentication.** Mở Authentication và hoàn tất bước **Get started** nếu màn hình còn hiện. Luồng của dự án dùng custom token do backend ký. Người dùng đăng nhập OfficeHours qua REST trước, sau đó phiên Firebase dùng cùng UUID và claim `role`. [Firebase custom tokens](https://firebase.google.com/docs/auth/admin/create-custom-tokens)
3. **Realtime Database.** Kiểm tra instance hiện có. Nếu chưa có, tạo ở **Singapore (`asia-southeast1`)**, chọn **Locked mode** theo kế hoạch. Sao chép URL thật của instance từ Console. Publish `database.rules.json` qua tab **Rules**, hoặc chạy lệnh dưới đây từ repo mobile sau khi đăng nhập CLI và xác nhận project đích. [Rules của repo](../database.rules.json) · [Tài liệu RTDB](https://firebase.google.com/docs/database/android/start)
4. **Cloud Firestore.** Kiểm tra database `(default)`. Nếu chưa có, tạo **Standard edition**, **Production mode** ở **Singapore (`asia-southeast1`)**, theo kế hoạch. Publish file `OfficeHours/firebase/firestore.rules` của backend qua tab **Rules**. Nếu dùng CLI, tạo cấu hình deploy trỏ tới rules đó trước. `firebase.json` hiện tại của mobile chỉ khai báo RTDB, còn nhánh backend chưa có `firebase.json` cho Firestore. Backend tự tạo tài liệu dưới `users/{uid}/bookings`, `notifications`, `waitlist` và `lecturerSlots` khi có dữ liệu được ghi từ REST. [Rules Firestore của backend](https://github.com/chaunhattang/office-hours/blob/feature/realtime-hybrid/OfficeHours/firebase/firestore.rules) · [Tài liệu Firestore](https://firebase.google.com/docs/firestore/quickstart)
5. **Cloud Messaging.** Xác nhận **Firebase Cloud Messaging API (V1)** đang bật cho project và service account có quyền gửi. Phần này cần cho push, còn dữ liệu booking và thông báo trên Firestore là các bản sao riêng do backend ghi. [Tài liệu FCM](https://firebase.google.com/docs/cloud-messaging/send/v1-api)
6. **AI Logic và App Check.** Trong AI Logic, hoàn tất **Gemini Developer API** nếu chưa thiết lập. Chạy bản Android debug, thử `getGeminiModel().generateContent(...)`, lấy token bằng `adb logcat -d -s DebugAppCheckProvider` và đăng ký ở **App Check → Apps → Manage debug tokens**. Sau đó thử lại prompt. Khi phát hành Android, dùng khóa ký release và đăng ký Play Integrity với SHA-256 của chứng chỉ ký thực tế. Cấu hình `release` hiện vẫn dùng debug keystore. [Hướng dẫn thử AI trong repo](../SCREENS-FIREBASE.md#kiểm-tra-firebase-ai-logic-trên-android) · [App Check debug](https://firebase.google.com/docs/app-check/android/debug-provider) · [Play Integrity](https://firebase.google.com/docs/app-check/android/play-integrity-provider)

```powershell
# Chạy trong repo mobile. Hai lệnh list chỉ đọc trạng thái sau khi đăng nhập.
npx firebase login
npx firebase database:instances:list --project officehours-a5acd
npx firebase firestore:databases:list --project officehours-a5acd

# Áp dụng rules cho RTDB mặc định sau khi đã xác nhận đúng project và instance.
npx firebase deploy --only database --project officehours-a5acd
```

`demo-officehours` trong `.firebaserc` là project emulator. Luôn chỉ rõ `--project` khi kiểm tra hoặc deploy lên project thật. [Cấu hình CLI mobile](../firebase.json) · [Tài liệu Firebase CLI](https://firebase.google.com/docs/cli)

## 2. Bật Firebase trên backend

Lấy service-account JSON từ người quản lý project và lưu ngoài cả ba repo. Backend hiện đọc một file credentials cụ thể. Giữ `google-services.json` trong app Android và giữ service-account JSON trong môi trường backend. Đặt các biến sau trong phiên PowerShell chạy Maven hoặc trong cấu hình chạy riêng của IDE.

```powershell
# Ví dụ cho PowerShell, chạy trong OfficeHours/ sau khi thay các giá trị mẫu.
$env:FIREBASE_ENABLED = 'true'
$env:FIREBASE_PROJECT_ID = 'officehours-a5acd'
$env:FIREBASE_CREDENTIALS_PATH = 'C:/secure/firebase-service-account.json'
$env:FIREBASE_DATABASE_URL = '<URL-instance-RTDB-từ-Firebase-Console>'
mvn spring-boot:run
```

- `FIREBASE_CREDENTIALS_PATH` phải trỏ tới file mà tiến trình Java đọc được. Dùng project ID của service account và nguồn RTDB đã chốt. [FirebaseConfig.java](../../office-hours-backend/OfficeHours/src/main/java/eiu/officehours/realtime/config/FirebaseConfig.java) · [Firebase Admin SDK](https://firebase.google.com/docs/admin/setup)
- `FIREBASE_DATABASE_URL` trống thì backend bỏ qua ghi và xóa RTDB. Firestore, custom token và FCM vẫn có thể hoạt động khi phần cấu hình tương ứng đúng. File `.env.example` local chưa liệt kê biến này, nhưng `application.yaml` đã đọc và `.env.production.example` đã khai báo nó. [application.yaml](../../office-hours-backend/OfficeHours/src/main/resources/application.yaml) · [FirebaseRealtimePublisher.java](../../office-hours-backend/OfficeHours/src/main/java/eiu/officehours/realtime/service/FirebaseRealtimePublisher.java)
- Với VM pilot, đặt `FIREBASE_CREDENTIALS_HOST_PATH` trong `.env.production` thành đường dẫn tuyệt đối ngoài repo. Compose mount chỉ đọc vào container. Dùng `sh scripts/deploy.sh --firebase` mỗi lần triển khai Firebase. `docker-compose.prod.yml` cơ sở đặt `FIREBASE_ENABLED=false`. File `docker-compose.firebase.yml` bật Firebase khi được dùng cùng stack. [Runbook triển khai](../../office-hours-backend/OfficeHours/docs/DEPLOY.md#optional-firebase)
- `OfficeHours/.env` đang được Git theo dõi và chứa các trường mật khẩu, JWT và admin dùng ở local. Giữ cấu hình triển khai ở môi trường riêng. Nếu nhóm từng dùng các giá trị đã commit ở môi trường chia sẻ, hãy đổi chúng trên môi trường đó. [Runbook cấu hình production](../../office-hours-backend/OfficeHours/docs/DEPLOY.md#configuration)

## 3. Tích hợp Firebase trên mobile

- **MO-12 · Auth.** Android dùng `@react-native-firebase/auth` cùng phiên bản với `app` và Kotlin `2.4.20`. Sau đăng nhập hoặc khôi phục phiên REST, app lấy custom token, đổi sang phiên Firebase và kiểm tra UID. Khi đăng xuất hoặc hết phiên REST, app dọn phiên Firebase. REST tiếp tục hoạt động nếu Firebase đang tắt. [SessionProvider.tsx](../src/features/auth/session/SessionProvider.tsx) · [Gradle Android](../android/build.gradle)
- **MO-14 / MO-15 / MO-23 · Realtime Database.** Cài `@react-native-firebase/database` cùng phiên bản với `app`, dùng URL RTDB thực, thay stub bằng listener và publisher thật. Backend tạo `/activeBookings/{bookingId}` khi booking xác nhận. Mobile chia sẻ ở `/bookingLive/{bookingId}/{uid}` và giảng viên cập nhật `/presence/{uid}`. Rules hiện dùng `startAtMs` và `endAtMs`. Backend có phát cả hai trường dù tài liệu API web §8.1 hiện chỉ liệt kê cặp ISO `startAt` và `endAt`. [Transport mobile](../src/realtime/location/transport.ts) · [ActiveBookingProjection.java](../../office-hours-backend/OfficeHours/src/main/java/eiu/officehours/realtime/service/ActiveBookingProjection.java) · [Hợp đồng realtime web](../../office-hours/docs/capstone-api-endpoints.md#81-realtime-for-the-mobile-app-firebase)
- **MO-20 / MO-21 / MO-22 · Firestore và push.** Cài `@react-native-firebase/firestore` và `messaging` cùng phiên bản với `app`. Gắn listener theo UUID đã xác thực, cập nhật cache và giữ REST cho thao tác ghi. Thêm quyền `POST_NOTIFICATIONS` trên Android 13+, xử lý notification channel và subscribe/unsubscribe topic theo phiên đăng nhập. Chỉ thêm composite index nếu query thực tế cần. [SCREENS-FIREBASE.md](../SCREENS-FIREBASE.md) · [Hướng dẫn nhận FCM Android](https://firebase.google.com/docs/cloud-messaging/android/receive)
- **MO-28 / MO-29 · AI và Performance.** Nối nút tóm tắt với hàm [AI hiện có](../src/firebase/ai.ts), hiển thị bản nháp để giảng viên duyệt. Performance cần SDK `@react-native-firebase/perf`, plugin Gradle Performance và trace riêng theo kế hoạch. Có thể xác nhận Gemini độc lập với RTDB và Firestore. [MOBILE-PLAN.md](../MOBILE-PLAN.md) · [Firebase Performance Android](https://firebase.google.com/docs/perf-mon/get-started-android)

## 4. Cấu hình backend ngoài Firebase

| Hạng mục | Trạng thái kiểm tra trên máy | Việc cần làm |
|---|---|---|
| PostgreSQL và Flyway | PostgreSQL local đang nghe ở `localhost:5432`. Kết nối chỉ đọc bằng `.env` thành công. Migration thành công mới nhất là **V16**, khớp nhánh. | Có thể dùng DB local hiện tại. Nếu chuyển sang PostgreSQL từ Compose dev, cập nhật `DB_URL` vì Compose publish ở host port `5433`. Kiểm tra `DB_USERNAME` và `DB_PASSWORD` tương ứng. |
| Redis và Docker | Redis chạy qua Docker Compose ở `6379` và trả `PONG`. | Nếu dùng PostgreSQL local, có thể khởi động riêng Redis bằng `docker compose up -d redis` trong `OfficeHours/`. |
| Backend HTTP và Android | Backend local trả `UP` ở `8080`. Mobile mặc định dùng `http://localhost:8080/api/v1`. | Khi test Android qua USB, dùng `adb reverse tcp:8080 tcp:8080` với URL mặc định. Nếu Metro chạy ở `8088`, nối thêm `adb reverse tcp:8081 tcp:8088` cho APK debug dùng cổng mặc định. |
| SMTP | `.env` local chưa có `MAIL_HOST` / `MAIL_FROM`, và shell chưa có cấu hình tương ứng. | Nếu cần gửi email reset mật khẩu hoặc thông báo thật, điền `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM`, thông tin xác thực SMTP và `FRONTEND_URL` thực. Khi host rỗng, backend dùng bộ gửi email giả dành cho dev. |
| JWT, admin và seed | `.env` local có các giá trị JWT/admin. Không có thông tin về giá trị trên VM. | Trên pilot, đặt `JWT_SECRET_KEY`, `JWT_ISSUER`, `JWT_AUDIENCE`, `ADMIN_*` riêng, đặt `SEED_DEMO_ACCOUNTS=false` và kiểm tra dữ liệu demo nếu dùng lại database. |
| Web và triển khai pilot | Có Compose, script deploy/backup và mẫu `.env.production.example`. Không thấy file production trong checkout local. VM, firewall, DNS/TLS và SMTP thật chưa được kiểm tra. | Trên VM, điền mẫu production ngoài Git, cấu hình `CORS_ALLOWED_ORIGINS` và `FRONTEND_URL` đúng môi trường, kiểm tra Redis/SMTP riêng, kiểm tra mạng, backup và restore theo runbook. Dùng HTTPS nếu đưa dịch vụ ra ngoài mạng pilot tin cậy. |
| Lưu file | `FILE_UPLOAD_DIR` đã khai báo. Runbook ghi nhận chưa có chức năng ghi file dùng biến này. | Giữ đường dẫn/volume theo Compose nếu triển khai pilot. Chưa có bước cấu hình Firebase Storage cho các luồng hiện tại. |

Nếu đặt reverse proxy trước backend, kiểm tra kết nối WebSocket/STOMP tại `/api/v1/ws` và luồng SSE tại `/api/v1/notifications/stream` qua chính URL mà client dùng. Pilot hiện được thiết kế chạy một instance app cho SSE. [Thông báo SSE](../../office-hours-backend/OfficeHours/docs/notification-stream.md) · [Runbook triển khai pilot](../../office-hours-backend/OfficeHours/docs/DEPLOY.md)

Đối chiếu với [application.yaml](../../office-hours-backend/OfficeHours/src/main/resources/application.yaml), [Compose dev](../../office-hours-backend/OfficeHours/docker-compose.yml), [runbook triển khai pilot](../../office-hours-backend/OfficeHours/docs/DEPLOY.md) và [API base URL trên mobile](../src/api/config.ts).

## 5. Cách xác nhận setup đã hoạt động

- [x] Backend local trả `UP` ở `/api/v1/actuator/health`. Redis local trả `PONG`. SMTP cần kiểm tra riêng nếu demo gửi email.
- [x] Đăng nhập REST, cấp custom token và xác thực trên app Android thành công. Đã kiểm tra mở lại app và đăng xuất. Nếu cấu hình ở môi trường khác, `503 REALTIME_DISABLED` là Firebase đang tắt trên backend, còn `502 REALTIME_UPSTREAM_FAILED` là backend gọi Firebase thất bại.
- [x] Tạo và xác nhận booking demo trên app. Đối chiếu bản sao Firestore, thông báo xác nhận và `/activeBookings/{id}` với dữ liệu PostgreSQL. Kiểm tra quyền đọc trên cloud và chạy lại 34 test rules RTDB trên emulator.
- [x] Kiểm tra FCM v1 bằng `validate_only`. Bài kiểm tra này không phát thông báo tới thiết bị.
- [ ] Hai thiết bị chia sẻ vị trí trong giờ hẹn và dọn dữ liệu khi ngắt kết nối.
- [ ] Android tự cập nhật khi booking đổi qua listener Firestore và nhận push khi chạy nền.
- [ ] Thử một prompt Gemini trên Android để kiểm tra riêng App Check và AI Logic.
- [ ] Khi làm MO-29, xác nhận các trace xuất hiện trong Firebase Performance Monitoring.

Trình tự cho môi trường mới là chốt project, kiểm tra hai database và rules, bật Firebase Admin trên backend, rồi chạy app Android để kiểm tra Firebase Auth. Với project dev hiện tại, các bước còn lại là nghiệm thu listener Firestore, GPS live và nhận push trên thiết bị. Có thể kiểm tra Gemini riêng sau khi thiết lập Gemini Developer API và App Check debug.
