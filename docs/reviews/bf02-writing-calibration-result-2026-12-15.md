# Writing — kết quả điều chỉnh KanjiVG/Tomoe

Ngày 15/12/2026. Người dùng yêu cầu KanjiVG primary, Tomoe đối chiếu, ponytail và kiểm thử đầy đủ; giữ nguyên rules/schema/API contracts. Đợt này triển khai ứng viên offline và kiểm chứng trước cổng Writing. Không hoàn thành hoặc duyệt ngầm FR-301/302/305/306.

## Code đã thay đổi

- frontend/tools/writing-spike/grader.js: mở dung sai ứng viên có căn cứ từ mẫu Tomoe; giữ kiểm hướng và độ dài. Thêm kiểm nét khác khớp rõ hơn nét đang yêu cầu để không nhận nhầm thứ tự khi dung sai rộng hơn. Chặn reference rỗng và count resample không hợp lệ.
- frontend/tools/writing-spike/benchmark.js: benchmark tái lập, đọc KanjiVG làm chuẩn, tách Tomoe calibration/comparison, ca tổng hợp và corpus người dùng. Metadata lấy trực tiếp từ candidateCriteria của grader để tránh báo ngưỡng khác implementation.
- frontend/tests/writing-calibration.test.js: mọi vị trí đảo hướng/bỏ nét, mọi cặp đổi thứ tự trong 20 chữ; lỗi tại nét sau nét đầu, HINT, TRACE, dữ liệu rỗng/count sai và chống đổi nét 3/4 của 金.
- frontend/tests/fixtures/tomoe-writing-*.json và TOMOE_NOTICE.md: dữ liệu có nguồn/giấy phép, không chép nét riêng tư của người dùng vào repo.

Không thêm lớp/service/framework hoặc dependency. Không sửa writer production, backend, SQL, rules hoặc docs/api. Những thay đổi integration từ phiên trước được giữ nguyên.

## Tiêu chí ứng viên, chưa nghiệm thu

| Đại lượng | Trước | Ứng viên |
|---|---:|---:|
| Tỷ lệ chiều dài tối thiểu | 0.5 | 0.3 |
| Tỷ lệ chiều dài tối đa | 1.8 | 1.8 |
| Khoảng cách đầu/cuối, theo đường chéo viewBox | 0.15 | 0.18 |
| Khoảng cách trung bình, theo đường chéo viewBox | 0.10 | 0.12 |
| Cosine hướng trung bình tối thiểu | 0.5 | 0.5 |
| Khoảng cách ưu thế của nét khác để từ chối nhận nhầm thứ tự | Chưa có | 0.01 đường chéo |

Căn cứ: các mẫu Tomoe calibration bị loại trước đó có nét đầu え ngắn hơn tỷ lệ cũ và một số khoảng cách hơi vượt giới hạn cũ. Khi chỉ mở dung sai, ca đổi nét 3/4 của 金 bị nhận nhầm; đã thêm so sánh nét khác và test hồi quy cho trường hợp này. Đây là một ứng viên cần đánh giá, không phải bộ thông số đã qua cổng.

Không co/di chuyển riêng từng nét, không lấy Tomoe thay reference API, không thay policy lỗi/gợi ý của BR-14. Ba lỗi cùng nét vẫn làm hiện hint và RECALL không đạt; hai lỗi vẫn chỉ được đạt khi hoàn thành đủ nét và không hint.

## Bộ đối chiếu và nguồn

Nguồn Tomoe: https://github.com/hiroyuki-komatsu/tomoe_data, all.tdic SHA-256 41d50c6ae4df24bac0c53f9ddc8a3d1eb96e436c4ab544b8c5b9b61dc267e8f4. Dùng CC BY 4.0, ghi công Hiroyuki Komatsu; chuẩn hóa tọa độ bằng cách chia 320, giữ nguyên thứ tự. Notice đi kèm fixture.

- Calibration: 29 mẫu của 20 chữ đã phân tích trước khi chỉnh.
- Comparison: 109 mẫu của 102 chữ khác có tài nguyên KanjiVG trong repo. Không dùng các kết quả của tập này để chọn ngưỡng ban đầu của ứng viên. Sau lần đo này, nếu tiếp tục điều chỉnh dựa trên lỗi của nó thì phải gọi là dữ liệu regression/comparison, không tiếp tục coi là tập chưa thấy.
- Synthetic controls: tạo từ KanjiVG, ghi đúng nguồn tổng hợp. Không dùng chúng để tuyên bố độ chính xác người thật hoặc nghiệm thu thiết bị.
- Corpus người dùng: đọc trực tiếp tệp Downloads, không sửa hoặc sao chép raw vào repo. Nhãn theo xác nhận của người thu; không tự điền reviewer độc lập, đổi split hoặc đổi loại pointer.

## Kết quả đã đo

| Nhóm | Kết quả |
|---|---|
| Tomoe calibration 20 chữ | Chấp nhận 28/29 (96,55%); trước thay đổi 22/29 |
| Tomoe comparison 102 chữ khác | Chấp nhận 83/109 (76,15%), 0 exception |
| Synthetic controls | 322/322 đúng kỳ vọng, 0 exception |
| Corpus theo yêu cầu natural | Nhận 17/42; trước 12/42 |
| Corpus theo yêu cầu reversed/wrong-order/missing/scribble | Không nhận mẫu nào trong 71 mẫu, 0 exception |
| Synthetic spike cũ | 192/192 positive, 192/192 negative đúng kỳ vọng; business cases PASS |

322 controls gồm 20 bản sao chuẩn, 20 dịch nhẹ, đảo từng nét 64 ca, thiếu từng nét 64 ca, nét thu nhỏ 64 ca và đổi mọi cặp nét 90 ca. Các nhóm này không tương đương 322 nét người thật.

Tỷ lệ giữa nguồn tham chiếu không tự là accuracy BR-14: một số Tomoe có biến thể số nét/thứ tự khác KanjiVG. Ví dụ tập comparison có そ hai nét so với mẫu hiện tại một nét và một số kanji khác số nét. Không tự gán các biến thể đó là sai tiếng Nhật hoặc bỏ chúng khỏi mẫu số để nâng tỷ lệ. Những ca cùng số nét nhưng bị loại vẫn cần rà hình dạng, hướng, thứ tự và dung sai.

[Kết quả từng mẫu và cấu hình](bf02-writing-calibration-benchmark-2026-12-15.json). Không tiếp tục chọn ngưỡng từ tập comparison rồi ghi nó là nghiệm thu độc lập.

## Kiểm thử kỹ thuật thực tế

- npm.cmd test: 112/112 PASS, 0 skipped.
- npm.cmd run lint: PASS, 145 tệp source; tools được kiểm riêng bằng node --check và tests.
- npm.cmd run check:architecture: PASS, 127 source modules.
- npm.cmd run build: PASS, bundle 553.64 kB, gzip 160.83 kB; cảnh báo >500 kB vẫn có sẵn. Bundle không đổi vì ứng viên chưa được nối vào app.
- node --check cho grader.js và benchmark.js: PASS.
- Backend hiện hữu: 35/35 PASS, 0 skipped trên PostgreSQL tạm localhost:55432. Đã kiểm 0 database test còn lại và dừng cụm tạm. Không đổi database ứng dụng.
- git diff --check: PASS; có thông báo chuẩn hóa CRLF. Rules/schema/contracts/dependencies giữ nguyên.

35 test backend hiện hữu kiểm quiz/grammar/mastery và HTTP/DB của những phần đó, không chứng minh API Writing đã triển khai. Không có browser Writing E2E mới vì writer production vẫn chưa được nối.

Tái chạy từ repo root:

```powershell
node --test frontend/tests/writing-spike.test.js frontend/tests/writing-calibration.test.js
node frontend/tools/writing-spike/benchmark.js 'C:/Users/ADMIN/Downloads/bf02-human-corpus (3).json'
npm.cmd test --prefix frontend
```

## Trạng thái bốn FR và blocker

| FR | Trạng thái sau đợt này |
|---|---|
| FR-301 | Writer Tô production chưa triển khai; không dùng preview làm hoàn thành. |
| FR-302 | Bộ chấm ứng viên đã cải thiện và có benchmark, chưa được duyệt/nối vào writer thật. |
| FR-305 | Quy tắc lỗi/hint trong prototype được kiểm thêm mọi vị trí nét; chưa có phản hồi production dùng bộ chấm được duyệt. |
| FR-306 | Chưa triển khai API ghi lượt Writing, replay backend/transaction/XP/Leitner/streak; không ghi XP trước cổng. |

Contract bf02-writing.openapi.yaml giữ nguyên: "no XP writes before gate approval"; specs/012 T003/T004 vẫn pending. Cổng chưa đạt: kết quả so sánh mở rộng còn nhiều ca cần phân loại, corpus hiện chỉ có mouse/calibration và chưa có bằng chứng touch/pen/holdout được nghiệm thu. Việc người dùng duyệt hướng KanjiVG/Tomoe không được coi là duyệt một kết quả chưa có.

Tiếp theo cần xử lý sai khác mẫu/biến thể trên dữ liệu có nguồn rõ, bổ sung bằng chứng thiết bị và kiểm độc lập; chốt/duyệt kết quả cổng trước triển khai backend/UI theo contract. Không nới ngưỡng đến khi mọi corpus calibration đạt và không tự bỏ điều kiện để tuyên bố bốn FR hoàn thành.

## Ponytail self-review

What this change does: It calibrates the offline stroke evaluator against sourced Tomoe references while retaining KanjiVG as the target. It adds all-position negative controls and a reproducible benchmark without a new runtime dependency.

Reviewed grader callers, resampling, direction/order behavior, hint/error state, fixture provenance and benchmark denominators. The wider tolerance initially accepted a swapped pair in 金; the current-stroke check and regression test prevent it. No remaining implementation finding was identified in this offline scope.

Verdict: Ship.

Not checked: production Writing API/UI, JS/C# parity, device touch/pen quality and full Writing E2E. This verdict covers the offline calibration diff; the quality gate and the four Writing FRs remain unapproved/incomplete.

## Self-check theo hiến pháp 1.0.0

Lớp 1: DATA-01/02 PASS (không SQL/schema thay đổi); API-01 PASS (không contract/endpoint thay đổi); SEC-01 PASS (không secrets; raw user corpus ngoài repo). Không commit/push/merge.

Lớp 2: ARCH-06/08 PASS trong phạm vi hiện hữu, source architecture check PASS; ARCH-09 giữ cổng, không nối ứng viên vào production; ARCH-03 Writing chưa nghiệm thu, không đánh đồng với quiz/grammar. Lớp 3: ENG-06 PASS (JavaScript, không dependency mới). Không sửa file rules.
