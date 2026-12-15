# BF-02 — Mức thuộc điểm ngữ pháp

Phạm vi người dùng duyệt trong chat: FR-404, FR-503; BR-12/13/35. SHELL dùng API hiện có.

## Hành vi

- Chi tiết bài ngữ pháp đã tải gọi GET /api/v1/study/items/{item_id}/mastery qua useItemMastery.
- Hiện mức 0–5 và due_on; null hiển thị chưa có hạn, không dựng ngày.
- Khi POST bài tập thành công, tải lại mức thuộc và danh sách lọc. Không tính mastery/XP phía frontend.
- Chỉ giữ kết quả đúng mục; dùng cơ chế hủy request hiện có của hook khi đổi bài.
- Có loading, retry, 401 login và 403. Lỗi không chuyển thành mức 0.

## Nguồn và giới hạn

Contract bf02-study.openapi.yaml và bf04-grammar-exercises.openapi.yaml giữ nguyên. Không sửa BF-01/database/dependency.
Writing, Statistics, Badge chưa được triển khai thêm. Quyết định bộ chấm, định nghĩa mục mới thuộc và nguồn lưu award bền vững còn chờ duyệt cụ thể.
