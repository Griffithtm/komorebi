# 005 · Bảng Kana công khai (FR-201)

Xem bảng Hiragana hoặc Katakana theo nhóm cơ bản, có dấu và âm ghép. Khách mở được bảng và chi tiết ký tự. Học viên sử dụng cùng nguồn dữ liệu chữ; mức thuộc riêng vẫn thuộc hợp đồng học tập sau này.

## Hợp đồng và dữ liệu

- [OpenAPI cho bảng Kana](../../docs/api/kana-public.openapi.yaml). GET chỉ đọc `public.study_item` có `item_type = KANA`, lọc theo `script` và `kana_group`.
- Schema và seed từ `V001__init.sql`, `V002__seed_kana.sql`. Lớp Infrastructure ánh xạ các cột cần đọc. Các khóa SVG/MP3 có thể là null; FE dùng tài nguyên học đã đóng gói khi có chữ tương ứng.
- Phần luyện viết, quiz và tiến độ ngoài luồng này.

## Nghiệm thu

1. Với seed gốc, mỗi bảng trả 46 ký tự cơ bản, 25 ký tự có dấu và 33 âm ghép. Dữ liệu sắp theo hàng và cột; ID là chuỗi.
2. Bộ lọc thiếu, lặp hoặc không đúng enum trả 400. PostgreSQL không sẵn sàng trả 503 có mã lỗi và request ID.
3. FE đổi bảng hoặc nhóm âm thì tải dữ liệu tương ứng, hỗ trợ trạng thái rỗng, lỗi và thử lại. Chọn chữ cập nhật chi tiết, audio và nét nếu có. Khách không thấy mức thuộc.
4. Sau khi kiểm tra, diff của `db/` và checksum hai migration giữ nguyên.
