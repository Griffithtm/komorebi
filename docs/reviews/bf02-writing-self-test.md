# Writing — bản tự kiểm thử

Trang: http://localhost:5173/guest/practice/writing?item_id=93 (ニ, hai nét ngang).
Frontend localhost5173 và backend127.0.0.1:5182 đã được khởi động trong phiên bàn giao. Không mở gate hoặc đổi cấu hình duyệt. Nếu tiến trình đã dừng, mở hai PowerShell:

```powershell
cd 'C:\Users\ADMIN\Documents\FPT University\FALL26\SWP_BL5\komorebi\backend\src\Komorebi.Api'
$env:ASPNETCORE_ENVIRONMENT='Development'
dotnet run --no-launch-profile --urls http://127.0.0.1:5182
```

```powershell
cd 'C:\Users\ADMIN\Documents\FPT University\FALL26\SWP_BL5\komorebi\frontend'
npm.cmd run dev -- --host localhost --port 5173 --strictPort
```

## Checklist kiểm tay

1. Chọn Tô: nhìn nét mờ, chấm và số 1; kéo chuột trái theo nét ngang trên từ trái sang phải, nhả chuột; phải hiện đúng 1/2 và chấm chuyển sang nét 2. Viết nét dưới từ trái sang phải: đúng 2/2, bật kết thúc.
2. Bắt đầu lượt mới, kéo nét trên từ phải sang trái: lỗi hướng, vẫn chờ nét 1. Viết lại đúng hướng: chuyển nét 2 và giữ tổng lỗi đã có, không reset lỗi khi retry nét.
3. Vẽ đường quá ngắn/dài hoặc lệch khỏi mẫu: thông báo nói lỗi tương ứng; chưa đủ nét thì Tô không cho hoàn tất. Mẫu nhỏ/lệch vẫn có thể bị từ chối theo bộ chấm hiện tại; không mặc định là lỗi thu.
4. Nhớ viết: không hiện guide hoặc chấm ban đầu; vẫn thấy ký tự đích. Sai ba lần cùng nét: hiện gợi ý, used_hint và lượt không đạt. Nút gợi ý thủ công cũng khiến không đạt.
5. Bắt đầu lượt mới và đổi chế độ: nét/lỗi/gợi ý reset. Chuột phải/touch/pen không vẽ; giữ chuột đứng yên rồi nhả không tính nét. Guest kết thúc chỉ nhắc đăng nhập, không báo đã lưu hoặc cộng XP.
6. Tài khoản Learner/Teacher: tải cài đặt/mastery thật. Khi gate chưa duyệt, bấm lưu nhận thông báo chưa lưu, không tự cộng XP; retry giữ nguyên request. Đây là hành vi khóa chủ động, không phải kết quả lưu thành công.

Sau duyệt chất lượng mới nghiệm thu lưu tài khoản: TRACE null/2XP/không tăng mastery; RECALL đạt10XP, gợi ý/thiếu nét không đạt; quota chung3 lượt cóXP/item/VNday; retry không tạo trùng; hai tài khoản tách dữ liệu. Không bật ApprovedGraderVersion chỉ để vượt cổng.

## Thay đổi và bằng chứng

inspectStroke tách kết quả accepted/failures từ chính phép tính đang có; acceptsStroke dùng lại accepted. Không đổi threshold, version hoặc quyết định scoring. Bộ parity338 và tests toàn212 chữ/964 nét vẫn PASS. Frontend phản hồi nguyên nhân bằng tiếng Việt và guide chỉ xuất hiện ở Tô hoặc sau HINT, không làm lộ mẫu ban đầu của Recall.

126/126 frontend tests PASS, lint150 files/architecture132 modules/build PASS; Vite cảnh báo bundle567.30kB (>500kB) còn. Backend43/43 trên DB tạm từ lượt trước, backend production code không đổi trong đợt UI này. Không chạy lại backend suite trong lượt UI chỉ thay frontend; không dùng số cũ làm evidence mới.

Browser ứng dụng thật đã kiểm kéo reverse nét1 → lỗi hướng/0of2; retry đúng →1of2; nét2 đúng →2of2; reset →0 lỗi; Recall DOM guidePaths=0/startMarkers=0. Console errors=[]; tab để sẵn Tô cho người dùng tự thử. Không có mutation Writing trong phiên Guest này.

Self-check: DATA-01/02 PASS; API-01 PASS; SEC-01 PASS; ARCH-06/08/09 PASS; ENG-06 PASS. Không sửa rules/schema/contracts/corpus/CSV labels hoặc gate; không commit/push. Code/test đã chuẩn bị không đồng nghĩa chất lượng nhận dạng hoặc ghi tài khoản thật đã ACCEPTED.
