# OfficeHours · Kiểm tra cấu hình backend và Firebase

Kiểm tra trên `office-hours-backend`, nhánh `feature/realtime-hybrid`, commit `e07a53c`, và đối chiếu với cấu hình Android. Ngày 06/12/2026, backend local đã chạy với Firebase Admin, PostgreSQL và Redis. Health trả `UP`, đăng nhập REST thành công và endpoint cấp Firebase custom token trả `200`. Trạng thái trên VM triển khai vẫn cần xác nhận.

## Kết quả nhanh

| Hạng mục | Đã xác nhận | Việc còn lại |
|---|---|---|
| Android · Firebase App | APK debug đã build với package `vn.edu.eiu.officehours`. Firebase Console và `android/app/google-services.json` cùng dùng project `officehours-a5acd`. | Đặt file `google-services.json` của project vào `android/app/` trên mỗi máy build. |
| Backend · Firebase Admin | Backend local đã bật Firebase bằng biến môi trường và cấp được custom token. Có publisher Firestore/FCM và RTDB. | Kiểm tra publisher với một booking thử và kiểm tra cấu hình riêng nếu triển khai VM. |
| Firebase Authentication | Backend có `POST /api/v1/realtime/firebase-token`. Mobile có hàm API nhưng chưa gọi trong vòng đời đăng nhập. | Kiểm tra Authentication trên Console, rồi cài SDK Auth và nối custom token, khôi phục phiên và đăng xuất trên mobile. |
| Realtime Database | JSON Android có URL instance ở Singapore và URL khớp cấu hình backend local. Phần rules booking hiển thị trên Console khớp repo. App vẫn dùng transport giả. | Đối chiếu thêm phần `presence` trên Console và thay transport giả bằng SDK Database. |
| Cloud Firestore | Database `(default)` và rules khớp repo backend trên Console. Mobile vẫn lấy dữ liệu qua REST. | Nối listener booking, thông báo, waitlist và các luồng slot cần làm mới. |
| Firebase Cloud Messaging | FCM API (V1) đã bật. Backend gửi thông báo theo topic `user-<uuid>`. Mobile chưa cài SDK Messaging. | Thêm đăng ký/hủy topic, quyền thông báo Android và xử lý thông báo khi chạy nền hoặc mở app từ thông báo. |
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

## 3. Phần mobile còn phải nối

- **MO-12 · Auth.** Cài `@react-native-firebase/auth` cùng phiên bản với `app`. Sau đăng nhập hoặc khôi phục phiên REST, gọi `POST /api/v1/realtime/firebase-token` với bearer token, rồi `signInWithCustomToken`. Dọn phiên Firebase khi logout. Giữ luồng REST có thể tiếp tục khi Firebase chưa bật. Android hiện khai báo Kotlin `2.2.0`. Khi cài Auth trên React Native Firebase v27, đồng bộ Kotlin Gradle Plugin lên mức được hỗ trợ từ `2.4.0` và build lại cùng Expo/React Native. [SessionProvider.tsx](../src/features/auth/session/SessionProvider.tsx) · [Gradle Android](../android/build.gradle) · [Hướng dẫn nâng cấp React Native Firebase v27](https://rnfirebase.io/migrating-to-v27)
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
- [ ] Đăng nhập REST rồi gọi `/api/v1/realtime/firebase-token`. `200` với custom token và mobile đăng nhập Firebase thành công mới xác nhận xong luồng Auth. `503 REALTIME_DISABLED` nghĩa là backend chưa bật Firebase. `502 REALTIME_UPSTREAM_FAILED` nghĩa là backend đã bật nhưng gọi Firebase thất bại.
- [ ] Tạo và xác nhận một booking thử qua REST trên môi trường dev. Xem bản sao trong Firestore và `/activeBookings/{id}` trong RTDB. Trên hai máy đăng nhập đúng hai tài khoản, thử chia sẻ vị trí trong khung giờ hẹn và kiểm tra người còn lại nhận cập nhật.
- [ ] Tạo thông báo từ booking thử. Xác nhận Firestore cập nhật và thiết bị nhận push. Thử thêm một prompt Gemini ngắn trên Android để xác nhận riêng App Check và AI Logic.
- [ ] Khi làm MO-29, xác nhận các trace xuất hiện trong Firebase Performance Monitoring.

Nếu thực hiện theo thứ tự, bắt đầu bằng **chốt project Firebase → tạo hoặc xác nhận hai database và rules → bật Firebase Admin trên backend → nối Firebase Auth trên mobile → kiểm tra RTDB, Firestore và FCM**. Gemini có thể được thử ngay sau khi xong Gemini Developer API và App Check debug.
