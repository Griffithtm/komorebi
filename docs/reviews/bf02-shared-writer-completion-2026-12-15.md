# Bộ chấm Writing dùng chung — kết quả

Theo yêu cầu dùng KanjiVG và bộ mẫu hiện có, giảm viết/gán nhãn thủ công, giữ rules/schema/contracts và ponytail. Không viết lại scorer hoặc tạo scorer theo từng chữ. Không thay đổi thresholds/labels/reference JSON hay bật XP.

## Thay đổi

- Tách đúng logic giới hạn điểm đang có của MouseWritingPage vào appendWritingPoint/finishWritingPoints; app và công cụ nghiệm thu dùng cùng logic. Không đổi hành vi writer: move vượt 256 điểm resample về 128; up vượt 256 resample về 256; giữ điểm đầu/cuối.
- writingRequestPoints chuyển raw down/moves/up thành request có cùng giới hạn như app. Raw collector >256 điểm không bị loại chỉ vì độ phân giải cao nữa. Giữ nguyên file gốc, checksum và khóa so trùng trên raw; không hạ giới hạn API 256 điểm.
- Công cụ offline cho tối đa 100000 raw points/nét để giới hạn xử lý; đây không phải thay đổi API. Malformed/out-of-range/zero-length/mouse validation vẫn giữ.
- Kiểm toàn bộ 212 tài nguyên KanjiVG/964 nét, thay vì đòi người dùng tự viết từng chữ: canonical self-accept, reverse reject, tiny reject ở JS và C#. Bộ parity 338 ca, synthetic 322 controls, Tomoe và các kiểm BR-14 cũ vẫn giữ.
- Test raw 2/256/257/273/1024 điểm bảo toàn nguồn/đầu/cuối, không vượt 256 điểm khi gửi. Test acceptance 273 điểm chạy qua bước sản phẩm và vẫn không mở gate.

## Dữ liệu người dùng

File (4) gồm calibration cũ và 93 holdout mới. Theo xác nhận không viết nhóm scribble, chỉ chọn 78 mẫu mới, giữ file gốc, không tự đổi labels. Đã tạo artifact ngoài repo:

- bf02-selected-holdout-78.json: bản trích xuất, giữ sample_id/tọa độ.
- bf02-selected-holdout-78-manifest.json: metadata/version/hash và nhãn trống, ngưỡng chưa duyệt.
- bf02-selected-holdout-78-readiness.json: BLOCKED vì thiếu nhãn xác minh và metadata duyệt; không còn lỗi >256 điểm ở #129.

Kết quả chẩn đoán qua preprocessing của writer: nhận 17/20 natural, từ chối 58/58 requested negatives. Các mẫu natural cần đánh giá vẫn #119 い, #124 う, #199 山. Không gọi 85% là recall đã nghiệm thu; dropdown không là ground truth. Không dùng kết quả holdout để nới ngưỡng rồi gọi lại là độc lập.

Không cần tự thu mẫu cho mọi chữ mới: tài nguyên KanjiVG và kiểm thử tổng quát bao phủ toàn kho hiện có. Khi thêm glyph khác, cần tài nguyên chuẩn và kiểm tự động tương ứng; kiểm nhận dạng người thật vẫn cần tập đại diện, đặc biệt các dạng mới. Không suy kết quả synthetic thành độ chính xác người thật.

## Trạng thái bốn FR

FR-301/302/305: IMPLEMENTED và kiểm phần mềm VERIFIED; chất lượng nhận dạng người thật chưa ACCEPTED. FR-306: code lưu/replay/XP/mastery/retry/quota VERIFIED trên DB riêng; ghi tại ứng dụng vẫn khóa bởi Writing:ApprovedGraderVersion. Không tự coi yêu cầu hoàn thiện là duyệt gate.

Chưa có căn cứ thay ngưỡng chiều dài/vị trí/hướng trong scorer: Phase 1 chỉ xác nhận potential false rejection và một valid rejection, không chứng minh lỗi code bắt buộc sửa. Dùng lại scorer chung và sửa sai khác công cụ đo có bằng chứng; không đặt ngoại lệ glyph hoặc gộp/tách nét để ép đạt. Nếu sau review cần đổi scorer, phải bump version, đồng bộ JS/C# và có tập kiểm độc lập phù hợp.

## Kiểm thử thực tế

- Frontend: 125/125 PASS, 0 skip.
- Backend Release: 43/43 PASS, 0 skip, PostgreSQL16 tạm port55432. Database fixture được dọn còn 0, cluster tạm đã dừng; không ghi database ứng dụng.
- Lint 149 tệp PASS; architecture 131 module PASS; Vite build PASS, cảnh báo bundle >500kB còn (565.79kB).
- Không chạy lại browser trong đợt này; đường event handler gọi helper đã được unit kiểm, build compile đạt. Evidence browser 18 ca và thao tác backend thật từ phiên trước không được coi là nghiệm thu tài khoản mới.

## Ponytail review / self-check

What this change does: The writer and offline checks now share the same point limit. All bundled KanjiVG references get automatic JS and C# regression checks.

Verdict: Ship with the gate closed. No new packages, APIs or database fields. Raw recordings stay unchanged.

Not checked: independent human quality approval and live account acceptance. The scorer thresholds are unchanged.

Self-check theo hiến pháp: DATA-01/02 PASS; API-01 PASS; SEC-01 PASS; SEC-03 dùng pipeline quyền hiện hữu, không sửa; ARCH-02/03/06/08/09 PASS; ENG-06/07 PASS. Rules và API contracts không có diff. Không commit/push; file SQL Server local có sẵn không chạm tới. Không báo 4 FR đã ACCEPTED khi còn gate chất lượng.
