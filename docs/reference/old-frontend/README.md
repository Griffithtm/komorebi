# Tài liệu frontend cũ — chỉ tham khảo

Các file ở đây thuộc frontend React cũ (repo `cogmin-ng/SWP391_BL5_G5`, nhánh `main` = `96cadb3`), do AI sinh trước khi chốt CSDL và API. Nhóm đã quyết định làm lại frontend (10/12/2026).

**KHÔNG phải nguồn sự thật.** Khi lệch với requirement v1.3, spec trong `specs/`, OpenAPI trong `docs/api/` hoặc `docs/frontend/`, thì theo các tài liệu đó. Dùng các file này để tham khảo ý tưởng màn hình khi viết spec màn hình mới.

Bốn file `use_case_spec.md`, `screen_list_and_flow.md`, `screen_specification_rebuild.md`, `component.md` (bản 1.1, 09/12/2026) được viết theo requirement v1.3 nên dùng tốt hơn phần còn lại. Chưa được nhóm duyệt và chưa đối chiếu với CSDL 25 bảng: mỗi chủ luồng kiểm phần của luồng mình khi viết spec màn hình.

| File | Nội dung | Lưu ý |
|---|---|---|
| `DESIGN-v3.md` | Hệ thiết kế V3 | Bản mới, tối giản: `docs/frontend/DESIGN.md` |
| `tokens.css` | Token CSS của FE cũ | Đối chiếu khi viết `tokens.css` mới |
| `use_case_spec.md` | Đặc tả 81 use case, bản 1.1 (09/12/2026) | **Đầu vào chính** khi viết spec màn hình. Đồng bộ requirement v1.3 nhưng viết trước CSDL và OpenAPI: tên trường, mã lỗi phải đối chiếu lại |
| `screen_list_and_flow.md` | Danh sách 67 đơn vị UI S01–S67 và luồng, bản 1.1 | **Đầu vào chính**: lấy mã màn, route, luồng. Ở đây S67 là "Chi tiết bài giao của giáo viên", dùng đúng |
| `screen_specification_rebuild.md` | Đặc tả từng màn, bản 1.1, dự thảo chưa duyệt | Rất dài; chỉ đọc phần của màn đang viết. Phần giao diện (chuyển động, bóng) chép từ DESIGN V3: bỏ, theo `docs/frontend/DESIGN.md` |
| `component.md` | 57 nhóm component, bản 1.1, đề xuất | Tham khảo khi dựng `shared/ui`; phần trông như thế nào theo `docs/frontend/DESIGN.md` |
| `screen-catalog.json`, `screen-coverage.md` | Màn hình và route đã làm ở FE cũ | |
| `requirement-traceability.md` | Truy vết FR sang màn của FE cũ (sinh từ code) | **Có lỗi:** gắn nhầm S67 vào hầu hết FR. Không dùng; lấy truy vết từ `screen_list_and_flow.md` |
| `../bf03/API_SPEC_BF03.md`, `../bf03/DB_BF03.md` | Đặc tả API và CSDL BF-03 viết cho FE cũ (nhánh `CongThanh`, PR #3) | Đầu vào để viết OpenAPI BF-03 |
| `../bf03/demo-bf03-import.csv` | 3 dòng mẫu để thử nhập dữ liệu BF-03 | Có 1 dòng cấp N3, nằm ngoài phạm vi N5–N4 |
| `checkArchitecture.js` | Công cụ kiểm ranh giới import | Lấy lại khi dựng khung FE (`docs/frontend/architecture.md` mục 4) |
