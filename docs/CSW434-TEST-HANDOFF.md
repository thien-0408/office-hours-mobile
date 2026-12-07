# Bàn giao nghiệm thu OfficeHours Mobile trên Android

Cập nhật ngày 07/12/2026. Dùng file này làm điểm vào khi mở phiên chat mới trong repo `office-hours-mobile`. Đọc tiếp [checklist hoàn thiện](CSW434-COMPLETION-CHECKLIST.md) để theo dõi các mục cần đóng trước buổi bảo vệ.

## Bắt đầu trong chat mới

- Mở chat mới với cùng workspace `C:\Users\nguye\Capstone\office-hours-mobile`. Bản triển khai đã commit trên main, mốc mã 4f98b78. Backend, Metro, web và container OfficeHours đã dừng theo yêu cầu. Khởi động lại môi trường trước khi nghiệm thu tiếp.
- Thiết bị đã dùng là **RMX3563, Android 14**. Kiểm tra lại adb devices vì trạng thái USB có thể thay đổi. Package `vn.edu.eiu.officehours` đã có trên máy. Repo có APK debug ARM64 tại `android/app/build/outputs/apk/debug/app-debug.apk`. Cài đè APK sau khi đã bật Metro và kiểm tra backend, vì trạng thái package hiện tại chưa xác nhận phiên bản APK đang cài.
- Với một điện thoại, bắt đầu bằng mở app và đăng nhập, sau đó test **UI bản đồ → Firestore duyệt lịch bằng phiên giảng viên trên web → hai tính năng AI → Performance**. Ghi riêng ca FCM test đến thiết bị và ca GPS cần thiết bị Android thứ hai.

Sao chép vào chat mới:

> Đọc `docs/CSW434-TEST-HANDOFF.md` trong repo mobile hiện tại. Điện thoại Android đã cắm USB. Hãy kiểm tra ADB, khởi động backend và Metro nếu cần, cài APK debug rồi bắt đầu nghiệm thu. Ưu tiên UI bản đồ 3D từ booking đến phòng Block 11, sau đó kiểm tra Firestore, cả hai luồng AI và Performance bằng tài khoản demo. Ghi kết quả theo từng ca vào checklist, lưu ảnh minh chứng trong `report-screenshots/` và ghi rõ ca nào cần thiết bị thứ hai hoặc cấu hình cloud.

## Phạm vi hiện tại

| Phần | Đã tích hợp | Còn cần xác nhận |
|---|---|---|
| Tóm tắt biên bản | Gemini tạo bản nháp tiếng Việt. Giảng viên sửa, chọn áp dụng rồi mới lưu qua REST. | Đã chạy Gemini thật, sửa và lưu REST 200 sau Đã gặp. Còn lỗi lưu 409 khi booking vẫn CONFIRMED. |
| Thời khóa biểu từ ảnh | Chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB. Gemini trả các dòng lịch để kiểm tra và sửa trước khi import. | Đã thử ảnh rõ, mờ, ảnh khác và lưu batch 201. Còn lỗi PDF thiếu giờ, nhãn nguồn review và lịch hiển thị theo thứ. |
| Firestore realtime | Listener booking và thông báo làm mới cache REST. Bộ lọc **Đã đồng bộ** đọc các thông báo chưa đọc trong Firestore bằng cursor. **Tất cả** và **Chưa đọc** tiếp tục lấy lịch sử đầy đủ qua REST. | Booking tự cập nhật trên Android đã đạt. Truy vấn unread bị chặn do thiếu index, quyền tạo index trả 403. |
| Realtime Database | Mobile gửi vị trí trong booking trực tiếp đã xác nhận theo UID, sau khi đăng ký thao tác xóa phía server khi ngắt kết nối. Dừng gửi khi rời màn hình, tắt chia sẻ hoặc hết phiên. | Dùng hai Android trong giờ hẹn để thử nhận vị trí, mất mạng và dọn node. |
| Cloud Messaging | Android có quyền thông báo, channel `office_hours`, xử lý mở app từ push và điều hướng theo role. | Test với một push đích danh thiết bị. Gửi push nghiệp vụ riêng tư cần backend quản lý đăng ký thiết bị. |
| Performance | SDK Android và bốn trace `booking_list_fetch`, `booking_projection_refresh`, `location_to_render`, `presence_publish`. | Đã có log SDK cho ba trace, số mẫu và trung vị trong checklist. Còn Console và presence_publish. |
| Bản đồ | Từ booking trực tiếp đã xác nhận, **Đến phòng hẹn** mở campus. Chọn tòa để zoom và tách tầng, mở sơ đồ để xem phòng đích. Có chọn tầng tay và nút về GPS. | Đã kiểm tra luồng phòng và giảm chuyển động trên debug. Cutaway và sơ đồ B11 tầng 2 có ảnh 64–67. Còn xác minh thực địa, quy ước tầng và release. |

Composite index cho **Đã đồng bộ** nằm trong [firestore.indexes.json](../firestore.indexes.json). Đối chiếu các index đang dùng trên project trước khi deploy bằng `npx firebase deploy --only firestore:indexes --project officehours-a5acd`, giữ các index hiện có và chờ trạng thái **Enabled**. Firestore Emulator kiểm tra truy vấn và rules, còn Cloud Firestore kiểm tra index thật.

Backend hiện phát theo topic `user-<uuid>`, gồm cả nội dung chat. Topic FCM dành cho thông tin công khai và đăng ký topic không được bảo vệ bằng quyền theo UID của Firestore hoặc RTDB. App hiện xử lý push đến thiết bị. Để bật gửi nghiệp vụ riêng tư, backend cần lưu đăng ký thiết bị theo phiên đăng nhập và gửi theo token/FID. [Firebase Topic Messaging](https://firebase.google.com/docs/cloud-messaging/topic-messaging)

## 1. Kiểm thử khi chưa có điện thoại

Chạy ở repo mobile. Cần Node, Java 21 trở lên và repo `office-hours-backend` nằm cạnh repo mobile để test đọc đúng rules backend. Emulator dùng project `demo-officehours` và dữ liệu giả lập.

```powershell
npm ci
npx tsc --noEmit
npm run lint
npm test -- --runInBand
npm run test:firestore
npm run test:rules
Push-Location android
.\gradlew.bat :app:assembleDebug "-PreactNativeArchitectures=arm64-v8a" --console=plain
Pop-Location
```

- `__tests__/firestore-sync.test.tsx` kiểm tra bỏ snapshot cache, làm mới đúng query và hủy listener khi chuyển tài khoản.
- `firebase/tests/firestore.rules.test.ts` dùng rules thật từ repo backend để kiểm tra quyền đọc/ghi, nhận thay đổi trạng thái và cursor cho thông báo chưa đọc. Cảnh báo `PERMISSION_DENIED` ở các ca ghi bị chặn là kết quả mong đợi.
- `__tests__/meeting-summary.test.tsx` và `__tests__/timetable-image.test.ts` mô phỏng Gemini. Các test này xác minh cách app xử lý kết quả và thao tác xác nhận.
- `__tests__/rtdb-transport.test.ts` kiểm tra đăng ký xóa khi ngắt kết nối trước khi ghi, nhận dữ liệu của người kia và dừng gửi sau khi đóng phiên.
- APK debug nằm tại `android/app/build/outputs/apk/debug/app-debug.apk`. Lệnh trên build cho điện thoại ARM64. Khi cần emulator x86_64, đổi tham số kiến trúc hoặc dùng cấu hình Gradle mặc định. Android debug cần Metro khi chạy.

TypeScript và lint đạt. Kiểm tra trước commit đạt 536 test trong 48 bộ. Firestore Emulator đạt 3 test, RTDB Emulator đạt 34 test. APK debug ARM64 build thành công và Metro xuất được bundle Android. Đã mở deck HTML trong Chrome để kiểm tra slide References. Thiết bị đã kết nối, kết quả Android đã ghi trong checklist, các ca còn mở được đánh dấu theo điều kiện cần.

## 2. Chuẩn bị Android và backend

1. Trong repo backend, dùng nhánh `feature/realtime-hybrid` và chạy Spring Boot từ `OfficeHours/`. Kiểm tra PostgreSQL, Redis và `/api/v1/actuator/health`. [Cấu hình backend](BACKEND-FIREBASE-SETUP.md)
2. Đặt `android/app/google-services.json` cho package `vn.edu.eiu.officehours`. Backend dùng `FIREBASE_ENABLED=true`, `FIREBASE_PROJECT_ID=officehours-a5acd` và `FIREBASE_CREDENTIALS_PATH` trỏ đến khóa service account lưu ngoài Git. Xác nhận file Android và backend cùng trỏ đến project này.
3. Dùng hai tài khoản demo, một sinh viên và một giảng viên, với một slot còn trống. Có thể giữ app sinh viên trên Android và duyệt bằng web hoặc Android thứ hai.
4. Trong repo mobile, mở Metro bằng `npm start`. Khi ADB nhận thiết bị, chạy các lệnh sau ở terminal khác. Nếu có nhiều thiết bị, thêm `-s <serial>` vào từng lệnh ADB.

```powershell
adb devices
adb reverse tcp:8080 tcp:8080
adb reverse tcp:8081 tcp:8081
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## 3. Kịch bản nghiệm thu

### Firestore · Duyệt lịch và thông báo

1. Sinh viên đặt lịch, xác nhận trạng thái `PENDING`, rồi để app ở chi tiết hoặc danh sách booking. Giảng viên duyệt booking từ phiên khác.
2. Trên Firebase Console, đối chiếu `users/{studentUid}/bookings/{bookingId}` đổi thành `CONFIRMED` và trường `updatedAt` thay đổi. Kiểm tra cả bản sao của giảng viên và thông báo mới của sinh viên.
3. App sinh viên phải hiện trạng thái mới mà không cần kéo để tải lại. Lặp lại khi app đang ở màn Thông báo. Với **Đã đồng bộ**, chuẩn bị hơn một trang thông báo chưa đọc, kéo xuống tải trang tiếp và đánh dấu một mục đã đọc. Kiểm tra mục đó biến mất sau cập nhật. Ghi thời gian từ lúc bấm duyệt đến lúc UI đổi. Dashboard có polling dự phòng, nên dùng màn Chi tiết booking hoặc log mạng để kiểm chứng lần tải lại do listener.
4. Đăng xuất, đăng nhập một tài khoản demo khác và xác minh UI chỉ hiện dữ liệu tài khoản hiện tại. Nếu Console không có projection, xem log Spring Boot. Nếu projection có nhưng app không cập nhật, xem log Firebase Auth và cảnh báo `Firestore ... listener unavailable`.

### AI · Hai luồng độc lập

1. Trong Firebase Console, kiểm tra Gemini Developer API trong AI Logic. Nếu App Check yêu cầu debug token, kích hoạt một tính năng AI trên bản debug rồi đăng ký token cho app Android. [Các bước kiểm tra AI Logic](../SCREENS-FIREBASE.md#kiểm-tra-firebase-ai-logic-trên-android)
2. Trong Biên bản, dùng ghi chú demo tiếng Việt. Tạo tóm tắt, đảm bảo ghi chú vẫn giữ nội dung ban đầu khi bản nháp xuất hiện. Sửa bản nháp, chọn **Dùng bản tóm tắt**, bấm lưu và kiểm tra REST phản hồi thành công.
3. Trong **Lịch của tôi → Nhập thời khóa biểu → Nhận dạng từ ảnh**, chọn một ảnh rõ và kiểm tra thứ, ngày, giờ, tên môn, phòng. Sửa một dòng, lưu vào lịch demo và kiểm tra lịch sau khi lưu. Thử thêm ảnh khó đọc hoặc không chứa thời khóa biểu.

### Firebase Performance

1. Mở danh sách booking để ghi `booking_list_fetch`. Chạy lại kịch bản duyệt lịch khi màn booking của sinh viên đang mở để ghi `booking_projection_refresh`.
2. Mở bản đồ có GPS để ghi metric `capture_to_frame_ms` trong `location_to_render`. Chạy chia sẻ GPS bằng RTDB để đo lần ghi bằng trace `presence_publish`.
3. Kiểm tra **Performance → Custom traces** trong Firebase Console sau khi app đã gửi dữ liệu. Ghi loại bản build, tên máy, điều kiện mạng và số mẫu. [Cách xác nhận dữ liệu Performance](https://firebase.google.com/docs/perf-mon/get-started-android)

### RTDB · Chia sẻ giữa hai thiết bị

1. Xác nhận hai tài khoản dùng cùng booking trực tiếp đã xác nhận, đang trong giờ hẹn và đã đồng ý quyền vị trí. Kiểm tra `/activeBookings/{id}` trên Firebase Console trước khi bật chia sẻ.
2. Mở Buổi hẹn trực tiếp trên mỗi máy, bật chia sẻ và kiểm tra hai node `/bookingLive/{id}/{uid}` cùng vị trí của người kia. Thử đưa app xuống nền, hết giờ hẹn, tắt chia sẻ và cắt mạng. Kiểm tra UI và node RTDB sau mỗi bước.
3. Thử barometer nếu máy hỗ trợ. Chọn tầng tay khi đang ở trong block và kiểm tra nhãn nguồn. Dữ liệu cùng tòa và tầng thể hiện ước lượng đang ở tầng đó.

### Bản đồ 3D · Kịch bản test đầu tiên

1. Dùng booking trực tiếp đã xác nhận và giảng viên có phòng ở Block 11. Mở **Đến phòng hẹn → Xem tòa nhà → Sơ đồ tầng**. Kiểm tra camera zoom vào đúng tòa, tầng đích được tô sáng, sơ đồ mở đúng tầng và có đánh dấu phòng đích.
2. Thử quay lại booking và nút **Toàn campus**. Chạy khi chưa cấp GPS để xác nhận vẫn xem được phòng. Sau đó bật quyền vị trí, kiểm tra vòng sai số và nút **Về vị trí của tôi**. Thử chọn tầng tay khi app xác định được block.
3. Thử pinch, pan và xoay khi camera đứng yên và trong lúc chuyển cảnh. Kiểm tra có giật, nhãn bị cắt hoặc điều khiển bị che không. Thử thêm chế độ giảm chuyển động. Lưu ảnh ở mức campus, tòa và tầng. Quay ngắn chuỗi zoom và tách tầng nếu cần đối chiếu độ mượt.
4. Đối chiếu ranh tòa, phòng đích và lối vào khi có mặt tại campus. Sơ đồ đánh dấu các phòng có tọa độ bên trong ranh tòa và hiển thị danh mục phòng theo tầng.

Mặt bằng B11 tầng 2 dùng tỷ lệ sơ đồ từ `SO DO PHONG B11-T2.pdf` trong bộ bản vẽ ngày 18/02/2025. Kiểm tra phòng 202 và 204 nằm ở dãy chẵn, phòng 201 mở đúng ở dãy lẻ, và lõi thang nằm giữa sơ đồ. Chọn **Trệt** để kiểm tra quy ước mã 1xx. Tọa độ mặt bằng này dùng trong sơ đồ, còn vị trí GPS lấy từ dữ liệu campus.

Block 10 dùng danh mục 72 mã phòng từ bốn PDF `B10-T1` đến `B10-T4`. Khi mở B10, kiểm tra có dữ liệu ở cả bốn tầng. Bộ bản vẽ hiện có chưa gồm Block 9.

Giao diện campus có mặt đứng, mái và đường đi. Chọn Block 11 để mở cả bốn tầng ở dạng mặt cắt. Chạm trực tiếp một tầng trên mô hình hoặc dùng bộ chọn tầng để mở riêng tầng đó. **Sơ đồ tầng** mở đúng tầng đang xem. Đã thử trực tiếp trên RMX3563 với tầng 2, tầng 3 và sơ đồ tầng 3. [Ảnh Android](../report-screenshots/README.md#bản-đồ-kiến-trúc-trên-android)

### FCM · Nhận và mở thông báo

Gửi thông báo thử với dữ liệu demo đến một thiết bị đã cấp quyền thông báo. Thử khi app đang mở, ở nền và đã đóng. Chạm push có `bookingId` để mở booking, hoặc `type: CHAT_MESSAGE` để mở chat. Kiểm chứng push nghiệp vụ sau khi backend hỗ trợ đích nhận riêng theo thiết bị.

## 4. Ghi kết quả

Ghi commit hoặc trạng thái working tree, môi trường backend, mẫu máy, phiên bản Android, giờ chạy, kết quả và tên ảnh chụp cho từng kịch bản ở trên. Đặt ảnh minh chứng đã rà soát trong [report-screenshots](../report-screenshots/README.md). Sau khi chạy đạt trên thiết bị, tick các mục tương ứng trong [checklist hoàn thiện](CSW434-COMPLETION-CHECKLIST.md).

