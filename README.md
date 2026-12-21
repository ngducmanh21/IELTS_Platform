# IELTS Platform — Siêu Trí Nhớ English

Frontend luyện IELTS bốn kỹ năng để chốt giao diện trước khi phát triển backend. Bộ nhận diện dùng màu đỏ, xanh đậm và logo từ [Siêu Trí Nhớ English](https://sieutrinhoenglish.vn/). Bố cục phòng luyện tập tham khảo các luồng sử dụng YouPass.

## Chạy trên máy

Yêu cầu Node.js 20 trở lên. Dự án không có thư viện npm phụ thuộc.

```bash
npm install
npm run dev
```

Mở `http://127.0.0.1:3000`. Có thể đổi cổng bằng biến `PORT`.

```bash
npm run check
npm run build
```

Bản build nằm trong `dist/`.

## Triển khai Vercel

Import repository vào Vercel, chọn Framework Preset **Other**. Cấu hình `vercel.json` đã đặt lệnh build `npm run build` và Output Directory `dist`. Không cần biến môi trường hay backend cho bản giao diện này.

## Màn hình và tính năng

- Trang chủ, kho đề, tìm kiếm/lọc kỹ năng, tiến độ và sổ từ vựng.
- Reading: hai vùng cuộn, kéo chia cột, điền từ/trắc nghiệm, đánh dấu câu và chấm đáp án.
- Công cụ học: Highlight (H), Notes (N), Tra từ vựng (T); lưu highlight, note và từ vựng trên trình duyệt.
- Listening: audio mẫu, phát/tạm dừng, tua ±5 giây, thanh tiến độ và tốc độ nghe.
- Writing: ba cột đề/hướng dẫn, các đoạn bài viết, từ điển; tự lưu và đếm từ.
- Speaking: chọn câu hỏi, dàn ý bốn bước, ghi âm/nghe lại/tải bản ghi.
- Luyện tập và thi thử có đồng hồ; chế độ thi thử đếm ngược.

Các đường dẫn sử dụng hash, ví dụ `/#practice`, `/#test/reading-memory`, `/#test/listening-library`, `/#test/writing-learning`, `/#test/speaking-hometown`, `/#vocabulary`.

## Cấu trúc mã

```text
public/
  index.html        Khung trang
  app.js            Đề mẫu, trang chủ, kho đề, kết quả, tiến độ
  workspace.js      Phòng luyện bốn kỹ năng và công cụ học
  styles.css        Giao diện chung
  workspace.css     Giao diện phòng luyện
  assets/           Logo và audio
scripts/
  serve.mjs         Máy chủ phát triển có hỗ trợ audio range
  build.mjs         Sao chép frontend vào dist/
vercel.json         Cấu hình triển khai
```

## Phạm vi hiện tại

Đây là frontend với học liệu minh họa; chưa có đăng nhập, dữ liệu máy chủ, thanh toán hay chấm Writing/Speaking bằng AI. Tiến độ/bài viết dùng localStorage; bản ghi âm dùng IndexedDB trên thiết bị. Từ điển dùng bộ từ Anh–Việt có sẵn và có thể tra định nghĩa tiếng Anh qua dictionaryapi.dev. Font tải từ Google Fonts.

Nội dung bài luyện được soạn cho bản mẫu; không bao gồm kho đề của YouPass. Audio mẫu được tổng hợp bằng eSpeak NG, có thể thay bằng bản thu âm học thuật khi tích hợp kho đề thật. Microphone cần quyền trình duyệt và HTTPS (hoặc localhost).

## Tiếp tục backend

Giữ các luồng giao diện đã chốt, sau đó thay lưu trữ cục bộ bằng API cho tài khoản, kho đề, lượt làm bài, ghi chú, từ vựng và audio. Phần chấm AI cần API riêng cùng quy trình đánh giá chất lượng.

## Bản giao diện đầy đủ với mock data

Bản mở rộng có 26 bài lẻ minh họa, 4 bộ full đề và 1 Mock Test Academic; dashboard, bộ lọc nâng cao, kết quả/chấm chữa mẫu, lộ trình, lịch sử, flashcard, Dictation, Shadowing, hồ sơ và trợ giúp. Xem [bản đồ màn hình và phạm vi mock](docs/UI_ROUTES.md).

Các module mới:

- `public/mock-data.js`: học liệu và dữ liệu báo cáo minh họa.
- `public/platform.js`: catalog, full test, kết quả, dashboard và các luồng luyện bổ sung.
- `public/platform.css`: giao diện các màn hình mới và bố cục điện thoại.
- `scripts/verify-data.mjs`: kiểm tra tính toàn vẹn dữ liệu và audio trước khi build.

## Duyệt trạng thái và tương tác cuối

Mở `/#ui-review` để đi qua các màn tài khoản mẫu, trạng thái lỗi/loading/hết giờ, bài đang làm dở, kiểm tra trước thi, kéo–thả/sắp xếp và các bước luyện nâng cao. Xem [đối chiếu nguồn và phần chưa xác nhận trên YouPass](docs/REFERENCE_AUDIT.md). Các luồng đăng nhập/chấm điểm đều là minh họa; không gửi mật khẩu hoặc bản ghi tới dịch vụ AI.
