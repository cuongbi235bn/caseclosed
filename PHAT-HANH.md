# Bộ phát hành BeeStudio

CASECLOSED là một ứng dụng gồm hai phần chơi, vào từ cùng một menu:

- **Ai là gián điệp** nằm ở thư mục gốc. Chơi chuyền tay hoặc online.
- **Relay 07: Mật Tuyến** nằm trọn trong `relay07/`. Game chạy và bắn, 10 màn, 1 đến 2 người trên một máy.

Trên web, Relay 07 nằm ở `/relay07/` và có nút quay về menu chính. Hai phần dùng chung `site.webmanifest`, nên người chơi chỉ cài một ứng dụng. Khi sửa tệp trong `relay07/`, tăng số phiên bản trong `relay07/sw.js`; khi sửa phần còn lại, tăng trong `sw.js`.

## Chọn đúng tệp

Các tệp nằm trong `output/release`. Dùng gói ZIP mới nhất. Tránh tải cả thư mục dự án lên máy chủ vì có cấu hình riêng, bản lưu thử nghiệm và hai tệp âm thanh cũ.

| Tệp | Dùng cho |
| --- | --- |
| CASECLOSED-VI.zip | Trang web có cả Relay 07, mở bằng tiếng Việt ở lần chơi đầu |
| CASECLOSED-EN.zip | Cùng tính năng, mặc định tiếng Anh |
| Relay-07-Basic.zip | Riêng Relay 07 cho cổng game, mặc định tiếng Anh, không có quảng cáo |
| Relay-07-SDK-test.zip | Kiểm thử tích hợp CrazyGames riêng trong môi trường của nhà phát hành. Có tải SDK bên ngoài và có lệnh yêu cầu quảng cáo. Không dùng làm bản web hoặc bản Basic |
| BeeStudio-Media.zip | Ảnh bìa, ảnh chụp trò chơi, hai video giới thiệu và nội dung mô tả |

## Phát hành web

1. Chọn một trong hai gói CASECLOSED để giữ chung một địa chỉ cho các phòng. Giải nén lên hosting tĩnh hỗ trợ HTTPS, đặt index.html ở thư mục gốc của trang game và giữ nguyên cấu trúc thư mục. Nếu cổng phát hành nhận ZIP HTML5, tải nguyên gói ZIP đó lên.
2. Dùng `?lang=en` hoặc `?lang=vi` sau địa chỉ để chia sẻ một ngôn ngữ cụ thể. Nút EN hoặc VI lưu lựa chọn. Chủ phòng chọn bộ từ, mỗi khách có thể dùng giao diện riêng. Mã mời sẽ dẫn đến đúng trang khi chủ phòng mở bản web công khai. Đường dẫn file trên máy tính chỉ phục vụ chơi tại máy.
3. Kiểm tra đường dẫn mời trên hai thiết bị thật khác mạng, quyền âm thanh sau khi chạm, thao tác nối lại và chơi ngoại tuyến. Phòng online dùng PeerJS và WebRTC. Chủ phòng cần duy trì kết nối. Bản trên Vercel có máy chủ chuyển tiếp cho mạng không nối thẳng được, xem mục Máy chủ chuyển tiếp. Các gói ZIP đặt ở nơi khác chỉ nối thẳng. Chưa có ghép phòng công khai.
4. Tự xác nhận tên thương mại, quyền sử dụng hình nhân vật gốc, các tài sản còn lại và thông tin chủ phát hành trước khi nộp. Giữ thư mục licenses và THIRD_PARTY_NOTICES.txt trong gói. Hai âm thanh MP3 cũ không nằm trong các bản phát hành.
5. Điền địa chỉ liên hệ thật, đối tượng độ tuổi, kênh hỗ trợ và chính sách dữ liệu phù hợp với nơi phát hành. Mục Quyền riêng tư trong trò chơi mô tả bản web hiện tại. Nếu dùng SDK, cập nhật thông tin về đối tác, dữ liệu và lựa chọn đồng ý theo quy trình của nền tảng.

## Máy chủ chuyển tiếp

`api/turn.js` chạy trên Vercel và cấp mã tạm 6 giờ cho người chơi. Hàm này cần hai biến môi trường trong Vercel, lấy khi tạo TURN key ở [Cloudflare](https://dash.cloudflare.com/?to=/:account/realtime/turn): `TURN_KEY_ID` là mã khóa, `TURN_KEY_API_TOKEN` là phần bí mật. Thêm biến xong phải triển khai lại. Thiếu biến thì game vẫn chạy, nhưng chỉ nối thẳng. Không ghi hai giá trị này vào mã nguồn.

## Nộp Relay 07

- Tạo hồ sơ trong [CrazyGames Developer Portal](https://developer.crazygames.com/). Dùng tên Relay 07 và gói Basic kèm bộ ảnh, video. Kiểm tra bản nhúng trên máy tính và thiết bị cảm ứng trong công cụ xem trước.
- [Quy trình ra mắt](https://docs.crazygames.com/requirements/intro/) tắt kiếm tiền trong Basic Launch. Nếu được chọn cho Full Launch, hãy đối chiếu toàn bộ yêu cầu tích hợp hiện hành với hồ sơ của game và thử gói SDK trong môi trường kiểm thử của cổng.
- Bản SDK báo thời điểm bắt đầu, tạm dừng và kết thúc. Sau mỗi 2 màn, khi chọn tiếp tế, game yêu cầu một quảng cáo giữa các màn. Game giữ nguyên trạng thái và tắt âm thanh trong lúc chờ. Khi hoàn thành hoặc gặp lỗi, game tiếp tục và giữ chế độ tắt tiếng của nền tảng. Thiếu SDK thì bỏ qua quảng cáo. Kiểm tra lại trên SDK thật trước khi duyệt phát hành.
- [Quy định quảng cáo](https://docs.crazygames.com/requirements/ads/) và [API video](https://docs.crazygames.com/sdk/video-ads/) áp dụng cho bản này. Chỉ dùng quảng cáo do cổng cấp. Phần kiểm thử tự động dùng SDK mô phỏng.
- [Quy cách hình ảnh và video](https://docs.crazygames.com/requirements/game-covers/) gồm ảnh ngang 1920×1080, vuông 800×800, dọc 800×1200. Hai video dài 18,4 giây, không âm thanh, 30 khung hình mỗi giây, ngang 1920×1080 và dọc 1080×1620.
- Tài khoản nhà phát hành, chấp nhận thỏa thuận, thông tin nhận tiền, thủ tục thuế nếu áp dụng và quyết định công bố do chủ tài khoản thực hiện. Các tệp ZIP không tự kích hoạt doanh thu.

## Tạo lại và kiểm tra

Chạy từ thư mục dự án. Dùng Python 3, Node.js và playwright-core với Chromium đã cài. Tham số --sdk chỉ tạo thêm gói tích hợp riêng. Không có bước tải game lên mạng trong lệnh build.

```powershell
python scripts/build-release.py --sdk
node scripts/check-word-selection.cjs
node scripts/check-ui.cjs
node scripts/check-ui.cjs --en
node scripts/check-room.cjs
node scripts/check-turn.cjs
node scripts/check-relay.cjs
node scripts/play-relay.cjs
node scripts/check-music.cjs
node scripts/check-release.cjs
```

`play-relay.cjs` cho máy tự chơi cả 10 màn với 3 nhân vật, mất khoảng một phút. Mỗi dòng ghi số lần trúng đòn và thời gian, dùng để cân bằng lại khi sửa màn, địch hoặc vũ khí.

Nếu chỉ cài Playwright qua CLI, đặt NODE_PATH trỏ tới thư mục chứa playwright-core trước khi chạy các bài kiểm tra trình duyệt. Ảnh và video là bộ tư liệu riêng, cần chụp lại khi thay đổi giao diện.
