# Thu và đánh giá mẫu chuột độc lập

Theo yêu cầu người dùng: chưa có bộ nghiệm thu mới, chuẩn bị công cụ và hướng dẫn. Không đổi grader, schema, contract hoặc gate. Công cụ chỉ tạo tài liệu offline; không gọi API/database, không tự duyệt XP.

## Thu mẫu mới

1. Chốt grader version, tài nguyên chuẩn và tiêu chí trước nghiệm thu; không dùng kết quả holdout để chỉnh bộ chấm rồi gọi lại là độc lập. Ngưỡng 90% nhận đúng/95% từ chối sai hiện là đề xuất, cần người phụ trách duyệt.
2. Giữ bản JSON calibration gốc. Dùng cửa sổ trình duyệt riêng tư mới để collector không trộn dữ liệu localStorage cũ; không xóa dữ liệu cũ. Chạy `npm.cmd run dev` ở frontend, mở `/tools/writing-spike/capture.html` trên địa chỉ Vite hiện ra.
3. Chọn Tập mẫu = Nghiệm thu độc lập. Chỉ dùng chuột trái. Chọn chữ/yêu cầu, viết và Giữ mẫu. Xuất JSON vào một file mới ngoài repo. Collector giữ tọa độ raw. Công cụ nghiệm thu dùng cùng bước rút gọn với writer để tạo request tối đa 256 điểm/nét; không sửa raw và không cần thu lại chỉ vì có hơn 256 điểm.
4. Đề xuất 20 chữ hiện có, mỗi chữ 5 lần đúng và 5 lần sai: 200 mẫu. Đây là số lượng đề xuất, không phải yêu cầu đã duyệt. Sai gồm đảo hướng, sai thứ tự, thiếu nét, sai vị trí và ngẫu nhiên. Với chữ một nét, thay loại sai thứ tự/thiếu hết nét bằng sai vị trí hoặc đảo hướng; không lưu mẫu rỗng.
5. Nhờ người có khả năng đối chiếu KanjiVG xem hướng/thứ tự/số nét/hình thực tế. Đánh giá nhãn độc lập với dropdown và kết quả bộ chấm. CORRECT/INCORRECT cần ghi reviewer; UNSURE phải xác minh lại, không tự đổi nhãn để được tính điểm. Trường hợp số nét khác chuẩn chưa được xác minh hợp lệ không được tự gán CORRECT.

## Chuẩn bị manifest và cố định dữ liệu

Từ thư mục gốc repo, PowerShell, thay đường dẫn bằng file thật. `calibration.json` là bộ dữ liệu đã dùng khi phát triển, gồm cả 113 mẫu cũ để phát hiện sao chép; không chỉ truyền một file rỗng hoặc bỏ các mẫu cũ. Giữ raw corpus nguyên bản.

```powershell
node frontend/tools/writing-spike/acceptance.js prepare C:/data/holdout.json C:/data/calibration.json |
  Set-Content -Encoding utf8NoBOM C:/data/manifest.json
```

Manifest là file đánh giá riêng, không phải API Contract. Điền reviews theo sample_id với label CORRECT/INCORRECT và reviewer thực tế. Không suy nhãn từ requested_scenario. Ngưỡng chỉ được chốt bởi người phụ trách; ghi criteria_approved_by và frozen_at UTC khi đã chốt dữ liệu/nhãn/tiêu chí, trước khi xem kết quả. Giữ bản manifest đó để đối chiếu; tool không thể tự chứng minh người ký có thẩm quyền hoặc thời điểm file đã được cố định. Cần lưu hash/bản manifest trước khi chạy và bàn giao người phụ trách.

```powershell
node frontend/tools/writing-spike/acceptance.js evaluate C:/data/holdout.json C:/data/calibration.json C:/data/manifest.json |
  Set-Content -Encoding utf8NoBOM C:/data/acceptance-result.json
```

BLOCKED: xử lý nguyên nhân ghi trong reasons, không diễn giải là đạt. Tool kiểm hash, phiên bản, nhãn, split, trùng ID/tọa độ; không chứng minh mẫu được viết bởi người thật hoặc chưa từng được xem bằng cách khác. Người phụ trách còn phải kiểm đủ 10 Kana +10 Kanji, phân bố loại lỗi, nguồn thu, JS/C# parity và các điều kiện nghiệp vụ.

MEASURED: có confusion matrix TP/FN/FP/TN, accuracy, precision, recall, specificity, false acceptance/rejection rate và kết quả từng mẫu/chữ. Precision null nếu không có dự đoán đạt. proposed_criteria_met chỉ nói kết quả đạt ngưỡng trong manifest; quality_gate_approved luôn false. Lỗi replay không được tính là từ chối đúng mà trả BLOCKED.

Không sửa manifest/nhãn/tập dữ liệu sau khi thấy kết quả để làm đẹp số liệu. Nếu cần chỉnh thuật toán từ kết quả này, tập đã xem trở thành dữ liệu phát triển và phải thu bộ nghiệm thu mới.

## Trạng thái

- Phase 1: báo cáo hình học đã có, chưa chứng minh bug bắt buộc phải đổi thuật toán. Giữ nguyên scorer và baseline 12/20 natural, 71/71 requested negative.
- Chuẩn bị Phase 3: có CLI và hướng dẫn; chưa có dữ liệu mới, chưa có kết quả nghiệm thu độc lập, chưa ACCEPTED.
- Phase 4: BLOCKED chờ duyệt chất lượng. Không cấu hình ApprovedGraderVersion để vượt gate.
- Phase 5: còn browser acceptance tài khoản và môi trường thật. Unit fixtures của CLI không là nghiệm thu người thật.
- Các Should/Could thiếu contract chính thức không được tự thêm endpoint hoặc schema trong phạm vi hiện tại.
