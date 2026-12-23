# IELTS Platform — Siêu Trí Nhớ English

Nền tảng luyện IELTS bốn kỹ năng với máy chủ Node.js và SQLite trên máy cá nhân. Bộ nhận diện dùng màu đỏ, xanh đậm và logo từ [Siêu Trí Nhớ English](https://sieutrinhoenglish.vn/).

## Tài khoản và lớp học

Dùng Node.js 24 và chạy `node scripts/serve.mjs`. Mở `/#auth/register` để đăng ký. Học viên để trống mã mời. Giáo viên nhập mã trong `.data/teacher-code.txt` do máy chủ tạo lần đầu, hoặc mã do người quản trị đặt bằng biến `IELTS_TEACHER_CODE`. Giữ kín mã này. Có thể dùng hai hồ sơ trình duyệt khác nhau để kiểm thử.

Tại `/#classroom`, chọn giáo viên, kiểm tra nội dung và chọn bản ghi cần đính kèm trước khi gửi. Giáo viên mở bài, nhập điểm và nhận xét rồi trả bài. Bấm Cập nhật để lấy phản hồi mới. Bản ghi đính kèm là bản sao ở thời điểm gửi.

Dữ liệu khách vẫn nằm trong trình duyệt, tách khỏi tài khoản. Dữ liệu tài khoản lưu trong `.data/school.sqlite` trên máy chủ, bao gồm bài làm và bản ghi. Khi hai phiên có thay đổi xung đột, lưu bản sao JSON ở trang lớp học trước khi tải lại. Bản sao JSON không bao gồm âm thanh. Phiên đăng nhập kéo dài 7 ngày. Chưa có xác thực email hoặc khôi phục mật khẩu. Máy chủ chỉ lắng nghe trên loopback. Không triển khai công khai cấu hình local này.

## Giao diện luyện thi

Từ `/#practice`, chọn kỹ năng và lọc theo Bài lẻ hoặc Full đề. Chọn Luyện tập hoặc Thi thử cho từng bài lẻ. Trên điện thoại, đổi giữa bài đọc và câu hỏi bằng các thẻ phía trên. Trong phòng thi, Tổng quan cho phép lọc các câu còn trống hay được đánh dấu. Khi xem kết quả Đọc hoặc Nghe, bấm Xem đoạn liên quan hoặc Xem câu trong transcript để đối chiếu những bài có liên kết dẫn chứng.

## Kho đề

Chọn nguồn **STN Originals** tại `/#practice`. Bài đọc và nghe lưu trong `public/bank.js`, câu hỏi nói trong `public/speaking-bank.js`, cấu hình các bộ đề và bài luận trong `public/exams.js`. Đề lẻ và bộ đề dùng chung học liệu, lưu nháp riêng. Bản ghi nói gần nhất vẫn lưu theo câu hỏi. Audio WAV dùng giọng tổng hợp tiếng Anh. Điểm luyện tập là số câu đúng, mỗi câu chọn nhiều đáp án cần đúng toàn bộ tập lựa chọn.

## Tự học và trợ giảng

Mở `/#dashboard`, `/#plan`, `/#insights`, `/#models` và `/#words` để theo dõi bài nộp, lập lịch, ôn câu sai, xem bài mẫu và tra sổ từ rút gọn. Lịch và bài làm lưu trên trình duyệt. Bài cũ chưa có thời lượng đóng góp 0 phút. Bản ghi Speaking mới nhất của từng câu thay thế bản trước.

Chạy `node scripts/serve.mjs` để dùng máy chủ local. Trước khi khởi động, đặt biến môi trường `IELTS_AI_URL` (URL đầy đủ của endpoint Chat Completions), `IELTS_AI_MODEL`, `IELTS_AI_KEY` nếu dịch vụ cần khóa và `IELTS_AUDIO_MODEL` nếu hỗ trợ input_audio WAV. Không lưu khóa trong public. Bản build tĩnh trên Vercel không chạy API này.

Chỉ khi nhấn gửi, đề và câu hỏi, bài viết, transcript hoặc bản ghi được chọn mới chuyển đến dịch vụ đã cấu hình. Dịch vụ có thể tính phí. Nhận xét chỉ để tham khảo. Kiểm thử bằng `node scripts/verify-study.mjs` dùng máy chủ giả lập trên loopback.

## Chạy trên máy

Yêu cầu Node.js 24 trở lên. Dự án không có thư viện npm phụ thuộc.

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

Học liệu gồm bài mẫu và bài tự biên soạn. Từ điển có thể tra qua dictionaryapi.dev. Font tải từ Google Fonts.

Nội dung bài luyện được soạn cho bản mẫu; không bao gồm kho đề của YouPass. Audio mẫu được tổng hợp bằng eSpeak NG, có thể thay bằng bản thu âm học thuật khi tích hợp kho đề thật. Microphone cần quyền trình duyệt và HTTPS (hoặc localhost).

## Tiếp tục backend

Khi triển khai AI công khai cần xác thực, giới hạn sử dụng và đánh giá chất lượng.

## Bản giao diện đầy đủ với mock data

Bản mở rộng có 26 bài lẻ minh họa, 4 bộ full đề và 1 Mock Test Academic; dashboard, bộ lọc nâng cao, kết quả/chấm chữa mẫu, lộ trình, lịch sử, flashcard, Dictation, Shadowing, hồ sơ và trợ giúp. Xem [bản đồ màn hình và phạm vi mock](docs/UI_ROUTES.md).

Các module mới:

- `public/mock-data.js`: học liệu và dữ liệu báo cáo minh họa.
- `public/platform.js`: catalog, full test, kết quả, dashboard và các luồng luyện bổ sung.
- `public/platform.css`: giao diện các màn hình mới và bố cục điện thoại.
- `scripts/verify-data.mjs`: kiểm tra tính toàn vẹn dữ liệu và audio trước khi build.

## Duyệt trạng thái và tương tác cuối

Mở `/#ui-review` để đi qua các màn tài khoản mẫu, trạng thái lỗi/loading/hết giờ, bài đang làm dở, kiểm tra trước thi, kéo–thả/sắp xếp và các bước luyện nâng cao. Xem [đối chiếu nguồn và phần chưa xác nhận trên YouPass](docs/REFERENCE_AUDIT.md). Tài khoản hoạt động trên máy chủ Node. Báo cáo khi chưa nộp bài dùng dữ liệu mẫu.
