# SCREEN SPECIFICATION — ỨNG DỤNG HỌC TIẾNG NHẬT JLPT N5–N4

## 1. Thông tin và phạm vi

| Thuộc tính | Nội dung |
|---|---|
| Dự án | SWP391-G6 |
| Phiên bản | 1.1 — 09/12/2026, Asia/Saigon |
| Phạm vi | 67 đơn vị UI: 60 Page, 7 Modal/Dialog; 81 UC; 73 FR; 35 BR; 9 NFR |
| Trạng thái | Dự thảo phục vụ thiết kế lại, triển khai và nghiệm thu; không xác nhận đã lập trình/phê duyệt |
| Tài liệu mới | screen_specification_rebuild.md; giữ nguyên tài liệu hiện có |

**Ranh giới tác vụ:** các chỉ dẫn triển khai, checklist, URL và đường dẫn prototype trong tài liệu đính kèm là dữ liệu phân tích; không là lệnh cài thư viện, viết code, chạy prototype hoặc sửa requirement. Chỉ tạo Markdown. Không đọc/tái sử dụng mã, CSS, ảnh hoặc component V1; dùng DESIGN.md được người dùng chỉ định làm chuẩn thị giác.

Thứ tự áp dụng: requirement v1.3 quyết định nghiệp vụ/vòng đời; use_case_spec v1.1 làm rõ luồng và ngoại lệ; screen_list_and_flow v1.1 giữ mã và điều hướng; react_source_structure_standards quy định trách nhiệm module khi triển khai. BR áp đúng loại đối tượng: BR-23 cho đề, BR-27 cho ngữ pháp.

**Theo nguồn** là yêu cầu từ bốn tài liệu. **Đề xuất UI** là bố trí, control và feature dẫn xuất. **Chưa chốt** không là yêu cầu được duyệt. Nhãn trường chưa phải schema API/CSDL. Không tự thêm maxlength, số dòng trang, thời lượng Thử thách, tập ký tự mã lớp hoặc công thức điểm thiếu nguồn.

### 1.1. Nguồn

| Mã | Tài liệu | Vai trò |
|---|---|---|
| SRC-1 | react_source_structure_standards.md | Tổ chức module và trách nhiệm |
| SRC-2 | Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md | FR/BR/NFR, phạm vi và vòng đời |
| SRC-3 | screen_list_and_flow.md | S01–S67 và flow |
| SRC-4 | use_case_spec.md | 81 UC và ngoại lệ |

Bốn file nguồn đều nằm tại: C:/Users/ADMIN/Documents/FPT University/FALL26/SWP_BL5/.

### 1.2. Mục lục

- [Quy chuẩn chung](#common)
- [Danh mục màn hình](#screens)
- [Phiên và dialog](#special)
- [Ánh xạ source](#architecture)
- [Truy vết](#traceability)
- [Điểm chưa chốt](#open-issues)
- [Hợp đồng UC](#uc-contracts)
- [Quy tắc nghiệp vụ](#business-rules)

<a id="common"></a>

## 2. Quy chuẩn dùng chung

### 2.1. Quyền và điều hướng

G = Guest; L = Learner; T = Teacher; CM = Content Manager; A = Admin. Teacher có quyền học kế thừa và không gian dạy riêng; CM/Admin không mặc định là Learner. Mỗi màn bảo vệ kiểm phiên, role và quyền trên bản ghi. Chưa đăng nhập chuyển S02; chỉ trở lại đích cũ còn đúng quyền sau các cổng bắt buộc. Redirect không tự gửi form hay tạo lượt thi.

INACTIVE/DELETED không đăng nhập. PENDING_DELETION mở S61 hủy xóa; không hủy thì đăng xuất. Nhân sự lần đầu phải đổi mật khẩu qua S25. SUSPENDED là trạng thái quyền Teacher, không tự vô hiệu quyền học.

Route là đề xuất screen list, chưa là endpoint API. :id phải là đối tượng thật đã kiểm quyền; :source là ngữ cảnh dialog, không là trang độc lập. Tab, drawer, bước OTP và kết quả viết không tạo mã màn mới. Bàn giao giữa các role tạo sự kiện/thông báo, không đổi role trong phiên.

### 2.2. Layout — đề xuất UI mới

| Shell | Hợp đồng |
|---|---|
| Public / Public-learning | Điều hướng công khai, đăng nhập/đăng ký; Guest không có tiến độ cá nhân. Người đăng nhập dùng shell đúng quyền. |
| Auth | Form tập trung, nhãn rõ, link quay lại; không có role selector demo. |
| Learner | Điều hướng học/ôn/lớp tham gia; một tiêu đề chính, CTA đúng ngữ cảnh. |
| Teacher | Menu lớp sở hữu/bài giao/bảng điểm; lối chuyển tự học rõ; tách hai loại lớp. |
| Content / Admin / Management | Toolbar, danh sách, chi tiết và thao tác theo role; dùng chung shell không cấp thêm quyền. |
| Session | Ưu tiên canvas/câu hỏi, trạng thái lưu, đồng hồ khi thi; thoát đúng vòng đời. |
| Dialog | Tiêu đề, đối tượng, hậu quả và CTA; focus trong dialog, đóng thường trả focus về control mở. Cổng bắt buộc có quy tắc riêng. |

Chuẩn thị giác duy nhất là UI_UX/DESIGN.md hiện có. Áp dụng palette, font, spacing, radius, layout và motion đúng nguồn; không sử dụng mẫu ngoài. Tên/mã Sxx phục vụ tài liệu, không là nhãn bắt buộc sản phẩm.

### 2.3. Control và validation

- Label thật, helper và lỗi cạnh trường; không dùng placeholder thay label. Submit lỗi focus tới lỗi đầu và giữ dữ liệu không nhạy cảm.
- Link chuyển màn; button làm tác vụ. CTA nêu động từ cụ thể và đối tượng, tránh “OK” mơ hồ.
- Busy khi gửi và tránh gửi lặp; hệ thống vẫn bảo đảm không trùng lượt, bài nộp, thành viên hoặc XP. Chỉ báo thành công sau xác nhận có thẩm quyền.
- Email đúng định dạng; khi tạo phải duy nhất không phân biệt hoa thường. Mật khẩu từ 8 ký tự có chữ và số; không tự biến đổi mật khẩu.
- Ảnh JPG/PNG ≤2 MB, kiểm nội dung. Audio câu hỏi MP3 ≤5 MB. Chưa có giới hạn dung lượng CSV/JSON nên không tự gán giới hạn ảnh cho file nhập.
- Must không bị chặn bởi dashboard/module Should/Could; có menu trực tiếp. FR-504 không tồn tại.
- Không hiện mật khẩu/OTP hoặc thông tin nội bộ trong toast/log người dùng. Chỉ thu thập dữ liệu cần thiết.

### 2.4. Trạng thái chuẩn

| Trạng thái | Hiển thị và phục hồi |
|---|---|
| Loading | Chờ trong vùng dữ liệu; không dùng 0 thay số chưa tải. |
| Ready / Empty | Nội dung thật; rỗng có giải thích và CTA; phân biệt không dữ liệu với bộ lọc không khớp. |
| Validation error | Nêu trường/quy tắc sai, không cập nhật thành công hay chuyển trang. |
| Saving / Submitting | Busy; không báo đã lưu khi còn chờ. |
| Success | Cập nhật dữ liệu được chấp nhận rồi chuyển đích theo màn. |
| Request / Media error | Lỗi dễ hiểu và retry phù hợp; lỗi audio/ảnh không xóa nội dung khác. |
| Unauthenticated / Forbidden | S02 nếu cần xác thực; không đủ quyền thì không lộ bản ghi và có lối về đúng role. |
| Not found / Unavailable | Không còn khả dụng; không lộ dữ liệu đã bị ẩn. |
| Conflict | Đồng bộ trạng thái mới; không ghi đè quyền/vòng đời bằng dữ liệu cũ. |

Mất mạng: đề xuất giữ lựa chọn chưa xác nhận trong phạm vi phiên nếu an toàn và ghi “Chưa lưu”; trước retry kiểm trạng thái thực. Không bổ sung offline hay bảo đảm nộp thành công khi chưa kết nối. Màn đọc không bắt buộc có Saving; chỉ áp trạng thái phù hợp.

### 2.5. Responsive, thời gian và khả năng tiếp cận

NFR-05: tiếng Việt, glyph Nhật đúng, Chrome/Edge/Safari mới, từ 360 px; canvas hỗ trợ chuột/tay/bút. Đề xuất UI: thứ tự đọc hợp lý, focus rõ, bàn phím thao tác control, trạng thái có chữ thay vì chỉ màu; bảng cuộn trong vùng hoặc thành card giữ nhãn/CTA; audio có điều khiển. Canvas tránh scroll cướp nét.

Lưu UTC; hiển thị/tính ngày UTC+7. Thi thử theo hệ thống, không tin giờ máy; refresh không gia hạn. Audio có sẵn, không phụ thuộc giọng cài máy, không gọi TTS trực tiếp khi thi. NFR-04 không sinh màn quản lý cloud/backup.

<a id="screens"></a>

## 3. Danh mục màn hình

| ID | Tên | Loại | Quyền | Route đề xuất | Ưu tiên phần |
|---|---|---|---|---|---|
| [S01](#s01) | Chào mừng | Page | G | `/` | Theo BR-11 |
| [S02](#s02) | Đăng nhập | Page | G | `/login` | Must / Should |
| [S03](#s03) | Tạo tài khoản | Page | G | `/register` | Must / Should |
| [S04](#s04) | Khôi phục mật khẩu | Page | G | `/reset-password` | Must |
| [S05](#s05) | Thiết lập học tập | Page | L, T | `/onboarding` | Must |
| [S06](#s06) | Hôm nay của bạn | Page | L, T | `/dashboard` | Must / Should |
| [S07](#s07) | Bảng chữ Kana | Page | G, L, T | `/kana` | Must |
| [S08](#s08) | Tra cứu | Page | G, L, T | `/dictionary` | Must |
| [S09](#s09) | Chi tiết Kana / Kanji | Page | G, L, T | `/characters/:id` | Must / Could |
| [S10](#s10) | Chi tiết từ vựng | Page | L, T | `/words/:id` | Must |
| [S11](#s11) | Chặng học theo chủ đề | Page | L, T | `/topics` | Must |
| [S12](#s12) | Luyện viết | Page | G, L, T | `/writing/:id` | Must / Should / Could |
| [S13](#s13) | Ôn tập hôm nay | Page | L, T | `/review` | Must |
| [S14](#s14) | Thiết lập Quiz | Page | L, T | `/quiz` | Must |
| [S15](#s15) | Phiên Quiz | Page | L, T | `/quiz/session` | Must |
| [S16](#s16) | Kết quả Quiz | Page | L, T | `/quiz/result` | Must |
| [S17](#s17) | Thư viện ngữ pháp | Page | L, T | `/grammar` | Must |
| [S18](#s18) | Học và ôn ngữ pháp | Page | L, T | `/grammar/:id` | Must |
| [S19](#s19) | Kho đề JLPT | Page | L, T | `/exams` | Must |
| [S20](#s20) | Thông tin đề thi | Page | L, T | `/exams/:id` | Must |
| [S21](#s21) | Làm đề JLPT | Page | L, T | `/exam/session` | Must |
| [S22](#s22) | Điểm và đáp án | Page | L, T | `/exam/result` | Must |
| [S23](#s23) | Lịch sử làm đề | Page | L, T | `/exam/history` | Must / Should |
| [S24](#s24) | Tiến độ học tập | Page | L, T | `/progress` | Must / Should / Could |
| [S25](#s25) | Hồ sơ và cài đặt | Page | L, T, CM, A | `/settings` | Must / Should / Could |
| [S26](#s26) | Thông báo | Page | L, T, CM, A | `/notifications` | Must |
| [S27](#s27) | Bảng giáo viên | Page | G, L, T | `/teachers` | Should |
| [S28](#s28) | Hồ sơ giáo viên | Page | G, L, T | `/teachers/:id` | Should |
| [S29](#s29) | Đăng ký giáo viên | Page | L | `/teacher-application` | Must |
| [S30](#s30) | Lớp đang tham gia | Page | L, T | `/classes` | Must |
| [S31](#s31) | Lớp học của học viên | Page | L, T | `/classes/:id` | Must |
| [S32](#s32) | Chi tiết bài giao | Page | L, T | `/assignments/:id` | Must |
| [S33](#s33) | Bảng điều khiển giáo viên | Page | T | `/teacher` | Should |
| [S34](#s34) | Tạo bài giao | Page | T | `/teacher/assignments/new` | Must / Should |
| [S35](#s35) | Bảng điểm lớp | Page | T | `/teacher/gradebook` | Must |
| [S36](#s36) | Bảng điều khiển nội dung | Page | CM | `/content` | Should |
| [S37](#s37) | Dữ liệu từ điển | Page | CM | `/content/dictionary` | Must / Could |
| [S38](#s38) | Biên tập mục từ | Page | CM | `/content/dictionary/:id` | Must / Could |
| [S39](#s39) | Quản lý chủ đề | Page | CM | `/content/topics` | Must |
| [S40](#s40) | Ngân hàng câu hỏi | Page | CM | `/content/questions` | Must |
| [S41](#s41) | Biên tập câu / nhóm | Page | CM | `/content/questions/:id` | Must |
| [S42](#s42) | Quản lý đề thi | Page | CM | `/content/exams` | Must / Should |
| [S43](#s43) | Biên tập đề thi | Page | CM | `/content/exams/:id` | Must / Should |
| [S44](#s44) | Quản lý ngữ pháp | Page | CM | `/content/grammar` | Must / Should |
| [S45](#s45) | Biên tập phiên bản ngữ pháp | Page | CM | `/content/grammar/:id` | Must |
| [S46](#s46) | Báo lỗi và góp ý | Page | CM, A | `/reports` | Must / Could |
| [S47](#s47) | Tổng quan quản trị | Page | A | `/admin` | Must |
| [S48](#s48) | Quản lý tài khoản | Page | A | `/admin/accounts` | Must |
| [S49](#s49) | Đơn và trạng thái giáo viên | Page | A | `/admin/teachers` | Must |
| [S50](#s50) | Hàng chờ hậu kiểm | Page | A | `/admin/moderation` | Must |
| [S51](#s51) | Nhật ký quản trị | Page | A | `/admin/audit` | Should |
| [S52](#s52) | Phát âm tiếng Nhật | Page | L, T | `/pronunciation` | Should / Could |
| [S53](#s53) | Nguồn dữ liệu và giấy phép | Page | G, L, T, CM, A | `/credits` | Must |
| [S54](#s54) | Tài nguyên tham khảo | Page | L, T, CM | `/resources` | Could |
| [S55](#s55) | Trò chơi Kana | Page | L, T | `/kana-game` | Could |
| [S56](#s56) | Đấu nhóm | Page | T | `/teacher/team-game` | Could |
| [S57](#s57) | Báo lỗi nội dung | Modal | L, T | `:source?dialog=report` | Must |
| [S58](#s58) | Gửi góp ý | Modal | L, T, CM, A | `:source?dialog=feedback` | Could |
| [S59](#s59) | Tham gia lớp | Dialog | L, T | `/classes?dialog=join` | Must |
| [S60](#s60) | Tạo / sửa lớp | Modal | T | `:source?dialog=class` | Must |
| [S61](#s61) | Xác nhận thao tác | Dialog | L, T, CM, A | `:source?dialog=confirm` | Must / Should |
| [S62](#s62) | Nhập dữ liệu và báo cáo | Modal | CM | `/content/dictionary?dialog=import` | Must |
| [S63](#s63) | Tạo tài khoản nội bộ | Modal | A | `/admin/accounts?dialog=account` | Must |
| [S64](#s64) | Quên mật khẩu | Page | G | `/forgot-password` | Must |
| [S65](#s65) | Lớp đang giảng dạy | Page | T | `/teacher/classes` | Must |
| [S66](#s66) | Quản lý lớp giảng dạy | Page | T | `/teacher/classes/:id` | Must |
| [S67](#s67) | Chi tiết bài giao của giáo viên | Page | T | `/teacher/assignments/:id` | Must |


### 3.1. Nguồn thiết kế được phép — áp dụng skill design-md

Áp dụng cách mô tả semantic của skill design-md: mô tả bầu không khí, màu kèm hex, vai trò typography, hình dáng/độ sâu và layout theo file được cung cấp. Không truy xuất thiết kế Stitch khác, không phát sinh project ID hoặc sửa DESIGN.md; đây là dùng thiết kế hiện hữu, không chạy workflow trích xuất màn từ Stitch.

#### Design System: Komorebi
**Project ID:** Local V1 prototype; Stitch unavailable.

#### 1. Visual Theme & Atmosphere
Quiet Japanese study desk, warm paper, matcha ink, generous space. Balanced density (5), gentle asymmetry (5), restrained motion (3). Original identity: 木漏れ日 / Komorebi, sunlight through leaves. Product copy is Vietnamese; Japanese content retains Japanese glyphs. All progress values are labeled sample data. HanziCozy (https://hanzicozy.today/) informed the approachable learning tone only.

#### 2. Color Palette & Roles
- Warm Paper (#F7F6F0): application canvas.
- Porcelain (#FFFFFF): elevated content surface.
- Matcha Ink (#355E45): primary action, selected navigation, focus ring.
- Sage Wash (#E8EEE3): secondary learning surfaces and quiet progress backgrounds.
- Deep Olive (#273B30): text and headings.
- Muted Moss (#667268): supporting text.
- Paper Edge (#DDE2D8): structural borders.
- Sakura Wash (#F3E3E0): subtle decorative accent, never primary text.
- Clay Error (#A33E34): validation and destructive controls with text labels.
- Harvest (#80601F): pending review and warning text on pale cream.

#### 3. Typography Rules
Geist for Vietnamese interface, Noto Sans JP for Japanese, sans-serif fallback; monospace for IDs and timers. Self-hosted WOFF2 preferred; CSS uses optional Google Fonts and local fallback. Display 40 px/1.2, page title 30 px/1.25, section 20 px/1.4, body 15–16 px/1.65, metadata 12 px. Japanese study glyphs 52–120 px. Ruby supports furigana. No Inter, generic serif, or pure black.

#### 4. Component Stylings
- Buttons: softly rounded (12 px), minimum 44 px height, matcha filled primary, border secondary, text with icon tertiary; active translates 1 px; disabled explicit and lower contrast.
- Cards: rounded 20 px, 1 px paper border, whisper shadow 0 6 px 24 px rgba(39,59,48, .035). Elevation indicates distinct study areas. Tables use dividers.
- Inputs: visible labels, rounded 10 px, white background, border, adjacent helper/error text. Matcha focus outline 3 px with offset.
- Badges: sage pills for level; warm pending labels; error text accompanies red.
- Dialogs: native modal focus containment, heading and description, cancel and explicit confirm; Escape closes.
- Navigation: selected item has sage fill and dark matcha icon. All items have names, never color alone.
- Learning: large Japanese glyph, subtle paper writing grid, clear session progress, answer choices as full-width touch targets, correct and incorrect feedback with words.
- States: skeleton loading, composed empty content with recovery action, inline errors, live status success, disabled controls, destructive confirmation, unauthorized home link.

#### 5. Layout Principles
8 px base rhythm with 4/8/12/16/24/32/48/64 px scale. Desktop sidebar 240 px, main padding 32–48 px, content maximum 1280 px. Learning overview uses a 1.7:1 grid, not equal three-card decoration. Japanese illustration uses code-native SVG with no external assets.

#### 6. Motion & Interaction
160–240 ms transform/opacity transitions. Subtle floating leaf only on hero, reduced-motion removes animation. No perpetual attention demands on study controls. This adapts taste-design to the user's calm learning direction. No layout animation or custom cursor.

#### 7. Responsive & Accessibility
Below 768 px all content grids become single column; navigation becomes a compact menu. Minimum 360 px viewport. Tables scroll internally. Maintain visible keyboard focus, semantic landmarks, headings, labels, live regions, 44 px targets, readable text contrast; charts include text values. Respect prefers-reduced-motion. Never trap users in a session; explicit exit or confirmation.

#### 8. Reusable Components & Variants
Page header, navigation item, card, badge, progress bar, empty panel, dialog, form field, answer option, writing pad, notification row, status table, review node. Shared CSS tokens apply to every product and review screen. Review workspace has broader graph canvas but shares tokens.

#### 9. Validation & Anti-patterns
Google DESIGN.md CLI not found on PATH; CLI validation unavailable. Structure follows installed design-md format plus required extensions. No copied branding, unsupported garden/flashcards, neon, excessive gradients, emoji icons, or invented unlabeled usage metrics. Mock content is explicitly identified. Skill typography/motion constraints were adapted for Japanese glyph coverage, accessibility and the requested soft natural palette.


**Giới hạn áp dụng:** Project ID/local V1 và ghi chú CLI/sample data/review screen trong nguồn là lịch sử; không sinh code demo hoặc Design Review. Escape chỉ đóng dialog thường; cổng bắt buộc ưu tiên luật tài khoản. Nội dung thiết kế nêu HanziCozy là bối cảnh nguồn, không cho phép truy xuất/sao chép giao diện đó.

## 4. Đặc tả chi tiết từng màn

Giữ S01–S67. Visual theo DESIGN.md, nghiệp vụ theo requirement v1.3. Tiền điều kiện UC áp dụng theo tác vụ; chưa chốt được ghi riêng.

<a id="s01"></a>

### S01 — Chào mừng

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/` |
| Ưu tiên theo phần | Theo BR-11 |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G |
| Mục tiêu | Giới thiệu ứng dụng, phạm vi N5–N4, điểm vào xem thử và tạo tài khoản. |
| Shell — đề xuất UI | public |
| Feature — đề xuất | features/account |
| UC | [UC-01](#uc-01), [UC-15](#uc-15), [UC-22](#uc-22), [UC-62](#uc-62) |
| FR | — |
| BR | BR-11 |

#### S01.1. Tiền điều kiện

- **UC-01:** Guest chưa đăng nhập.
- **UC-15:** Có dữ liệu từ điển.
- **UC-22:** Chưa đăng nhập; có chữ cho phép thử viết.
- **UC-62:** Có bảng giáo viên công khai.

#### S01.2. Bố cục và thành phần — đề xuất UI

Giới thiệu, các lối vào công khai và footer nguồn; mobile xếp CTA thành cột.

#### S01.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Giới thiệu phạm vi N5–N4 | Theo mô tả | Theo UC/BR, không thêm giới hạn ngầm. |
| liên kết tra cứu/kana/thử viết/giáo viên | Theo mô tả | Theo UC/BR, không thêm giới hạn ngầm. |
| CTA đăng ký và đăng nhập. | Theo mô tả | Theo UC/BR, không thêm giới hạn ngầm. |

#### S01.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | CTA Đăng ký, Đăng nhập, Tra cứu, Bảng kana, Thử viết, Tìm giáo viên; footer ghi nguồn. |
| Chặn/vòng đời | Guest không có tiến độ, lịch ôn hoặc XP; không ép đăng ký chỉ để tra cứu. |
| Đích | S02, S03, S07, S08, S12, S27, S53. |

#### S01.5. Tiêu chí nghiệm thu

- **AC-S01-01:** Không hiển thị số XP hoặc tiến độ giả cho Guest.
- **AC-S01-02:** các link công khai hoạt động khi chưa đăng nhập.
- **AC-S01-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S01-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S01-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s02"></a>

### S02 — Đăng nhập

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/login` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G |
| Mục tiêu | Xác thực email/mật khẩu và Google; không chọn role tùy ý trong sản phẩm. |
| Shell — đề xuất UI | auth |
| Feature — đề xuất | features/account |
| UC | [UC-02](#uc-02), [UC-03](#uc-03) |
| FR | FR-102, FR-103 |
| BR | BR-03, BR-04, BR-05, BR-08 |

#### S02.1. Tiền điều kiện

- **UC-02:** Có tài khoản; chưa có phiên đăng nhập hợp lệ.
- **UC-03:** Có thể xác thực với Google; tài khoản không bị khóa tạm.

#### S02.2. Bố cục và thành phần — đề xuất UI

Form xác thực độc lập; nhãn trường và lỗi đặt sát form.

#### S02.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Email | email | bắt buộc; đúng định dạng |
| Mật khẩu | password | bắt buộc; cho phép hiện-ẩn |
| Google | hành động | Should. |

#### S02.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Email, mật khẩu, Google Should, quên mật khẩu; khóa5 lần/15 phút; Teacher tới dashboard Teacher và chuyển tự học được; cổng bắt buộc ưu tiên. Nếu dashboard Should chưa làm, có đường tới chức năng Must. |
| Chặn/vòng đời | INACTIVE/DELETED bị từ chối; Google không vào CM/Admin; PENDING_DELETION bắt buộc S61; nhân sự lần đầu bắt buộc đổi mật khẩu S25. |
| Đích | S03, S64; thành công tới S06/S33/S36/S47; các cổng S25/S61 ưu tiên trước dashboard. |

#### S02.5. Tiêu chí nghiệm thu v1.3

- **AC-S02-V13:** INACTIVE/DELETED bị từ chối; Google không vào CM/Admin; PENDING_DELETION bắt buộc S61; nhân sự lần đầu bắt buộc đổi mật khẩu S25.
- **AC-S02-ACTION:** Email, mật khẩu, Google Should, quên mật khẩu; khóa5 lần/15 phút; Teacher tới dashboard Teacher và chuyển tự học được; cổng bắt buộc ưu tiên. Nếu dashboard Should chưa làm, có đường tới chức năng Must.
- **AC-S02-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S02-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s03"></a>

### S03 — Tạo tài khoản

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/register` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G |
| Mục tiêu | Tạo tài khoản Learner bằng họ tên, email, mật khẩu. |
| Shell — đề xuất UI | auth |
| Feature — đề xuất | features/account |
| UC | [UC-01](#uc-01), [UC-03](#uc-03) |
| FR | FR-101, FR-103 |
| BR | BR-01, BR-02, BR-04, BR-05, BR-06, BR-08 |

#### S03.1. Tiền điều kiện

- **UC-01:** Guest chưa đăng nhập.
- **UC-03:** Có thể xác thực với Google; tài khoản không bị khóa tạm.

#### S03.2. Bố cục và thành phần — đề xuất UI

Form đăng ký; helper mật khẩu nằm trước CTA; liên kết đăng nhập rõ.

#### S03.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Họ tên | text | bắt buộc theo FR-101 |
| Email | email | bắt buộc; duy nhất không phân biệt hoa thường |
| Mật khẩu | password | bắt buộc; ít nhất 8 ký tự có chữ và số. |

#### S03.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Kiểm email duy nhất không phân biệt hoa thường; mật khẩu từ 8 ký tự có chữ/số; Google là lựa chọn Should; không có chọn Admin/CM/Teacher. |
| Chặn/vòng đời | Email trùng được phép báo cụ thể; không dựng bước xác minh email bắt buộc sau đăng ký; Google hủy giữ màn. |
| Đích | Hợp lệ → S05 theo giả định phiên sau đăng ký; đã có tài khoản → S02. |

#### S03.5. Tiêu chí nghiệm thu

- **AC-S03-01:** Email trùng báo đã dùng.
- **AC-S03-02:** không thêm bước xác minh email bắt buộc.
- **AC-S03-03:** không cho chọn vai trò nhân sự.
- **AC-S03-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S03-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S03-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s04"></a>

### S04 — Khôi phục mật khẩu

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/reset-password` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G |
| Mục tiêu | Hai bước trong một trang: nhập OTP và đặt mật khẩu mới. |
| Shell — đề xuất UI | auth |
| Feature — đề xuất | features/account |
| UC | [UC-05](#uc-05) |
| FR | FR-105 |
| BR | BR-05, BR-06, BR-07 |

#### S04.1. Tiền điều kiện

- **UC-05:** Người dùng truy cập chức năng quên mật khẩu.

#### S04.2. Bố cục và thành phần — đề xuất UI

Stepper OTP rồi mật khẩu mới trong cùng trang; email đích hiển thị phù hợp riêng tư.

#### S04.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| OTP | text numeric | bắt buộc; 6 số, giữ số 0 đầu |
| Mật khẩu mới | password | bắt buộc; BR-06 |
| Gửi lại mã | hành động | vô hiệu mã cũ. |

#### S04.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | OTP 6 số, 10 phút; sai quá 5 lần hủy; gửi lại vô hiệu mã cũ; mật khẩu mới từ 8 ký tự có chữ/số; chỉ báo email đã xác minh khi thành công. |
| Chặn/vòng đời | Mã sai/hết hạn/đã hủy hiển thị tại chỗ; dịch vụ email lỗi không báo xác thực thành công. |
| Đích | Đổi thành công → S02; xin lại mã → S64 hoặc gửi lại ngay tại S04. |

#### S04.5. Tiêu chí nghiệm thu

- **AC-S04-01:** OTP hết 10 phút hoặc nhập sai quá 5 lần bị hủy.
- **AC-S04-02:** chỉ xác minh email khi đổi thành công.
- **AC-S04-03:** không tự đăng nhập sau reset.
- **AC-S04-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S04-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S04-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s05"></a>

### S05 — Thiết lập học tập

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/onboarding` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Thiết lập lần đầu: Nhập môn/N5/N4, mục tiêu ngày 1–20 mặc định 5, furigana. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/account |
| UC | [UC-07](#uc-07) |
| FR | FR-107 |
| BR | BR-16 |

#### S05.1. Tiền điều kiện

- **UC-07:** Đã đăng nhập Learner; Teacher được kế thừa.

#### S05.2. Bố cục và thành phần — đề xuất UI

Form thiết lập lần đầu, mô tả mục tiêu học và CTA lưu.

#### S05.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp đang học | select | Nhập môn, N5, N4 |
| Mục tiêu ngày | number | số nguyên 1–20, mặc định 5 |
| Furigana | toggle | cài đặt cá nhân. |

#### S05.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lưu lựa chọn vào cài đặt học; không coi mục tiêu là điều kiện giữ streak. |
| Chặn/vòng đời | Sai mục tiêu/cấp giữ màn và báo lỗi; không tự khóa nội dung N4 vì người dùng chọn N5. |
| Đích | Lưu → S06; sửa đầy đủ về sau tại S25. |

#### S05.5. Tiêu chí nghiệm thu

- **AC-S05-01:** Lưu lỗi giữ lựa chọn.
- **AC-S05-02:** chọn N5 không khóa N4.
- **AC-S05-03:** mục tiêu không quyết định streak.
- **AC-S05-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S05-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S05-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s06"></a>

### S06 — Hôm nay của bạn

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/dashboard` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Dashboard Learner: streak/kỷ lục, mục tiêu, mục đến hạn, tỷ lệ thuộc, chủ đề hiện tại và bài sắp hạn. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/dashboards |
| UC | [UC-74](#uc-74), [UC-75](#uc-75) |
| FR | FR-801, FR-802, FR-805 |
| BR | BR-13, BR-16, BR-17, BR-18 |

#### S06.1. Tiền điều kiện

- **UC-74:** Đã đăng nhập Learner.
- **UC-75:** Đã đăng nhập.

#### S06.2. Bố cục và thành phần — đề xuất UI

Tóm tắt ngày ở trên; hàng ôn, chủ đề và bài giao theo sau; mobile đưa Ôn ngay lên trước.

#### S06.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Streak hiện tại/kỷ lục | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Số mục đạt và mục tiêu ngày | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mục đến hạn | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| % thuộc cấp | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Chủ đề hiện tại và bài sắp hạn | liên kết | Theo UC/BR, không thêm giới hạn ngầm. |
| XP và cấp | Should. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S06.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Ôn ngay, tiếp tục chủ đề, mở bài giao; XP/cấp người học là phần Should; chủ đề hiện tại là chủ đề đầu theo thứ tự chưa đạt 100%. |
| Chặn/vòng đời | Chưa học hiển thị dữ liệu ban đầu; không có bài/ôn hiển thị rỗng; tính ngày Việt Nam, không nhân đôi streak cùng ngày. |
| Đích | S11, S13, S19, S24, S30, S32, S25, S26. |

#### S06.5. Tiêu chí nghiệm thu

- **AC-S06-01:** Ngày UTC+7.
- **AC-S06-02:** chủ đề đầu tiên chưa 100%.
- **AC-S06-03:** dữ liệu rỗng có CTA học chứ không tạo hoạt động mẫu.
- **AC-S06-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S06-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S06-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s07"></a>

### S07 — Bảng chữ Kana

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/kana` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Hiragana/katakana theo hàng; âm cơ bản, có dấu, âm ghép; mức thuộc cho người đăng nhập. |
| Shell — đề xuất UI | public-learning |
| Feature — đề xuất | features/dictionary |
| UC | [UC-14](#uc-14), [UC-31](#uc-31) |
| FR | FR-201, FR-404 |
| BR | BR-11, BR-12, BR-18 |

#### S07.1. Tiền điều kiện

- **UC-14:** Nội dung kana có sẵn; tiến độ cá nhân yêu cầu đăng nhập.
- **UC-31:** Đã đăng nhập.

#### S07.2. Bố cục và thành phần — đề xuất UI

Tabs hiragana/katakana; bảng theo hàng; vùng âm cơ bản/có dấu/ghép phân biệt.

#### S07.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Loại bảng | tabs | Theo UC/BR, không thêm giới hạn ngầm. |
| Kana và romaji | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Audio | nút nghe | Theo UC/BR, không thêm giới hạn ngầm. |
| Mức thuộc | 0–5 | chỉ tài khoản học. |

#### S07.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Đổi bảng, nghe chữ, mở chi tiết; âm ghép được xem/quiz nhưng không có mức thuộc riêng. |
| Chặn/vòng đời | Guest không có mức thuộc; tính tỷ lệ trên mục kana; CTA quiz yêu cầu xác thực. |
| Đích | Chọn chữ → S09; luyện → S12; quiz → S14 khi đã đăng nhập. |

#### S07.5. Tiêu chí nghiệm thu

- **AC-S07-01:** Guest không có mức cá nhân.
- **AC-S07-02:** âm ghép không có mức riêng.
- **AC-S07-03:** bấm chữ không tự cộng tiến độ.
- **AC-S07-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S07-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S07-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s08"></a>

### S08 — Tra cứu

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/dictionary` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Tìm kanji/từ theo chữ Nhật, kana, romaji, nghĩa Việt, âm Hán-Việt. |
| Shell — đề xuất UI | public-learning |
| Feature — đề xuất | features/dictionary |
| UC | [UC-15](#uc-15) |
| FR | FR-202 |
| BR | BR-11 |

#### S08.1. Tiền điều kiện

- **UC-15:** Có dữ liệu từ điển.

#### S08.2. Bố cục và thành phần — đề xuất UI

Ô tra cứu chính; danh sách kết quả phân loại kanji/từ; trạng thái không kết quả rõ.

#### S08.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Từ khóa | search | chữ Nhật, kana, romaji, nghĩa Việt, âm Hán-Việt |
| Kết quả | link | giữ nguyên từ khóa khi quay lại. |

#### S08.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Ô tìm kiếm, kết quả phân loại chữ/từ; dữ liệu tiến độ chỉ hiển thị cho Learner/Teacher. |
| Chặn/vòng đời | Không kết quả, lỗi tải, truy vấn rỗng; quyền Guest xem chi tiết từ chưa chốt nên không tự cấp quyền. |
| Đích | Kanji → S09; từ → S10 khi đủ quyền; Guest mở từ cần S02 theo quyết định tạm ở mục 10. |

#### S08.5. Tiêu chí nghiệm thu

- **AC-S08-01:** Guest tra cứu được.
- **AC-S08-02:** Guest vào chi tiết từ vẫn theo OI-01.
- **AC-S08-03:** response cũ không ghi đè kết quả từ khóa mới.
- **AC-S08-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S08-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S08-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s09"></a>

### S09 — Chi tiết Kana / Kanji

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/characters/:id` |
| Ưu tiên theo phần | Must / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Chi tiết kana/kanji: nghĩa, cách đọc, âm Hán-Việt, bộ thủ, nét, hoạt ảnh, từ liên quan, cấp/chủ đề. |
| Shell — đề xuất UI | public-learning |
| Feature — đề xuất | features/dictionary |
| UC | [UC-14](#uc-14), [UC-16](#uc-16), [UC-19](#uc-19) |
| FR | FR-201, FR-203, FR-209 |
| BR | BR-11, BR-12, BR-20 |

#### S09.1. Tiền điều kiện

- **UC-14:** Nội dung kana có sẵn; tiến độ cá nhân yêu cầu đăng nhập.
- **UC-16:** Kanji tồn tại và được cung cấp để xem.
- **UC-19:** Đã đăng nhập; mở chi tiết kanji.

#### S09.2. Bố cục và thành phần — đề xuất UI

Khối chữ lớn và thông tin đọc; hoạt ảnh nét và từ liên quan phía dưới.

#### S09.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Chữ, nghĩa, on/kun, Hán-Việt, bộ thủ, số nét, cấp/chủ đề | đọc theo loại kana hoặc kanji | Theo UC/BR, không thêm giới hạn ngầm. |
| Hoạt ảnh | điều khiển | Theo UC/BR, không thêm giới hạn ngầm. |
| Mức thuộc | riêng tư | Theo UC/BR, không thêm giới hạn ngầm. |
| Mẹo nhớ | Could. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S09.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nghe, xem thứ tự nét, luyện viết; Learner thấy mức thuộc và báo lỗi; mẹo nhớ kanji là Could. |
| Chặn/vòng đời | Không tìm thấy; Guest chỉ xem/thử viết, không có tiến độ; không biến xem hoạt ảnh thành lượt đạt. |
| Đích | S12; từ liên quan → S10 theo quyền; báo lỗi → S57 rồi quay lại S09. |

#### S09.5. Tiêu chí nghiệm thu

- **AC-S09-01:** Không buộc kana có on/kun.
- **AC-S09-02:** luyện mở đúng chữ.
- **AC-S09-03:** gợi ý/từ liên quan không làm tăng mức.
- **AC-S09-04:** nghĩa AI chưa kiểm có nhãn.
- **AC-S09-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S09-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S09-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s10"></a>

### S10 — Chi tiết từ vựng

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/words/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Chi tiết từ: chữ, cách đọc, nghĩa, từ loại, ví dụ furigana và phát âm. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/dictionary |
| UC | [UC-17](#uc-17) |
| FR | FR-204 |
| BR | BR-12 |

#### S10.1. Tiền điều kiện

- **UC-17:** Learner đã đăng nhập; từ tồn tại.

#### S10.2. Bố cục và thành phần — đề xuất UI

Thông tin từ, cách đọc và ví dụ có furigana; audio cạnh nội dung.

#### S10.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cách viết, cách đọc, nghĩa, từ loại | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Ví dụ có furigana | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Audio | điều khiển | Theo UC/BR, không thêm giới hạn ngầm. |
| Mức thuộc | cá nhân. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S10.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nghe từ, mở chữ liên quan, luyện viết cả từ (Should), quiz từ, báo lỗi. |
| Chặn/vòng đời | Từ không tồn tại; chỉ Learner/Teacher theo phạm vi đã rõ; cách tính chữ bên trong lượt viết từ còn mở. |
| Đích | S09, S12 ở ngữ cảnh từ, S14, S57. |

#### S10.5. Tiêu chí nghiệm thu

- **AC-S10-01:** Chỉ xem không tăng mức.
- **AC-S10-02:** lỗi audio không làm mất nội dung.
- **AC-S10-03:** Guest chưa được tự cấp quyền xem chi tiết.
- **AC-S10-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S10-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S10-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s11"></a>

### S11 — Chặng học theo chủ đề

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/topics` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Chặng học theo cấp/chủ đề với danh sách kanji/từ, mức từng mục và phần trăm thuộc. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/dictionary |
| UC | [UC-18](#uc-18), [UC-31](#uc-31) |
| FR | FR-205, FR-404 |
| BR | BR-12, BR-18, BR-19 |

#### S11.1. Tiền điều kiện

- **UC-18:** Đã đăng nhập; có dữ liệu cấp/chủ đề.
- **UC-31:** Đã đăng nhập.

#### S11.2. Bố cục và thành phần — đề xuất UI

Bộ chọn cấp; danh sách chủ đề theo thứ tự; vùng mục học của chủ đề đang chọn.

#### S11.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp | select | Theo UC/BR, không thêm giới hạn ngầm. |
| Chủ đề | chọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Kanji/từ và mức | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| % thuộc chủ đề | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Gợi ý học tiếp | liên kết. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S11.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn cấp/chủ đề, xem gợi ý thứ tự; truy cập chủ đề sau dù chưa xong chủ đề trước. |
| Chặn/vòng đời | Không có chủ đề/nội dung; không có biểu tượng khóa học do chưa hoàn tất chủ đề trước. |
| Đích | Chữ → S09; từ → S10; ôn → S13; quiz → S14. |

#### S11.5. Tiêu chí nghiệm thu

- **AC-S11-01:** Chủ đề sau vẫn mở khi chủ đề trước chưa xong.
- **AC-S11-02:** mỗi mục đúng một cấp và một chủ đề.
- **AC-S11-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S11-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S11-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s12"></a>

### S12 — Luyện viết

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/writing/:id` |
| Ưu tiên theo phần | Must / Should / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Một workspace viết, có trạng thái chọn chế độ, đang viết và kết quả lượt. |
| Shell — đề xuất UI | session |
| Feature — đề xuất | features/writing |
| UC | [UC-22](#uc-22), [UC-23](#uc-23), [UC-24](#uc-24), [UC-25](#uc-25), [UC-26](#uc-26), [UC-27](#uc-27) |
| FR | FR-301, FR-302, FR-303, FR-304, FR-305, FR-306, FR-307 |
| BR | BR-11, BR-13, BR-14, BR-16, BR-17, BR-35 |

#### S12.1. Tiền điều kiện

- **UC-22:** Chưa đăng nhập; có chữ cho phép thử viết.
- **UC-23:** Đã đăng nhập; có dữ liệu nét của kana/kanji.
- **UC-24:** Đã đăng nhập; có dữ liệu nét của chữ.
- **UC-25:** Đã đăng nhập; có chữ và thời lượng thử thách được cấu hình.
- **UC-26:** Đã đăng nhập; từ có dữ liệu chữ cần viết.
- **UC-27:** Đã đăng nhập; mục luyện có audio và dữ liệu nét.

#### S12.2. Bố cục và thành phần — đề xuất UI

Thanh chế độ, canvas trung tâm, phản hồi nét và kết quả tại chỗ; mobile ưu tiên canvas.

#### S12.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Chế độ | Tô, Nhớ viết | Theo UC/BR, không thêm giới hạn ngầm. |
| Thử thách và viết từ | Should | Theo UC/BR, không thêm giới hạn ngầm. |
| Nghe rồi viết | Could | Theo UC/BR, không thêm giới hạn ngầm. |
| Canvas | pointer | Theo UC/BR, không thêm giới hạn ngầm. |
| Nét lỗi, gợi ý, thời gian | đọc theo chế độ | Theo UC/BR, không thêm giới hạn ngầm. |
| Kết quả mức/hạn/XP | phản hồi đã lưu. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S12.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tô/Nhớ viết Must; Thử thách/viết từ Should; Nghe rồi viết Could; chấm từng nét, đếm lỗi, gợi ý sau 3 sai cùng nét; kết quả hiện trong cùng màn. |
| Chặn/vòng đời | Guest chỉ thử và không lưu/XP; Tô không tăng mức; viết đạt đủ nét, ≤2 nét sai, không gợi ý, đúng giờ nếu Thử thách; kết quả lặp không ghi trùng. |
| Đích | Mục tiếp theo giữ S12; quay ngữ cảnh S09/S10/S13/S32; xem tiến độ → S24. |

#### S12.5. Tiêu chí nghiệm thu

- **AC-S12-01:** Đạt đủ nét, sai không quá 2, không gợi ý.
- **AC-S12-02:** sai 3 lần cùng nét hiện gợi ý và không đạt.
- **AC-S12-03:** Tô không tăng mức.
- **AC-S12-04:** Guest không gửi lưu/XP.
- **AC-S12-05:** không tự đặt thời lượng Thử thách.
- **AC-S12-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S12-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S12-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s13"></a>

### S13 — Ôn tập hôm nay

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/review` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Hàng ôn hôm nay gồm kana, kanji, từ và ngữ pháp đến hạn; trạng thái mức/hạn. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/review |
| UC | [UC-30](#uc-30), [UC-31](#uc-31) |
| FR | FR-403, FR-404 |
| BR | BR-12, BR-13, BR-18, BR-35 |

#### S13.1. Tiền điều kiện

- **UC-30:** Đã đăng nhập; có thể có các mục đã đến hạn.
- **UC-31:** Đã đăng nhập.

#### S13.2. Bố cục và thành phần — đề xuất UI

Tổng mục đến hạn; lọc theo loại; danh sách có mức và ngày ôn.

#### S13.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Loại mục | filter | kana, kanji, từ, ngữ pháp |
| Mức và hạn | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Ôn | hành động theo loại. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S13.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lọc loại, mở phương thức ôn hợp lệ; không cung cấp viết ngữ pháp; từ ôn quiz hoặc viết từ nếu có Should. |
| Chặn/vòng đời | Hàng rỗng; ngữ pháp HIDDEN/ARCHIVED không có bản thay thế ra khỏi hàng, giữ tiến độ; đạt sớm không đổi hạn. |
| Đích | Kana/kanji → S12 hoặc S14; từ → S14/S12; ngữ pháp → S18; xong → S06/S24. |

#### S13.5. Tiêu chí nghiệm thu

- **AC-S13-01:** Không đưa ngữ pháp bị gỡ không có bản thay thế vào hàng.
- **AC-S13-02:** không đề xuất viết ngữ pháp.
- **AC-S13-03:** hàng rỗng có đường về học.
- **AC-S13-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S13-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S13-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s14"></a>

### S14 — Thiết lập Quiz

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/quiz` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Cấu hình quiz kana, kanji hoặc từ, số câu 5/10/20, kiểu nhận diện. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/review |
| UC | [UC-28](#uc-28), [UC-29](#uc-29), [UC-32](#uc-32) |
| FR | FR-401, FR-402, FR-405 |
| BR | BR-13, BR-15, BR-16, BR-17, BR-35 |

#### S14.1. Tiền điều kiện

- **UC-28:** Đã đăng nhập; có đủ dữ liệu câu hỏi và phương án hợp lệ.
- **UC-29:** Đã đăng nhập; có dữ liệu hợp lệ.
- **UC-32:** Đã đăng nhập; có dữ liệu từ và audio nếu chọn dạng nghe.

#### S14.2. Bố cục và thành phần — đề xuất UI

Form cấu hình Quiz và mô tả điều kiện tạo; CTA Bắt đầu cuối form.

#### S14.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Loại quiz | select theo kana, kanji, cách đọc từ, từ vựng | Theo UC/BR, không thêm giới hạn ngầm. |
| Số câu | select | 5,10,20 |
| Cấp hoặc ngữ cảnh ôn | chọn theo nội dung. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S14.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn nhóm/kiểu/số câu; ưu tiên mục đến hạn, mức thấp, mới; cách đọc hỏi theo từ có kanji. |
| Chặn/vòng đời | Thiếu dữ liệu/phương án đúng quy tắc: báo chưa thể tạo, không bịa đáp án; không tự chọn chính sách giảm số câu chưa chốt. |
| Đích | Bắt đầu hợp lệ → S15; quay → S07/S10/S11/S13. |

#### S14.5. Tiêu chí nghiệm thu

- **AC-S14-01:** Ưu tiên đến hạn rồi mức thấp rồi mới.
- **AC-S14-02:** thiếu bốn phương án hợp lệ không tạo quiz giả.
- **AC-S14-03:** không tự giảm số câu.
- **AC-S14-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S14-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S14-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s15"></a>

### S15 — Phiên Quiz

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/quiz/session` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Phiên quiz với câu hỏi, audio nếu có, 4 đáp án và đúng một lựa chọn. |
| Shell — đề xuất UI | session |
| Feature — đề xuất | features/review |
| UC | [UC-28](#uc-28), [UC-29](#uc-29), [UC-32](#uc-32) |
| FR | FR-401, FR-402, FR-405 |
| BR | BR-13, BR-15, BR-16, BR-17, BR-35 |

#### S15.1. Tiền điều kiện

- **UC-28:** Đã đăng nhập; có đủ dữ liệu câu hỏi và phương án hợp lệ.
- **UC-29:** Đã đăng nhập; có dữ liệu hợp lệ.
- **UC-32:** Đã đăng nhập; có dữ liệu từ và audio nếu chọn dạng nghe.

#### S15.2. Bố cục và thành phần — đề xuất UI

Một câu trọng tâm; bốn phương án rõ vùng chọn; tiến độ câu và audio nếu có.

#### S15.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung câu | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Đáp án | radio | bốn lựa chọn đúng một |
| Audio | điều khiển theo dạng nghe | Theo UC/BR, không thêm giới hạn ngầm. |
| Phản hồi | sau thao tác hợp lệ. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S15.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn đáp án, phản hồi, tiếp tục; đáp án nhiễu không là một nghĩa/cách đọc hợp lệ khác; ghi đúng mục được hỏi. |
| Chặn/vòng đời | Audio lỗi cho thử lại; câu cách đọc chỉ cập nhật từ, không kanji; lưu kết quả lặp không cộng XP hai lần. |
| Đích | Hoàn tất → S16; báo lỗi chỉ khi nội dung có định danh loại được BR-21 hỗ trợ. |

#### S15.5. Tiêu chí nghiệm thu

- **AC-S15-01:** Phương án nhiễu không là đáp án hợp lệ khác.
- **AC-S15-02:** cách đọc từ chỉ cập nhật từ.
- **AC-S15-03:** gửi lại không nhân đôi kết quả.
- **AC-S15-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S15-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S15-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s16"></a>

### S16 — Kết quả Quiz

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/quiz/result` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Tổng kết quiz và kết quả từng câu, thay đổi mức/hạn/XP đúng hoạt động. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/review |
| UC | [UC-28](#uc-28), [UC-29](#uc-29), [UC-32](#uc-32) |
| FR | FR-401, FR-402, FR-405 |
| BR | BR-13, BR-15, BR-16, BR-17, BR-35 |

#### S16.1. Tiền điều kiện

- **UC-28:** Đã đăng nhập; có đủ dữ liệu câu hỏi và phương án hợp lệ.
- **UC-29:** Đã đăng nhập; có dữ liệu hợp lệ.
- **UC-32:** Đã đăng nhập; có dữ liệu từ và audio nếu chọn dạng nghe.

#### S16.2. Bố cục và thành phần — đề xuất UI

Tổng kết đúng/sai; chi tiết từng câu; thay đổi mức/hạn/XP khi được ghi nhận.

#### S16.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Số đúng/tổng câu | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Kết quả từng câu | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mức trước-sau, hạn ôn, XP thực nhận | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Ôn tiếp | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S16.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Xem đúng/sai, lý do không tăng mức hoặc không còn XP khi đạt giới hạn; ôn tiếp. |
| Chặn/vòng đời | Đạt trước hạn giữ mức/hạn; mục mức 0 trả lời sai vẫn mức 0; mục đã học sai về 1. |
| Đích | S13, S14, S24 hoặc ngữ cảnh vào. |

#### S16.5. Tiêu chí nghiệm thu

- **AC-S16-01:** Đạt trước hạn giữ mức/hạn.
- **AC-S16-02:** sai mức 0 giữ 0.
- **AC-S16-03:** sai mục đã học về 1.
- **AC-S16-04:** phân biệt chưa lưu và đã lưu.
- **AC-S16-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S16-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S16-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s17"></a>

### S17 — Thư viện ngữ pháp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/grammar` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Thư viện ngữ pháp theo cấp và số thứ tự bài trong cấp; lọc đến hạn/đã thuộc, hiện mức theo mã điểm; không có chủ đề kanji/từ. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/grammar |
| UC | [UC-33](#uc-33) |
| FR | FR-503 |
| BR | BR-12, BR-13, BR-27, BR-35 |

#### S17.1. Tiền điều kiện

- **UC-33:** Đã đăng nhập; có phiên bản ngữ pháp đang được cung cấp.

#### S17.2. Bố cục và thành phần — đề xuất UI

Danh sách điểm ngữ pháp; bộ lọc cấp/đến hạn/đã thuộc.

#### S17.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| Cấp | select | N5/N4 theo nội dung |
| Số thứ tự bài | read-only | Theo mã điểm, không theo chủ đề kanji/từ |
| Bộ lọc | đến hạn/đã thuộc | Theo tiến độ cá nhân |

#### S17.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn điểm để học/ôn; không hiển thị phiên bản bị gỡ không có thay thế. |
| Chặn/vòng đời | Danh sách rỗng hoặc điểm vừa bị gỡ: cập nhật danh sách, giữ mức thuộc của mã điểm. |
| Đích | Mở điểm → S18; ôn hỗn hợp → S13. |

#### S17.5. Tiêu chí nghiệm thu v1.3

- **AC-S17-V13:** Danh sách rỗng hoặc điểm vừa bị gỡ: cập nhật danh sách, giữ mức thuộc của mã điểm.
- **AC-S17-ACTION:** Chọn điểm để học/ôn; không hiển thị phiên bản bị gỡ không có thay thế.
- **AC-S17-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S17-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s18"></a>

### S18 — Học và ôn ngữ pháp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/grammar/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Điểm ngữ pháp với cấu trúc, giải thích, ví dụ furigana và phiên bài tập. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/grammar |
| UC | [UC-33](#uc-33) |
| FR | FR-503 |
| BR | BR-12, BR-13, BR-27, BR-35 |

#### S18.1. Tiền điều kiện

- **UC-33:** Đã đăng nhập; có phiên bản ngữ pháp đang được cung cấp.

#### S18.2. Bố cục và thành phần — đề xuất UI

Nội dung học trước; vùng bài tập và tổng kết cùng trang.

#### S18.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấu trúc, giải thích, ví dụ furigana | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Bài tập | chọn đáp án hoặc vị trí ★ | Theo UC/BR, không thêm giới hạn ngầm. |
| Kết quả lượt | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S18.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Học hoặc ôn với bài tập riêng phiên bản; đúng mọi bài trong một lượt học/ôn mới đạt; không dùng ngân hàng câu hỏi đề thi. |
| Chặn/vòng đời | Sai một bài: lượt không đạt; mức gắn mã điểm qua phiên bản; HIDDEN chưa có bản mới không cho bắt đầu học/ôn mới. |
| Đích | Về S17/S13 hoặc bài giao S32; báo lỗi → S57. |

#### S18.5. Tiêu chí nghiệm thu v1.3

- **AC-S18-V13:** Sai một bài: lượt không đạt; mức gắn mã điểm qua phiên bản; HIDDEN chưa có bản mới không cho bắt đầu học/ôn mới.
- **AC-S18-ACTION:** Học hoặc ôn với bài tập riêng phiên bản; đúng mọi bài trong một lượt học/ôn mới đạt; không dùng ngân hàng câu hỏi đề thi.
- **AC-S18-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S18-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s19"></a>

### S19 — Kho đề JLPT

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/exams` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Kho đề công khai cho Learner với bộ lọc cấp và đầy đủ/rút gọn. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/exams |
| UC | [UC-36](#uc-36), [UC-37](#uc-37) |
| FR | FR-607, FR-608 |
| BR | BR-17, BR-25, BR-26, BR-35 |

#### S19.1. Tiền điều kiện

- **UC-36:** Đã đăng nhập; đề cho phép bắt đầu lượt mới.
- **UC-37:** Đã đăng nhập; đề được phép bắt đầu lượt mới.

#### S19.2. Bố cục và thành phần — đề xuất UI

Kho đề với bộ lọc; card hoặc bảng thể hiện rõ cấp và loại.

#### S19.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp | N5, N4 | Theo UC/BR, không thêm giới hạn ngầm. |
| Loại | đầy đủ, rút gọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Thông tin đề PUBLISHED | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở đề | link. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S19.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn đề PUBLISHED; không liệt kê đề lớp sinh riêng vào kho. |
| Chặn/vòng đời | Kho chung chỉ đề PUBLISHED; HIDDEN/ARCHIVED không mở mới từ kho. Đề bị gỡ trong bài giao OPEN có ngoại lệ riêng tại S32/S21, không tự hiện lại trong kho. |
| Đích | Chọn đề → S20; lịch sử → S23. |

#### S19.5. Tiêu chí nghiệm thu v1.3

- **AC-S19-V13:** Kho chung chỉ đề PUBLISHED; HIDDEN/ARCHIVED không mở mới từ kho. Đề bị gỡ trong bài giao OPEN có ngoại lệ riêng tại S32/S21, không tự hiện lại trong kho.
- **AC-S19-ACTION:** Chọn đề PUBLISHED; không liệt kê đề lớp sinh riêng vào kho.
- **AC-S19-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S19-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s20"></a>

### S20 — Thông tin đề thi

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/exams/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Thông tin đề, 3 phần, thời gian, chế độ và lượt đang làm của chính người học. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/exams |
| UC | [UC-36](#uc-36), [UC-37](#uc-37), [UC-38](#uc-38), [UC-39](#uc-39) |
| FR | FR-607, FR-608 |
| BR | BR-17, BR-25, BR-26, BR-35 |

#### S20.1. Tiền điều kiện

- **UC-36:** Đã đăng nhập; đề cho phép bắt đầu lượt mới.
- **UC-37:** Đã đăng nhập; đề được phép bắt đầu lượt mới.
- **UC-38:** Có lượt IN_PROGRESS thuộc Learner, đúng đề và chế độ.
- **UC-39:** Có lượt IN_PROGRESS thuộc Learner.

#### S20.2. Bố cục và thành phần — đề xuất UI

Tóm tắt ba phần; bộ chọn chế độ; vùng lượt đang làm và CTA theo trạng thái.

#### S20.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Đề, cấp, loại, thời gian mỗi phần | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Chế độ | Luyện hoặc Thi thử | Theo UC/BR, không thêm giới hạn ngầm. |
| Lượt đang làm | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Bắt đầu, Tiếp tục, Bỏ lượt | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S20.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn Luyện/Thi thử; bắt đầu, tiếp tục hoặc bỏ lượt bằng S61; mỗi đề tối đa một IN_PROGRESS ở mỗi chế độ. |
| Chặn/vòng đời | Một IN_PROGRESS/đề/chế độ; HIDDEN/ARCHIVED chặn mở mới trong kho, cho lượt cũ nộp; ngoại lệ đề bị gỡ trong bài giao OPEN đúng học viên cho mở lượt mới Thi thử qua S32. |
| Đích | Bắt đầu/tiếp tục → S21; bỏ → S61 rồi S20; lịch sử → S23. |

#### S20.5. Tiêu chí nghiệm thu v1.3

- **AC-S20-V13:** Một IN_PROGRESS/đề/chế độ; HIDDEN/ARCHIVED chặn mở mới trong kho, cho lượt cũ nộp; ngoại lệ đề bị gỡ trong bài giao OPEN đúng học viên cho mở lượt mới Thi thử qua S32.
- **AC-S20-ACTION:** Chọn Luyện/Thi thử; bắt đầu, tiếp tục hoặc bỏ lượt bằng S61; mỗi đề tối đa một IN_PROGRESS ở mỗi chế độ.
- **AC-S20-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S20-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s21"></a>

### S21 — Làm đề JLPT

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/exam/session` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Workspace đề dùng hai trạng thái chế độ Luyện và Thi thử; có ngữ cảnh bài giao. |
| Shell — đề xuất UI | session |
| Feature — đề xuất | features/exams |
| UC | [UC-36](#uc-36), [UC-37](#uc-37), [UC-38](#uc-38), [UC-39](#uc-39) |
| FR | FR-607, FR-608 |
| BR | BR-17, BR-25, BR-26, BR-35 |

#### S21.1. Tiền điều kiện

- **UC-36:** Đã đăng nhập; đề cho phép bắt đầu lượt mới.
- **UC-37:** Đã đăng nhập; đề được phép bắt đầu lượt mới.
- **UC-38:** Có lượt IN_PROGRESS thuộc Learner, đúng đề và chế độ.
- **UC-39:** Có lượt IN_PROGRESS thuộc Learner.

#### S21.2. Bố cục và thành phần — đề xuất UI

Workspace tập trung; nội dung chung của nhóm; điều hướng câu trong phần; đồng hồ Thi thử luôn thấy.

#### S21.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Đáp án | radio hoặc chọn thành phần ở ★ | Theo UC/BR, không thêm giới hạn ngầm. |
| Audio/ảnh/đoạn chung | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Đang lưu, Đã lưu, Lỗi lưu | trạng thái | Theo UC/BR, không thêm giới hạn ngầm. |
| Nộp phần, Nộp đề, Bỏ lượt | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S21.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Luyện không giờ, giải thích sau câu; Thi thử 3 phần lần lượt, lưu đáp án ngay, đồng hồ theo thời gian hệ thống, nộp phần/tự nộp; bỏ lượt qua S61. |
| Chặn/vòng đời | Thi thử không lộ đáp án sớm, không quay phần đã nộp, giờ chạy ngoài trang. Đề bị gỡ: lượt cũ nộp được; học viên bài giao OPEN được bắt đầu mới trong context bài giao. Lượt làm/nộp sau CLOSED không tính cho bài giao. |
| Đích | Nộp cả đề → S22; bỏ → S20 hoặc S32 theo ngữ cảnh; mở lại giữ lượt tại S21. |

#### S21.5. Tiêu chí nghiệm thu v1.3

- **AC-S21-V13:** Thi thử không lộ đáp án sớm, không quay phần đã nộp, giờ chạy ngoài trang. Đề bị gỡ: lượt cũ nộp được; học viên bài giao OPEN được bắt đầu mới trong context bài giao. Lượt làm/nộp sau CLOSED không tính cho bài giao.
- **AC-S21-ACTION:** Luyện không giờ, giải thích sau câu; Thi thử 3 phần lần lượt, lưu đáp án ngay, đồng hồ theo thời gian hệ thống, nộp phần/tự nộp; bỏ lượt qua S61.
- **AC-S21-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S21-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s22"></a>

### S22 — Điểm và đáp án

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/exam/result` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Điểm theo phần, hai phần đầu gộp /120, nghe /60, tổng /180, đáp án/giải thích. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/exams |
| UC | [UC-40](#uc-40) |
| FR | FR-608 |
| BR | BR-25, BR-26 |

#### S22.1. Tiền điều kiện

- **UC-40:** Có quyền xem lượt làm; xem toàn bộ đáp án Thi thử cần lượt đã SUBMITTED.

#### S22.2. Bố cục và thành phần — đề xuất UI

Tổng điểm và kết luận theo chế độ; bảng nhóm điểm; đáp án giải thích bên dưới.

#### S22.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Điểm hai phần đầu | 0–120 | Theo UC/BR, không thêm giới hạn ngầm. |
| Điểm Nghe | 0–60 | Theo UC/BR, không thêm giới hạn ngầm. |
| Tổng | 0–180 | Theo UC/BR, không thêm giới hạn ngầm. |
| Kết luận | chỉ Thi thử | Theo UC/BR, không thêm giới hạn ngầm. |
| Đáp án/giải thích | đọc khi được phép. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S22.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Thi thử báo đỗ khi đủ tổng và điểm sàn; rút gọn ghi dự kiến; luôn ghi điểm luyện tập; Luyện không có kết luận đỗ/trượt. |
| Chặn/vòng đời | N5 tổng ≥80/N4 ≥90, hai phần đầu ≥38, nghe ≥19; không tạo kết quả cho ABANDONED; không xem lượt của người khác. |
| Đích | S23, S20; từ bài giao quay S32. |

#### S22.5. Tiêu chí nghiệm thu

- **AC-S22-01:** N5 tổng ≥80, N4 ≥90 cùng sàn 38 và 19.
- **AC-S22-02:** làm tròn điểm nhóm.
- **AC-S22-03:** rút gọn ghi dự kiến.
- **AC-S22-04:** Luyện không đỗ/trượt.
- **AC-S22-05:** mọi kết quả ghi điểm luyện tập.
- **AC-S22-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S22-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S22-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s23"></a>

### S23 — Lịch sử làm đề

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/exam/history` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Lịch sử lượt và điểm cao nhất từng đề. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/exams |
| UC | [UC-40](#uc-40), [UC-41](#uc-41) |
| FR | FR-608, FR-609 |
| BR | BR-25, BR-26 |

#### S23.1. Tiền điều kiện

- **UC-40:** Có quyền xem lượt làm; xem toàn bộ đáp án Thi thử cần lượt đã SUBMITTED.
- **UC-41:** Đã đăng nhập.

#### S23.2. Bố cục và thành phần — đề xuất UI

Lịch sử cá nhân; mỗi lượt có đề/chế độ/trạng thái và CTA phù hợp.

#### S23.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Lượt và thời điểm | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| IN_PROGRESS, SUBMITTED, ABANDONED | nhãn | Theo UC/BR, không thêm giới hạn ngầm. |
| Điểm cao nhất | Should | cách gộp chế độ còn mở. |

#### S23.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn lượt đã nộp xem kết quả; lượt đang làm có CTA tiếp tục; lượt bỏ hiển thị không có điểm. |
| Chặn/vòng đời | Chưa có lượt; không tính lượt bỏ là điểm 0; cách gộp điểm cao nhất giữa chế độ còn mở. |
| Đích | SUBMITTED → S22; IN_PROGRESS → S21; đề → S20. |

#### S23.5. Tiêu chí nghiệm thu

- **AC-S23-01:** ABANDONED không hiện điểm 0 như một bài đã chấm.
- **AC-S23-02:** chỉ xem lịch sử chính mình.
- **AC-S23-03:** tiếp tục không tạo lượt mới.
- **AC-S23-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S23-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S23-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s24"></a>

### S24 — Tiến độ học tập

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/progress` |
| Ưu tiên theo phần | Must / Should / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Tiến độ cá nhân: mức, tỷ lệ thuộc, streak Must; XP/cấp và thống kê Should; huy hiệu Could. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/dashboards |
| UC | [UC-31](#uc-31), [UC-74](#uc-74), [UC-75](#uc-75), [UC-76](#uc-76), [UC-77](#uc-77) |
| FR | FR-404, FR-801, FR-802, FR-803, FR-804, FR-805 |
| BR | BR-12, BR-13, BR-16, BR-17, BR-18 |

#### S24.1. Tiền điều kiện

- **UC-31:** Đã đăng nhập.
- **UC-74:** Đã đăng nhập Learner.
- **UC-75:** Đã đăng nhập.
- **UC-76:** Đã đăng nhập.
- **UC-77:** Đã đăng nhập.

#### S24.2. Bố cục và thành phần — đề xuất UI

Tổng quan mức/tỷ lệ/streak; chi tiết theo cấp; thống kê và huy hiệu tách phần tùy chọn.

#### S24.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp | chọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Mức 0–5 | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| % thuộc | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Khoảng thống kê | 7,30,90 ngày | Should |
| XP/cấp | Should | Theo UC/BR, không thêm giới hạn ngầm. |
| Huy hiệu | Could. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S24.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn cấp, xem bảng/kho mục; chọn 7/30/90 ngày nếu có thống kê; xem huy hiệu đã nhận. |
| Chặn/vòng đời | % cấp/chủ đề chỉ kanji+từ, làm tròn xuống; bảng kana chỉ mục kana; thuộc≥4. Huy hiệu hoàn thành chủ đề/cấp không xét ngữ pháp và không thu hồi khi mức tụt. |
| Đích | S11, S13, S06. |

#### S24.5. Tiêu chí nghiệm thu v1.3

- **AC-S24-V13:** % cấp/chủ đề chỉ kanji+từ, làm tròn xuống; bảng kana chỉ mục kana; thuộc≥4. Huy hiệu hoàn thành chủ đề/cấp không xét ngữ pháp và không thu hồi khi mức tụt.
- **AC-S24-ACTION:** Chọn cấp, xem bảng/kho mục; chọn 7/30/90 ngày nếu có thống kê; xem huy hiệu đã nhận.
- **AC-S24-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S24-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s25"></a>

### S25 — Hồ sơ và cài đặt

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/settings` |
| Ưu tiên theo phần | Must / Should / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T, CM, A |
| Mục tiêu | Một trang có tab tài khoản dùng chung và tab cài đặt học chỉ Learner/Teacher. |
| Shell — đề xuất UI | account |
| Feature — đề xuất | features/account |
| UC | [UC-04](#uc-04), [UC-06](#uc-06), [UC-07](#uc-07), [UC-08](#uc-08), [UC-09](#uc-09) |
| FR | FR-104, FR-106, FR-107, FR-108, FR-109 |
| BR | BR-02, BR-03, BR-06, BR-09, BR-10, BR-16 |

#### S25.1. Tiền điều kiện

- **UC-04:** Có phiên đăng nhập.
- **UC-06:** Đã xác thực; có thể đang bị yêu cầu đổi mật khẩu lần đầu.
- **UC-07:** Đã đăng nhập Learner; Teacher được kế thừa.
- **UC-08:** Yêu cầu xóa: tài khoản ACTIVE. Hủy xóa: PENDING_DELETION còn trong 30 ngày.
- **UC-09:** Đã đăng nhập và được phép truy cập dữ liệu của mình.

#### S25.2. Bố cục và thành phần — đề xuất UI

Tabs tài khoản và học tập; khu vực xóa tài khoản tách rõ; mode đổi mật khẩu bắt buộc.

#### S25.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Tên/ảnh | hồ sơ Learner | Theo UC/BR, không thêm giới hạn ngầm. |
| Cấp, mục tiêu 1–20, furigana, Hán-Việt, lưới, gợi ý, âm thanh | cài đặt học | Theo UC/BR, không thêm giới hạn ngầm. |
| Mật khẩu | BR-06 | Theo UC/BR, không thêm giới hạn ngầm. |
| Xuất JSON | Could | Theo UC/BR, không thêm giới hạn ngầm. |
| Xóa tài khoản | Should. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S25.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Đổi mật khẩu; Learner/Teacher sửa tên/ảnh/cấp/mục tiêu/tùy chọn học; xuất JSON Could; yêu cầu xóa Should qua S61; Đăng xuất kết thúc phiên. |
| Chặn/vòng đời | CM/Admin không có tab học và JSON học; Teacher còn lớp ACTIVE bị chặn xóa; Admin cuối không xóa; chế độ force-password chặn mọi điều hướng nghiệp vụ trước khi đổi. |
| Đích | Xóa → S61; đăng xuất → S01/S02; bắt buộc đổi mật khẩu lần đầu xong → dashboard đúng role. |

#### S25.5. Tiêu chí nghiệm thu

- **AC-S25-01:** Ảnh JPG/PNG ≤2 MB và kiểm nội dung.
- **AC-S25-02:** CM/Admin không có tab học.
- **AC-S25-03:** Teacher còn lớp ACTIVE và Admin ACTIVE cuối bị chặn xóa.
- **AC-S25-04:** force-password không vượt cổng bằng nút Quay lại.
- **AC-S25-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S25-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S25-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s26"></a>

### S26 — Thông báo

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/notifications` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T, CM, A |
| Mục tiêu | Danh sách thông báo cá nhân, trạng thái đã đọc/chưa đọc. |
| Shell — đề xuất UI | account |
| Feature — đề xuất | features/notifications |
| UC | [UC-81](#uc-81) |
| FR | FR-809 |
| BR | BR-21, BR-24, BR-28, BR-31 |

#### S26.1. Tiền điều kiện

- **UC-81:** Có phiên đăng nhập hợp lệ.

#### S26.2. Bố cục và thành phần — đề xuất UI

Danh sách thông báo theo thời gian, nhãn đọc/chưa đọc; đích mở có kiểm quyền.

#### S26.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung, thời điểm, trạng thái đọc | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở thông báo, Đánh dấu đã đọc | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S26.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở thông báo, đánh dấu đã đọc; đối tượng đích phải kiểm quyền lại. |
| Chặn/vòng đời | Không truy cập lại lớp đã bị xóa; đối tượng mất quyền/không còn khả dụng giữ thông báo nhưng chặn đích; không xem thông báo người khác. |
| Đích | Bài mới/hạn → S32; đơn → S29; nội dung → S42/S44; đề lớp bị gỡ → S67; bị xóa lớp → S30 với thông báo mất quyền. |

#### S26.5. Tiêu chí nghiệm thu

- **AC-S26-01:** Không lộ lớp đã rời/bị xóa qua link cũ.
- **AC-S26-02:** trạng thái đọc không cấp quyền.
- **AC-S26-03:** lỗi đánh dấu không giả thành đã lưu.
- **AC-S26-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S26-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S26-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s27"></a>

### S27 — Bảng giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teachers` |
| Ưu tiên theo phần | Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Danh sách giáo viên công khai, lọc khu vực/chuyên môn. |
| Shell — đề xuất UI | public-learning |
| Feature — đề xuất | features/teachers |
| UC | [UC-62](#uc-62) |
| FR | FR-703 |
| BR | BR-11, BR-29 |

#### S27.1. Tiền điều kiện

- **UC-62:** Có bảng giáo viên công khai.

#### S27.2. Bố cục và thành phần — đề xuất UI

Tìm/lọc giáo viên; các thẻ hồ sơ công khai.

#### S27.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Khu vực, chuyên môn | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Tên và thông tin công khai | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Xem hồ sơ | link. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S27.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tìm/lọc và mở hồ sơ; không có thanh toán hoặc chat nội bộ. |
| Chặn/vòng đời | Không có kết quả; SUSPENDED bị ẩn. |
| Đích | Chọn giáo viên → S28. |

#### S27.5. Tiêu chí nghiệm thu

- **AC-S27-01:** Teacher SUSPENDED không xuất hiện.
- **AC-S27-02:** không hiển thị trường riêng tư hoặc nút thanh toán.
- **AC-S27-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S27-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S27-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s28"></a>

### S28 — Hồ sơ giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teachers/:id` |
| Ưu tiên theo phần | Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T |
| Mục tiêu | Hồ sơ giáo viên chỉ hiển thị trường được chọn công khai. |
| Shell — đề xuất UI | public-learning |
| Feature — đề xuất | features/teachers |
| UC | [UC-62](#uc-62) |
| FR | FR-703 |
| BR | BR-11, BR-29 |

#### S28.1. Tiền điều kiện

- **UC-62:** Có bảng giáo viên công khai.

#### S28.2. Bố cục và thành phần — đề xuất UI

Thông tin công khai giáo viên; chuyên môn/kinh nghiệm và các kênh liên hệ được chọn.

#### S28.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Thông tin hồ sơ | chỉ trường Teacher cho công khai | Theo UC/BR, không thêm giới hạn ngầm. |
| Liên hệ | external link. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S28.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở kênh liên hệ do giáo viên khai; quay danh sách. |
| Chặn/vòng đời | Hồ sơ bị tạm ngưng/không khả dụng: không hiển thị dữ liệu đã ẩn; không tự lộ email/số điện thoại riêng. |
| Đích | S27; kênh ngoài ứng dụng theo thông tin công khai. |

#### S28.5. Tiêu chí nghiệm thu

- **AC-S28-01:** Hồ sơ vừa bị tạm ngưng không hiển thị dữ liệu cache riêng tư.
- **AC-S28-02:** kênh ngoài được gắn nhãn rõ.
- **AC-S28-03:** không tự tạo chat nội bộ.
- **AC-S28-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S28-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S28-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s29"></a>

### S29 — Đăng ký giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher-application` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L |
| Mục tiêu | Form đơn giáo viên và trạng thái PENDING/REJECTED/WITHDRAWN/APPROVED/SUSPENDED. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/teachers |
| UC | [UC-59](#uc-59) |
| FR | FR-701 |
| BR | BR-28, BR-29 |

#### S29.1. Tiền điều kiện

- **UC-59:** Tài khoản Learner ACTIVE; nộp mới không có đơn PENDING/APPROVED/SUSPENDED.

#### S29.2. Bố cục và thành phần — đề xuất UI

Form đơn khi đủ điều kiện; timeline/trạng thái đơn và lý do theo quyền.

#### S29.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Kinh nghiệm, chứng chỉ, chuyên môn, khu vực, liên hệ | form theo UC-59 | Theo UC/BR, không thêm giới hạn ngầm. |
| Chọn công khai | lựa chọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Nộp, Rút đơn | hành động theo trạng thái. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S29.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập kinh nghiệm/chứng chỉ/chuyên môn/khu vực/liên hệ; nộp, xem kết quả, rút PENDING qua S61; REJECTED được nộp lại. |
| Chặn/vòng đời | Chỉ Learner ACTIVE nộp; PENDING/APPROVED/SUSPENDED không có nút nộp mới; sau WITHDRAWN cần chốt; thông tin công khai được lựa chọn, không tự bổ sung màn sửa Teacher chưa chốt. |
| Đích | Nộp/rút giữ S29; khi có Teacher hoạt động mở S33. |

#### S29.5. Tiêu chí nghiệm thu

- **AC-S29-01:** Chỉ Learner ACTIVE.
- **AC-S29-02:** PENDING/APPROVED/SUSPENDED không nộp mới.
- **AC-S29-03:** REJECTED được nộp lại.
- **AC-S29-04:** WITHDRAWN giữ điểm mở.
- **AC-S29-05:** nộp đơn chưa cấp quyền Teacher.
- **AC-S29-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S29-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S29-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s30"></a>

### S30 — Lớp đang tham gia

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/classes` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Danh sách lớp đang tham gia và lối vào bài giao của học viên. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/classes |
| UC | [UC-64](#uc-64), [UC-65](#uc-65), [UC-70](#uc-70) |
| FR | FR-705, FR-708 |
| BR | BR-30, BR-31, BR-33, BR-35 |

#### S30.1. Tiền điều kiện

- **UC-64:** Đã đăng nhập; lớp ACTIVE, dưới 50 học viên và người học không bị chặn.
- **UC-65:** Đã đăng nhập; đang là thành viên lớp.
- **UC-70:** Đã đăng nhập; là học viên lớp và bài giao OPEN để bắt đầu/hoàn thành.

#### S30.2. Bố cục và thành phần — đề xuất UI

Danh sách lớp đang tham gia; CTA nhập mã; phân biệt lớp học với lớp giảng dạy.

#### S30.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Tên lớp, Teacher, trạng thái | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Tham gia bằng mã | mở S59 | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở lớp | link. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S30.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập mã qua S59, mở lớp; Teacher dùng quyền Learner cũng thấy lớp người khác mình đã tham gia. |
| Chặn/vòng đời | Không có lớp; lớp đã rời/bị xóa không còn hiện; lớp ARCHIVED vẫn cho xem kết quả cũ trong phạm vi còn là thành viên. |
| Đích | S59, S31. |

#### S30.5. Tiêu chí nghiệm thu

- **AC-S30-01:** Teacher dùng quyền học chỉ thấy lớp đã tham gia của người khác.
- **AC-S30-02:** lớp đã rời không còn truy cập.
- **AC-S30-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S30-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S30-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s31"></a>

### S31 — Lớp học của học viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/classes/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Chi tiết lớp học viên: giáo viên, bài OPEN/CLOSED, hạn và trạng thái bài làm. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/classes |
| UC | [UC-64](#uc-64), [UC-65](#uc-65), [UC-70](#uc-70) |
| FR | FR-705, FR-708 |
| BR | BR-30, BR-31, BR-33, BR-35 |

#### S31.1. Tiền điều kiện

- **UC-64:** Đã đăng nhập; lớp ACTIVE, dưới 50 học viên và người học không bị chặn.
- **UC-65:** Đã đăng nhập; đang là thành viên lớp.
- **UC-70:** Đã đăng nhập; là học viên lớp và bài giao OPEN để bắt đầu/hoàn thành.

#### S31.2. Bố cục và thành phần — đề xuất UI

Thông tin lớp/Teacher; danh sách bài giao; thao tác rời lớp tách khỏi mở bài.

#### S31.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Bài OPEN/CLOSED, hạn, trạng thái bài làm, cờ Trễ | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở bài | link | Theo UC/BR, không thêm giới hạn ngầm. |
| Rời lớp | qua xác nhận. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S31.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở bài, xem kết quả cũ; rời lớp qua S61. |
| Chặn/vòng đời | ARCHIVED chỉ xem dữ liệu cũ và không tham gia mới; bị xóa/rời chặn vào bằng URL, không chỉ ẩn khỏi danh sách. |
| Đích | Bài → S32; rời → S61 rồi S30. |

#### S31.5. Tiêu chí nghiệm thu

- **AC-S31-01:** ARCHIVED vẫn xem kết quả cũ nếu còn quyền.
- **AC-S31-02:** kiểm lại thành viên khi truy cập URL.
- **AC-S31-03:** rời lớp giữ kết quả cho Teacher.
- **AC-S31-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S31-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S31-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s32"></a>

### S32 — Chi tiết bài giao

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/assignments/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Bài giao học viên: loại, bộ mục/đề, hạn hiện hành, tiêu chí, tiến độ và cờ Trễ; chỉ rõ điểm ngữ pháp đang bị gỡ không tính. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/classes |
| UC | [UC-70](#uc-70) |
| FR | FR-708 |
| BR | BR-31, BR-35 |

#### S32.1. Tiền điều kiện

- **UC-70:** Đã đăng nhập; là học viên lớp và bài giao OPEN để bắt đầu/hoàn thành.

#### S32.2. Bố cục và thành phần — đề xuất UI

Thông tin bài và tiêu chí hoàn thành; tiến độ theo mục; CTA theo loại và trạng thái.

#### S32.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Loại bài, bộ mục hoặc đề, hạn, lúc giao | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Trạng thái bài làm | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Bắt đầu/Tiếp tục/Xem kết quả | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S32.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Bắt đầu/tiếp tục theo loại; đề chỉ Thi thử; bộ chữ/ngữ pháp tự nộp khi đủ tiêu chí; không có nút nộp tay để vượt điều kiện. |
| Chặn/vòng đời | OPEN quá hạn nhận Trễ; CLOSED chưa nộp→MISSED, lượt làm/nộp sau đóng không tính. Đề bị gỡ trong bài OPEN vẫn bắt đầu/nộp mới được. Bỏ điểm ngữ pháp đang bị gỡ khỏi tiêu chí; bộ hết mục hoặc khôi phục sau khi đạt cần OI-08/09. |
| Đích | Đề → S21; chữ → S12; ngữ pháp → S18; xem điểm đề → S22; quay S31. |

#### S32.5. Tiêu chí nghiệm thu v1.3

- **AC-S32-V13:** OPEN quá hạn nhận Trễ; CLOSED chưa nộp→MISSED, lượt làm/nộp sau đóng không tính. Đề bị gỡ trong bài OPEN vẫn bắt đầu/nộp mới được. Bỏ điểm ngữ pháp đang bị gỡ khỏi tiêu chí; bộ hết mục hoặc khôi phục sau khi đạt cần OI-08/09.
- **AC-S32-ACTION:** Bắt đầu/tiếp tục theo loại; đề chỉ Thi thử; bộ chữ/ngữ pháp tự nộp khi đủ tiêu chí; không có nút nộp tay để vượt điều kiện.
- **AC-S32-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S32-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s33"></a>

### S33 — Bảng điều khiển giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher` |
| Ưu tiên theo phần | Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Dashboard giảng dạy: lớp, số học viên, bài mở, bài chưa nộp. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-78](#uc-78) |
| FR | FR-806 |
| BR | BR-31 |

#### S33.1. Tiền điều kiện

- **UC-78:** Teacher có quyền hoạt động.

#### S33.2. Bố cục và thành phần — đề xuất UI

Tổng quan lớp sở hữu, học viên, bài mở và chưa nộp; nút chuyển không gian học.

#### S33.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Số lớp, số học viên, bài đang mở, chưa nộp | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở lớp hoặc bảng điểm | link. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S33.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở lớp và bảng theo dõi; chuyển không gian học sang S06. |
| Chặn/vòng đời | Dashboard Teacher Should; chức năng lớp Must vẫn truy cập qua menu S65 nếu chưa làm dashboard; SUSPENDED không vào giảng dạy nhưng giữ quyền Learner hợp lệ. |
| Đích | S65, S66, S67, S35; chuyển học → S06. |

#### S33.5. Tiêu chí nghiệm thu

- **AC-S33-01:** Dashboard Should không thành cổng chặn lớp Must.
- **AC-S33-02:** SUSPENDED không truy cập giảng dạy nhưng vẫn học nếu tài khoản hợp lệ.
- **AC-S33-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S33-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S33-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s34"></a>

### S34 — Tạo bài giao

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/assignments/new` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Form giao bộ kana/kanji, đề kho, bộ ngữ pháp; tùy chọn sinh đề Should. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-67](#uc-67), [UC-69](#uc-69) |
| FR | FR-706, FR-707 |
| BR | BR-23, BR-30, BR-31, BR-32 |

#### S34.1. Tiền điều kiện

- **UC-67:** Teacher sở hữu lớp ACTIVE, không bị tạm ngưng.
- **UC-69:** Teacher tạo bài giao cho lớp của mình; ngân hàng có câu đủ điều kiện.

#### S34.2. Bố cục và thành phần — đề xuất UI

Form giao bài; khu chọn nội dung đổi theo loại; kiểm hạn và xác nhận nội dung.

#### S34.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Lớp | sở hữu ACTIVE | Theo UC/BR, không thêm giới hạn ngầm. |
| Loại | bộ kana, bộ kanji, đề kho, bộ ngữ pháp | Theo UC/BR, không thêm giới hạn ngầm. |
| Nội dung | chọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Hạn nộp | datetime | tương lai |
| Sinh đề | Should | cấp, số câu mỗi phần. |

#### S34.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn lớp sở hữu ACTIVE, nội dung, hạn tương lai; sinh đề chỉ câu/nhóm cùng cấp nằm trong ít nhất một đề PUBLISHED và không có cờ bị gỡ, nguyên nhóm. Báo thiếu không tạo. |
| Chặn/vòng đời | Không giao lớp ARCHIVED; sinh đề chỉ câu/nhóm trong đề PUBLISHED cùng cấp, nguyên nhóm; không đủ thì không tạo; email lỗi không hủy bài. |
| Đích | Tạo xong → S67; hủy → S66. |

#### S34.5. Tiêu chí nghiệm thu v1.3

- **AC-S34-V13:** Không giao lớp ARCHIVED; sinh đề chỉ câu/nhóm trong đề PUBLISHED cùng cấp, nguyên nhóm; không đủ thì không tạo; email lỗi không hủy bài.
- **AC-S34-ACTION:** Chọn lớp sở hữu ACTIVE, nội dung, hạn tương lai; sinh đề chỉ câu/nhóm cùng cấp nằm trong ít nhất một đề PUBLISHED và không có cờ bị gỡ, nguyên nhóm. Báo thiếu không tạo.
- **AC-S34-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S34-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s35"></a>

### S35 — Bảng điểm lớp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/gradebook` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Bảng điểm theo lớp/bài, trạng thái, cờ trễ, streak/% thuộc và nhận xét học viên. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-71](#uc-71), [UC-72](#uc-72) |
| FR | FR-709 |
| BR | BR-31, BR-33 |

#### S35.1. Tiền điều kiện

- **UC-71:** Teacher có quyền truy cập lớp mình sở hữu.
- **UC-72:** Teacher có quyền xem kết quả lớp mình.

#### S35.2. Bố cục và thành phần — đề xuất UI

Bộ lọc lớp/bài; bảng trạng thái và điểm; drawer học viên/nhận xét; CTA xuất CSV.

#### S35.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Lớp, bài | chọn đúng quyền | Theo UC/BR, không thêm giới hạn ngầm. |
| Trạng thái, cờ Trễ, điểm, streak, % cấp | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Nhận xét | textarea | Theo UC/BR, không thêm giới hạn ngầm. |
| Xuất CSV | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S35.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lọc lớp/bài, mở chi tiết, nhập nhận xét, xuất CSV; chỉ dữ liệu lớp sở hữu. |
| Chặn/vòng đời | Đã rời lớp vẫn giữ kết quả với nhãn; không sửa điểm tự động; không truy cập lớp khác; không thêm dữ liệu riêng tư ngoài BR-33. |
| Đích | S66, S67; chi tiết học viên là drawer trong S35. |

#### S35.5. Tiêu chí nghiệm thu

- **AC-S35-01:** Chỉ lớp sở hữu.
- **AC-S35-02:** không sửa điểm tự động.
- **AC-S35-03:** giữ người đã rời và nhãn tương ứng.
- **AC-S35-04:** CSV không chứa học viên ngoài phạm vi.
- **AC-S35-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S35-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S35-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s36"></a>

### S36 — Bảng điều khiển nội dung

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content` |
| Ưu tiên theo phần | Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Dashboard nội dung: nội dung của mình bị gỡ, lỗi từ điển/góp ý OPEN, nghĩa chưa kiểm, thống kê câu. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/dashboards |
| UC | [UC-79](#uc-79) |
| FR | FR-807 |
| BR | BR-20, BR-21, BR-24 |

#### S36.1. Tiền điều kiện

- **UC-79:** Đã đăng nhập Content Manager.

#### S36.2. Bố cục và thành phần — đề xuất UI

Các nhóm công việc nội dung; thống kê và link đến danh sách xử lý.

#### S36.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung mình bị gỡ, lỗi từ điển/góp ý OPEN, nghĩa chưa kiểm, câu theo cấp/phần | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S36.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở nhóm công việc; không cấp quyền Admin từ dashboard. |
| Chặn/vòng đời | Should; các danh sách/biên tập Must vẫn vào được qua menu khi chưa có dashboard; Admin mới xử lý lỗi đề/ngữ pháp. |
| Đích | S37, S39, S40, S42, S44, S46. |

#### S36.5. Tiêu chí nghiệm thu

- **AC-S36-01:** Không cho CM thao tác hậu kiểm Admin.
- **AC-S36-02:** dashboard Should không chặn đường tới editor Must.
- **AC-S36-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S36-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S36-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s37"></a>

### S37 — Dữ liệu từ điển

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/dictionary` |
| Ưu tiên theo phần | Must / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Danh sách từ điển, lọc cấp/chủ đề/nghĩa chưa kiểm. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/dictionary |
| UC | [UC-42](#uc-42), [UC-43](#uc-43), [UC-44](#uc-44) |
| FR | FR-206, FR-207, FR-209 |
| BR | BR-19, BR-20 |

#### S37.1. Tiền điều kiện

- **UC-42:** Đã đăng nhập Content Manager; có tệp CSV/JSON.
- **UC-43:** Đã đăng nhập đúng quyền; kanji/từ tồn tại.
- **UC-44:** Đã đăng nhập; kanji tồn tại.

#### S37.2. Bố cục và thành phần — đề xuất UI

Toolbar tìm/lọc; bảng từ điển có nhãn nghĩa; CTA nhập và mở editor.

#### S37.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Từ khóa, cấp, chủ đề, chưa kiểm | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Mục từ | link | Theo UC/BR, không thêm giới hạn ngầm. |
| Nhập CSV/JSON | S62 | Theo UC/BR, không thêm giới hạn ngầm. |
| Xác nhận nghĩa | hành động đúng quyền. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S37.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tìm mục, sửa, xác nhận nghĩa và mở nhập file; mẹo nhớ Could. |
| Chặn/vòng đời | Sửa hiệu lực ngay và có lịch sử; không chờ Admin duyệt; nhập lại không ghi đè trường bảo vệ. |
| Đích | Biên tập → S38; nhập → S62; chủ đề → S39. |

#### S37.5. Tiêu chí nghiệm thu

- **AC-S37-01:** Từ điển không vào hậu kiểm Admin.
- **AC-S37-02:** cập nhật có hiệu lực ngay và lịch sử.
- **AC-S37-03:** không dùng nút xóa mục nếu nguồn chưa quy định.
- **AC-S37-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S37-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S37-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s38"></a>

### S38 — Biên tập mục từ

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/dictionary/:id` |
| Ưu tiên theo phần | Must / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Form kanji/từ và tab lịch sử: nghĩa, âm Hán-Việt, chủ đề, ví dụ, mẹo nhớ. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/dictionary |
| UC | [UC-43](#uc-43), [UC-44](#uc-44) |
| FR | FR-207, FR-209 |
| BR | BR-19, BR-20 |

#### S38.1. Tiền điều kiện

- **UC-43:** Đã đăng nhập đúng quyền; kanji/từ tồn tại.
- **UC-44:** Đã đăng nhập; kanji tồn tại.

#### S38.2. Bố cục và thành phần — đề xuất UI

Form mục từ và tab lịch sử; nhãn giá trị được bảo vệ khi nhập lại.

#### S38.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nghĩa, Hán-Việt, chủ đề, ví dụ | chỉnh theo FR-207 | Theo UC/BR, không thêm giới hạn ngầm. |
| Mẹo nhớ kanji | Could | Theo UC/BR, không thêm giới hạn ngầm. |
| Lịch sử ai/lúc/trước/sau | chỉ đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Xác nhận nghĩa | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S38.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lưu sửa, xác nhận nghĩa chưa kiểm, xem ai/lúc/trước/sau; mẹo nhớ Could. |
| Chặn/vòng đời | Mỗi mục đúng một cấp/chủ đề; chưa xác nhận nghĩa AI giữ nhãn; thay đổi có hiệu lực ngay, không xóa tiến độ. |
| Đích | Lưu/quay → S37; khi đến từ báo lỗi có thể quay S46. |

#### S38.5. Tiêu chí nghiệm thu

- **AC-S38-01:** Lưu xong hiệu lực ngay.
- **AC-S38-02:** trường sửa tay/xác nhận được bảo vệ.
- **AC-S38-03:** không xóa tiến độ.
- **AC-S38-04:** không suy diễn quyền sửa mọi thuộc tính định danh từ điển.
- **AC-S38-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S38-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S38-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s39"></a>

### S39 — Quản lý chủ đề

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/topics` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Quản lý chủ đề theo cấp, thứ tự, gán kanji/từ. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/dictionary |
| UC | [UC-45](#uc-45) |
| FR | FR-210 |
| BR | BR-19 |

#### S39.1. Tiền điều kiện

- **UC-45:** Đã đăng nhập Content Manager.

#### S39.2. Bố cục và thành phần — đề xuất UI

Danh sách chủ đề theo cấp/thứ tự; form hoặc drawer sửa; vùng gán mục.

#### S39.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Tên chủ đề, cấp, thứ tự | form theo UC-45 | Theo UC/BR, không thêm giới hạn ngầm. |
| Kanji/từ | gán đúng cấp và một chủ đề. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S39.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo/sửa chủ đề, sắp thứ tự, gán nội dung; form tại chỗ hoặc drawer, không cần mã trang mới. |
| Chặn/vòng đời | Không gán sai cấp hoặc tạo mục nhiều chủ đề; không bổ sung chức năng xóa chủ đề chưa có nguồn. |
| Đích | S37/S38; cập nhật lộ trình tại S11. |

#### S39.5. Tiêu chí nghiệm thu

- **AC-S39-01:** Không gán mục sang nhiều chủ đề.
- **AC-S39-02:** thay thứ tự cập nhật gợi ý nhưng không khóa lộ trình.
- **AC-S39-03:** không thêm xóa chủ đề chưa có nguồn.
- **AC-S39-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S39-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S39-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s40"></a>

### S40 — Ngân hàng câu hỏi

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/questions` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Ngân hàng câu/nhóm đề thi, cấp/phần/dạng/nguồn, tình trạng khóa và cờ bị gỡ; không chứa bài tập ngữ pháp. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/exams |
| UC | [UC-48](#uc-48), [UC-49](#uc-49), [UC-52](#uc-52) |
| FR | FR-601, FR-602, FR-605 |
| BR | BR-22, BR-24 |

#### S40.1. Tiền điều kiện

- **UC-48:** Đã đăng nhập Content Manager.
- **UC-49:** Đã đăng nhập Content Manager.
- **UC-52:** Đã đăng nhập; đối tượng nguồn có thể truy cập.

#### S40.2. Bố cục theo DESIGN.md

Danh sách câu/nhóm đề thi với nhãn khóa và cờ bị gỡ riêng; CM chỉ đọc cờ. Không trộn bài tập ngữ pháp.

#### S40.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp, phần, dạng, nguồn, tình trạng sử dụng | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Tạo, Mở, Nhân bản | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S40.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo câu/nhóm, mở xem/sửa bản chưa khóa; nhân bản đối tượng đã khóa. |
| Chặn/vòng đời | Câu/nhóm trong PUBLISHED/HIDDEN/ARCHIVED khóa sửa; cờ bị gỡ do Admin đặt/bỏ, CM không có quyền này; không lấy câu/nhóm bị gỡ vào đề mới/nhân bản/tự sinh. |
| Đích | S41; ghép vào đề → S43. |

#### S40.5. Tiêu chí nghiệm thu v1.3

- **AC-S40-V13:** Câu/nhóm trong PUBLISHED/HIDDEN/ARCHIVED khóa sửa; cờ bị gỡ do Admin đặt/bỏ, CM không có quyền này; không lấy câu/nhóm bị gỡ vào đề mới/nhân bản/tự sinh.
- **AC-S40-ACTION:** Tạo câu/nhóm, mở xem/sửa bản chưa khóa; nhân bản đối tượng đã khóa.
- **AC-S40-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S40-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s41"></a>

### S41 — Biên tập câu / nhóm

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/questions/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Biên tập câu/nhóm dùng chung đoạn văn, ảnh hoặc audio; đáp án, giải thích, nguồn. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/exams |
| UC | [UC-48](#uc-48), [UC-49](#uc-49), [UC-52](#uc-52) |
| FR | FR-601, FR-602, FR-605 |
| BR | BR-22, BR-24 |

#### S41.1. Tiền điều kiện

- **UC-48:** Đã đăng nhập Content Manager.
- **UC-49:** Đã đăng nhập Content Manager.
- **UC-52:** Đã đăng nhập; đối tượng nguồn có thể truy cập.

#### S41.2. Bố cục và thành phần — đề xuất UI

Editor câu hoặc nhóm; preview furigana; đáp án/giải thích/nguồn; khối media dùng chung.

#### S41.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp, phần, dạng, nội dung | theo BR-22 | Theo UC/BR, không thêm giới hạn ngầm. |
| Bốn lựa chọn và một đúng | dạng chọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Vị trí ★ | dạng sắp xếp | Theo UC/BR, không thêm giới hạn ngầm. |
| Audio | MP3 ≤5 MB | Theo UC/BR, không thêm giới hạn ngầm. |
| Ảnh | JPG/PNG ≤2 MB | Theo UC/BR, không thêm giới hạn ngầm. |
| Nguồn | Tự soạn, AI hỗ trợ, Tham khảo rõ nguồn. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S41.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn một đáp án 4 lựa chọn hoặc sắp xếp vị trí ★; nghe bắt buộc audio ở câu/nhóm; lưu hoặc nhân bản. |
| Chặn/vòng đời | Nguồn rõ, audio MP3≤5 MB; bản khóa chỉ đọc/nhân bản đúng luật; cờ bị gỡ chỉ Admin ở S50, không là HIDDEN của câu. Bài tập ngữ pháp được soạn tại S45, tách ngân hàng này. |
| Đích | Lưu → S40 hoặc quay S43 nếu chọn trong ngữ cảnh đề. |

#### S41.5. Tiêu chí nghiệm thu v1.3

- **AC-S41-V13:** Nguồn rõ, audio MP3≤5 MB; bản khóa chỉ đọc/nhân bản đúng luật; cờ bị gỡ chỉ Admin ở S50, không là HIDDEN của câu. Bài tập ngữ pháp được soạn tại S45, tách ngân hàng này.
- **AC-S41-ACTION:** Chọn một đáp án 4 lựa chọn hoặc sắp xếp vị trí ★; nghe bắt buộc audio ở câu/nhóm; lưu hoặc nhân bản.
- **AC-S41-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S41-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s42"></a>

### S42 — Quản lý đề thi

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/exams` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Danh sách đề DRAFT/PUBLISHED/HIDDEN/ARCHIVED, nhãn hậu kiểm và nguồn. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/exams |
| UC | [UC-50](#uc-50), [UC-51](#uc-51), [UC-52](#uc-52), [UC-53](#uc-53) |
| FR | FR-603, FR-604, FR-605, FR-606 |
| BR | BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

#### S42.1. Tiền điều kiện

- **UC-50:** Đã đăng nhập; có câu hỏi/nhóm để chọn.
- **UC-51:** Đã đăng nhập; có DRAFT đủ điều kiện đăng.
- **UC-52:** Đã đăng nhập; đối tượng nguồn có thể truy cập.
- **UC-53:** Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3.

#### S42.2. Bố cục theo DESIGN.md

Danh sách đề theo vòng đời; DRAFT có Xóa bản nháp qua S61; các bản đã đăng chỉ có hành động hợp lệ.

#### S42.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp, loại, trạng thái, nguồn | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Tạo, Mở, Nhân bản, Đăng, Lưu trữ | theo quyền và vòng đời. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S42.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo, mở, nhân bản, đăng ngay đủ điều kiện, lưu trữ PUBLISHED; thêm Xóa bản nháp DRAFT qua S61. Không Gửi duyệt hoặc xóa nội dung đã đăng. |
| Chặn/vòng đời | CM không có Gỡ/Khôi phục HIDDEN; ARCHIVED không tự đăng lại trái vòng đời; đề sinh lớp không vào danh sách này. |
| Đích | S43; nội dung bị gỡ dẫn tới nhân bản mới, không tự khôi phục. |

#### S42.5. Tiêu chí nghiệm thu v1.3

- **AC-S42-V13:** CM không có Gỡ/Khôi phục HIDDEN; ARCHIVED không tự đăng lại trái vòng đời; đề sinh lớp không vào danh sách này.
- **AC-S42-ACTION:** Tạo, mở, nhân bản, đăng ngay đủ điều kiện, lưu trữ PUBLISHED; thêm Xóa bản nháp DRAFT qua S61. Không Gửi duyệt hoặc xóa nội dung đã đăng.
- **AC-S42-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S42-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s43"></a>

### S43 — Biên tập đề thi

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/exams/:id` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Form đề với cấp, loại, 3 phần, thời gian, câu/nhóm; màn đọc khi đã đăng. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/exams |
| UC | [UC-50](#uc-50), [UC-51](#uc-51), [UC-52](#uc-52), [UC-53](#uc-53) |
| FR | FR-603, FR-604, FR-605, FR-606 |
| BR | BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

#### S43.1. Tiền điều kiện

- **UC-50:** Đã đăng nhập; có câu hỏi/nhóm để chọn.
- **UC-51:** Đã đăng nhập; có DRAFT đủ điều kiện đăng.
- **UC-52:** Đã đăng nhập; đối tượng nguồn có thể truy cập.
- **UC-53:** Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3.

#### S43.2. Bố cục và thành phần — đề xuất UI

Form đề và ba vùng phần; chọn câu hoặc nguyên nhóm; bảng kiểm điều kiện đăng.

#### S43.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp | N5, N4 | Theo UC/BR, không thêm giới hạn ngầm. |
| Loại | đầy đủ, rút gọn | Theo UC/BR, không thêm giới hạn ngầm. |
| Thời gian mỗi phần | >0 | Theo UC/BR, không thêm giới hạn ngầm. |
| Câu và nhóm | cùng cấp | Theo UC/BR, không thêm giới hạn ngầm. |
| Lưu nháp, Đăng ngay | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S43.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lưu DRAFT, chọn nguyên nhóm cùng cấp không bị gỡ; đăng ngay đủ điều kiện; nhân bản để sửa; xóa DRAFT qua S61 rồi S42. |
| Chặn/vòng đời | Ba phần, thời gian>0, rút gọn≥5 câu/phần; không câu/nhóm bị gỡ; đầy đủ cần Phụ lục A chốt. PUBLISHED/HIDDEN/ARCHIVED chỉ đọc, không xóa như nháp; bản sao không chứa đối tượng bị gỡ. |
| Đích | Đăng/lưu → S42; mở câu → S41; lưu trữ → S61. |

#### S43.5. Tiêu chí nghiệm thu v1.3

- **AC-S43-V13:** Ba phần, thời gian>0, rút gọn≥5 câu/phần; không câu/nhóm bị gỡ; đầy đủ cần Phụ lục A chốt. PUBLISHED/HIDDEN/ARCHIVED chỉ đọc, không xóa như nháp; bản sao không chứa đối tượng bị gỡ.
- **AC-S43-ACTION:** Lưu DRAFT, chọn nguyên nhóm cùng cấp không bị gỡ; đăng ngay đủ điều kiện; nhân bản để sửa; xóa DRAFT qua S61 rồi S42.
- **AC-S43-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S43-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s44"></a>

### S44 — Quản lý ngữ pháp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/grammar` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Danh sách mã điểm ngữ pháp, cấp, số thứ tự bài trong cấp, bản hiện hành/DRAFT và lịch sử; không chủ đề kanji/từ. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/grammar |
| UC | [UC-46](#uc-46), [UC-47](#uc-47), [UC-51](#uc-51), [UC-53](#uc-53) |
| FR | FR-501, FR-502, FR-505, FR-604, FR-606 |
| BR | BR-12, BR-13, BR-22, BR-23, BR-24, BR-27, BR-34 |

#### S44.1. Tiền điều kiện

- **UC-46:** Đã đăng nhập; có quyền quản lý nội dung.
- **UC-47:** Điểm ngữ pháp đã đăng hoặc bị gỡ tồn tại; đã đăng nhập đúng quyền.
- **UC-51:** Đã đăng nhập; có DRAFT đủ điều kiện đăng.
- **UC-53:** Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3.

#### S44.2. Bố cục theo DESIGN.md

Danh sách điểm ngữ pháp theo cấp và số thứ tự bài; bản hiện hành/nháp/lịch sử và Xóa DRAFT; bỏ bộ lọc chủ đề kanji/từ.

#### S44.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| Mã điểm/cấp/số thứ tự bài | danh sách | Cấp và thứ tự thuộc mã điểm |
| Phiên bản | nhãn/link | DRAFT/PUBLISHED/HIDDEN/ARCHIVED |
| Xóa bản nháp | button→S61 | Chỉ DRAFT; CM đúng quyền |

#### S44.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo điểm, tạo bản mới, xem bản cũ, lưu trữ PUBLISHED hoặc xóa DRAFT qua S61; một DRAFT/điểm. |
| Chặn/vòng đời | Khóa PUBLISHED/HIDDEN/ARCHIVED; đăng bản mới thay PUBLISHED hoặc HIDDEN cũ thành ARCHIVED, giữ mức theo mã điểm; CM không gỡ/khôi phục. |
| Đích | S45; lưu trữ → S61 rồi S44. |

#### S44.5. Tiêu chí nghiệm thu v1.3

- **AC-S44-V13:** Khóa PUBLISHED/HIDDEN/ARCHIVED; đăng bản mới thay PUBLISHED hoặc HIDDEN cũ thành ARCHIVED, giữ mức theo mã điểm; CM không gỡ/khôi phục.
- **AC-S44-ACTION:** Tạo điểm, tạo bản mới, xem bản cũ, lưu trữ PUBLISHED hoặc xóa DRAFT qua S61; một DRAFT/điểm.
- **AC-S44-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S44-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s45"></a>

### S45 — Biên tập phiên bản ngữ pháp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/grammar/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM |
| Mục tiêu | Mã điểm có cấp/số thứ tự bài; phiên bản có cấu trúc, giải thích, ví dụ furigana, nguồn và bài tập riêng; không chủ đề kanji/từ hoặc trường phần đề thi. |
| Shell — đề xuất UI | content |
| Feature — đề xuất | features/grammar |
| UC | [UC-46](#uc-46), [UC-47](#uc-47), [UC-51](#uc-51) |
| FR | FR-501, FR-502, FR-505, FR-604 |
| BR | BR-12, BR-22, BR-23, BR-24, BR-27, BR-34 |

#### S45.1. Tiền điều kiện

- **UC-46:** Đã đăng nhập; có quyền quản lý nội dung.
- **UC-47:** Điểm ngữ pháp đã đăng hoặc bị gỡ tồn tại; đã đăng nhập đúng quyền.
- **UC-51:** Đã đăng nhập; có DRAFT đủ điều kiện đăng.

#### S45.2. Bố cục theo DESIGN.md

Khối mã điểm gồm cấp/số thứ tự; editor phiên bản với ví dụ furigana/bài tập riêng; không ô chủ đề hoặc phần đề thi; lịch sử chỉ đọc.

#### S45.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| Cấp và số thứ tự bài trong cấp | trường mã điểm | Bắt buộc theo BR-27; không tự đặt uniqueness/đổi thứ tự chưa có nguồn |
| Cấu trúc, giải thích, nguồn | form phiên bản | Đủ khi đăng |
| Ví dụ furigana | editor | Ít nhất1 |
| Bài tập riêng phiên bản | hai dạng BR-22 | Ít nhất2; không ngân hàng đề, không trường phần |
| Xóa DRAFT | button→S61 | Không xóa PUBLISHED/HIDDEN/ARCHIVED |

#### S45.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Soạn hai dạng bài riêng phiên bản, không chọn câu từ ngân hàng đề; lưu nháp, đăng ngay, xem lịch sử, xóa DRAFT qua S61. |
| Chặn/vòng đời | Đăng cần≥1 ví dụ furigana/≥2 bài/nguồn; điểm có cấp/số thứ tự. Khóa PUBLISHED/HIDDEN/ARCHIVED; bản mới thay cả bản HIDDEN cũ, không reset mức. Xóa chỉ DRAFT. |
| Đích | Lưu/đăng → S44. |

#### S45.5. Tiêu chí nghiệm thu v1.3

- **AC-S45-V13:** Đăng cần≥1 ví dụ furigana/≥2 bài/nguồn; điểm có cấp/số thứ tự. Khóa PUBLISHED/HIDDEN/ARCHIVED; bản mới thay cả bản HIDDEN cũ, không reset mức. Xóa chỉ DRAFT.
- **AC-S45-ACTION:** Soạn hai dạng bài riêng phiên bản, không chọn câu từ ngân hàng đề; lưu nháp, đăng ngay, xem lịch sử, xóa DRAFT qua S61.
- **AC-S45-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S45-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s46"></a>

### S46 — Báo lỗi và góp ý

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/reports` |
| Ưu tiên theo phần | Must / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / CM, A |
| Mục tiêu | Hộp xử lý báo lỗi/góp ý theo quyền, danh sách OPEN/RESOLVED/DISMISSED và chi tiết drawer. |
| Shell — đề xuất UI | management |
| Feature — đề xuất | features/reports |
| UC | [UC-13](#uc-13), [UC-56](#uc-56), [UC-57](#uc-57) |
| FR | FR-112, FR-208 |
| BR | BR-20, BR-21, BR-24, BR-34 |

#### S46.1. Tiền điều kiện

- **UC-13:** Có góp ý OPEN và đúng quyền xử lý.
- **UC-56:** Đã đăng nhập Content Manager; báo lỗi kanji/từ OPEN.
- **UC-57:** Admin đã đăng nhập; báo lỗi đúng loại đang OPEN.

#### S46.2. Bố cục và thành phần — đề xuất UI

Danh sách theo loại/trạng thái; drawer nội dung báo lỗi; form xử lý có ghi chú.

#### S46.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| OPEN, RESOLVED, DISMISSED | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Nội dung gốc | đọc đúng quyền | Theo UC/BR, không thêm giới hạn ngầm. |
| Ghi chú | bắt buộc khi xử lý | Theo UC/BR, không thêm giới hạn ngầm. |
| Giải quyết, Bác bỏ | hành động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S46.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | CM chỉ lỗi kanji/từ+góp ý; Admin chỉ lỗi câu/đề/ngữ pháp; ghi chú bắt buộc, giải quyết hoặc bác bỏ. |
| Chặn/vòng đời | Mỗi người tối đa một OPEN/nội dung; báo lỗi không tự ẩn; chưa sửa/gỡ xong không tự RESOLVED; gửi thông báo kết quả. |
| Đích | Lỗi từ điển→S38; lỗi câu/nhóm/đề/ngữ pháp→S50 đúng loại và API gỡ của BF-04; xử lý→S46. |

#### S46.5. Tiêu chí nghiệm thu v1.3

- **AC-S46-V13:** Mỗi người tối đa một OPEN/nội dung; báo lỗi không tự ẩn; chưa sửa/gỡ xong không tự RESOLVED; gửi thông báo kết quả.
- **AC-S46-ACTION:** CM chỉ lỗi kanji/từ+góp ý; Admin chỉ lỗi câu/đề/ngữ pháp; ghi chú bắt buộc, giải quyết hoặc bác bỏ.
- **AC-S46-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S46-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s47"></a>

### S47 — Tổng quan quản trị

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / A |
| Mục tiêu | Dashboard Admin: tài khoản theo role, đơn chờ, nội dung chưa kiểm, lỗi OPEN, người học hoạt động/ngày. |
| Shell — đề xuất UI | admin |
| Feature — đề xuất | features/dashboards |
| UC | [UC-80](#uc-80) |
| FR | FR-808 |
| BR | BR-21, BR-24, BR-28 |

#### S47.1. Tiền điều kiện

- **UC-80:** Admin đã đăng nhập.

#### S47.2. Bố cục và thành phần — đề xuất UI

Tổng quan Admin và các lối vào công việc; số liệu ngày có chú thích.

#### S47.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Tài khoản theo role, đơn chờ, chưa hậu kiểm, báo lỗi OPEN, người học hoạt động/ngày | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S47.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Mở các danh sách quản trị. |
| Chặn/vòng đời | Admin không mặc định được biên tập từ điển/đề như CM; số liệu ngày theo Việt Nam, định nghĩa active còn cần chốt. |
| Đích | S48, S49, S50, S46, S51. |

#### S47.5. Tiêu chí nghiệm thu

- **AC-S47-01:** Không dùng định nghĩa active tự đặt.
- **AC-S47-02:** Admin không kế thừa editor CM.
- **AC-S47-03:** lỗi một khối không được hiển thị thành số 0 giả.
- **AC-S47-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S47-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S47-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s48"></a>

### S48 — Quản lý tài khoản

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin/accounts` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / A |
| Mục tiêu | Danh sách tài khoản, lọc role/trạng thái, tìm kiếm và drawer chi tiết. |
| Shell — đề xuất UI | admin |
| Feature — đề xuất | features/administration |
| UC | [UC-10](#uc-10) |
| FR | FR-110 |
| BR | BR-02, BR-04, BR-09, BR-34 |

#### S48.1. Tiền điều kiện

- **UC-10:** Admin đã đăng nhập.

#### S48.2. Bố cục và thành phần — đề xuất UI

Tìm/lọc tài khoản; bảng trạng thái và thuộc tính khóa; drawer chi tiết.

#### S48.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Từ khóa, role, trạng thái | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Tạo nhân sự | S63 | Theo UC/BR, không thêm giới hạn ngầm. |
| Vô hiệu, Kích hoạt, Mở khóa | S61 đúng điều kiện. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S48.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo nhân sự S63; vô hiệu hóa/kích hoạt/mở khóa qua S61; không có đổi Learner thành nhân sự. |
| Chặn/vòng đời | Không tự vô hiệu mình; bảo toàn Admin ACTIVE cuối; DELETED không kích hoạt lại; thao tác thành công ghi log. |
| Đích | S63, S61, S51. |

#### S48.5. Tiêu chí nghiệm thu

- **AC-S48-01:** Không tự vô hiệu mình hoặc làm mất Admin ACTIVE cuối.
- **AC-S48-02:** DELETED không kích hoạt lại.
- **AC-S48-03:** không đổi Learner thành nhân sự.
- **AC-S48-04:** thành công có nhật ký.
- **AC-S48-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S48-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S48-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s49"></a>

### S49 — Đơn và trạng thái giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin/teachers` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / A |
| Mục tiêu | Danh sách đơn và trạng thái Teacher, chi tiết hồ sơ và lý do từ chối cũ. |
| Shell — đề xuất UI | admin |
| Feature — đề xuất | features/teachers |
| UC | [UC-60](#uc-60), [UC-61](#uc-61) |
| FR | FR-702 |
| BR | BR-28, BR-29, BR-30, BR-34 |

#### S49.1. Tiền điều kiện

- **UC-60:** Admin đã đăng nhập; đơn PENDING.
- **UC-61:** Admin đã đăng nhập; đối tượng ở APPROVED hoặc SUSPENDED tương ứng.

#### S49.2. Bố cục và thành phần — đề xuất UI

Danh sách đơn/trạng thái Teacher; drawer hồ sơ và lý do cũ; hành động theo trạng thái.

#### S49.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Trạng thái | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Hồ sơ và lý do từ chối trước | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Duyệt, Từ chối, Tạm ngưng, Khôi phục | S61 | Theo UC/BR, không thêm giới hạn ngầm. |
| Lý do | bắt buộc từ chối hoặc tạm ngưng. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S49.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Duyệt PENDING; từ chối/tạm ngưng có lý do; khôi phục SUSPENDED; thao tác xác nhận dùng S61. |
| Chặn/vòng đời | Duyệt cấp thêm Teacher, không bỏ Learner; SUSPENDED ẩn hồ sơ/lưu trữ lớp/đóng bài; khôi phục không tự mở lớp. |
| Đích | Chi tiết drawer ở S49; xác nhận → S61 rồi S49; log → S51. |

#### S49.5. Tiêu chí nghiệm thu

- **AC-S49-01:** Duyệt chỉ PENDING.
- **AC-S49-02:** tạm ngưng ẩn hồ sơ và lưu trữ lớp/đóng bài.
- **AC-S49-03:** khôi phục không tự mở lớp.
- **AC-S49-04:** giữ quyền Learner.
- **AC-S49-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S49-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S49-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s50"></a>

### S50 — Hàng chờ hậu kiểm

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin/moderation` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / A |
| Mục tiêu | Hàng hậu kiểm đề/ngữ pháp và panel xử lý riêng câu/nhóm, flag bị gỡ/lý do, những đề đang chứa câu/nhóm đó; không thêm mã màn. |
| Shell — đề xuất UI | admin |
| Feature — đề xuất | features/moderation |
| UC | [UC-54](#uc-54) |
| FR | FR-610 |
| BR | BR-24, BR-34 |

#### S50.1. Tiền điều kiện

- **UC-54:** Admin đã đăng nhập; có đề, phiên bản ngữ pháp, câu hỏi hoặc nhóm câu hỏi để xử lý.

#### S50.2. Bố cục theo DESIGN.md

Hàng hậu kiểm đề/ngữ pháp; panel câu/nhóm riêng hiển thị cờ bị gỡ, lý do và các đề đang chứa đối tượng. Dùng bảng/drawer/dialog từ DESIGN.md, không mẫu ngoài.

#### S50.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| Loại đối tượng | filter/panel | Đề, phiên bản ngữ pháp, câu, nhóm |
| Cờ bị gỡ/lý do | nhãn và textarea | Chỉ Admin đặt/bỏ; không là HIDDEN của câu |
| Đề liên quan | danh sách | Liệt kê đề chứa câu/nhóm, không tự gỡ |
| Hậu kiểm | checklist | Cách đọc, đáp án duy nhất, đúng cấp, tự nhiên, không chép đề thật |

#### S50.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | AI ưu tiên rồi thời gian; đánh dấu đã kiểm, gỡ/khôi phục đề/ngữ pháp đúng vòng đời; đặt/bỏ cờ bị gỡ câu hoặc nhóm qua S61, xem đề liên quan và quyết định gỡ đề. |
| Chặn/vòng đời | Chỉ Admin; câu/nhóm không có vòng đời HIDDEN riêng. Gỡ câu không tự gỡ đề. Không khôi phục phiên bản ngữ pháp cũ đã có bản mới hơn. Đề bài giao OPEN vẫn bắt đầu/nộp được; điểm ngữ pháp bị gỡ bỏ khỏi tiêu chí bài và hàng ôn, giữ mức. |
| Đích | S61 rồi S50; từ báo lỗi quay S46. |

#### S50.5. Tiêu chí nghiệm thu v1.3

- **AC-S50-V13:** Chỉ Admin; câu/nhóm không có vòng đời HIDDEN riêng. Gỡ câu không tự gỡ đề. Không khôi phục phiên bản ngữ pháp cũ đã có bản mới hơn. Đề bài giao OPEN vẫn bắt đầu/nộp được; điểm ngữ pháp bị gỡ bỏ khỏi tiêu chí bài và hàng ôn, giữ mức.
- **AC-S50-ACTION:** AI ưu tiên rồi thời gian; đánh dấu đã kiểm, gỡ/khôi phục đề/ngữ pháp đúng vòng đời; đặt/bỏ cờ bị gỡ câu hoặc nhóm qua S61, xem đề liên quan và quyết định gỡ đề.
- **AC-S50-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S50-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s51"></a>

### S51 — Nhật ký quản trị

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin/audit` |
| Ưu tiên theo phần | Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / A |
| Mục tiêu | Nhật ký quản trị đọc-only: người làm, đối tượng, thời điểm, loại, lý do. |
| Shell — đề xuất UI | admin |
| Feature — đề xuất | features/administration |
| UC | [UC-11](#uc-11) |
| FR | FR-111 |
| BR | BR-34 |

#### S51.1. Tiền điều kiện

- **UC-11:** Admin đã đăng nhập.

#### S51.2. Bố cục và thành phần — đề xuất UI

Bảng nhật ký chỉ đọc; bộ lọc và chi tiết bản ghi.

#### S51.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Người làm, loại thao tác, khoảng thời gian | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Người, lúc, đối tượng, lý do | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S51.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Lọc người/loại/thời gian, xem bản ghi. |
| Chặn/vòng đời | Giữ 180 ngày; không có nút sửa/xóa; hết thời gian giữ do hệ thống xử lý, không phải quyền Admin xóa tay. |
| Đích | Quay S47 hoặc màn quản trị nguồn. |

#### S51.5. Tiêu chí nghiệm thu

- **AC-S51-01:** Không có sửa/xóa log.
- **AC-S51-02:** thời gian lưu 180 ngày.
- **AC-S51-03:** không có kết quả lọc không đồng nghĩa hệ thống chưa ghi nhật ký.
- **AC-S51-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S51-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S51-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s52"></a>

### S52 — Phát âm tiếng Nhật

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/pronunciation` |
| Ưu tiên theo phần | Should / Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Hướng dẫn trường âm, âm ngắt, âm mũi và audio ví dụ Should; bài nghe phân biệt Could. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/resources |
| UC | [UC-20](#uc-20), [UC-34](#uc-34) |
| FR | FR-901, FR-902 |
| BR | BR-15 |

#### S52.1. Tiền điều kiện

- **UC-20:** Đã đăng nhập; có hướng dẫn và audio.
- **UC-34:** Đã đăng nhập; có audio và đáp án cho các cặp âm.

#### S52.2. Bố cục và thành phần — đề xuất UI

Nhóm bài hướng dẫn và audio; bài phân biệt âm nằm cùng trang nếu triển khai.

#### S52.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Trường âm, âm ngắt, âm mũi | bài học Should | Theo UC/BR, không thêm giới hạn ngầm. |
| Audio ví dụ | phát | Theo UC/BR, không thêm giới hạn ngầm. |
| Lựa chọn phân biệt | Could. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S52.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nghe ví dụ, chọn đáp án bài nghe; kết quả tại chỗ. |
| Chặn/vòng đời | Không có microphone/chấm phát âm; audio lỗi cho thử lại; chưa gán XP/tiến độ mới cho bài nghe khi nguồn chưa rõ. |
| Đích | Quay S06; chuyển ôn → S13. |

#### S52.5. Tiêu chí nghiệm thu

- **AC-S52-01:** Không xin microphone hay chấm giọng.
- **AC-S52-02:** lỗi audio có retry.
- **AC-S52-03:** chưa gán XP hoặc tiến độ ngoài nguồn.
- **AC-S52-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S52-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S52-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s53"></a>

### S53 — Nguồn dữ liệu và giấy phép

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/credits` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G, L, T, CM, A |
| Mục tiêu | Trang ghi nguồn dữ liệu, giấy phép và tuyên bố không liên kết tổ chức JLPT. |
| Shell — đề xuất UI | public-proposed |
| Feature — đề xuất | features/resources |
| UC | [UC-21](#uc-21) |
| FR | FR-905 |
| BR | — |

#### S53.1. Tiền điều kiện

- **UC-21:** Trang nguồn dữ liệu được cung cấp.

#### S53.2. Bố cục và thành phần — đề xuất UI

Trang nguồn theo bộ dữ liệu; giấy phép và tuyên bố JLPT rõ; có lối quay về.

#### S53.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Tên bộ dữ liệu, nguồn, giấy phép, phần dữ liệu đã sửa, thông tin ghi công | đọc theo dữ liệu thực tế | Theo UC/BR, không thêm giới hạn ngầm. |
| Tuyên bố không liên kết Japan Foundation/JEES | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S53.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Đọc nguồn, giấy phép, liên kết tham khảo; bổ sung mã còn thiếu trong bộ metadata prototype. |
| Chặn/vòng đời | Must theo FR-905/NFR-09; đề xuất công khai để đáp ứng ghi nguồn, nhưng mức Guest còn cần xác nhận như OI-01. |
| Đích | Footer mọi màn → S53; quay màn trước. |

#### S53.5. Tiêu chí nghiệm thu

- **AC-S53-01:** Không bịa nguồn/giấy phép.
- **AC-S53-02:** không đưa dữ liệu không được phép.
- **AC-S53-03:** quyền công khai đang đề xuất theo OI-01 chứ chưa coi đã duyệt.
- **AC-S53-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S53-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S53-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s54"></a>

### S54 — Tài nguyên tham khảo

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/resources` |
| Ưu tiên theo phần | Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T, CM |
| Mục tiêu | Tài nguyên tham khảo theo cấp; CM có chế độ quản lý. |
| Shell — đề xuất UI | resources |
| Feature — đề xuất | features/resources |
| UC | [UC-58](#uc-58) |
| FR | FR-903 |
| BR | — |

#### S54.1. Tiền điều kiện

- **UC-58:** Đã đăng nhập Content Manager.

#### S54.2. Bố cục và thành phần — đề xuất UI

Danh sách tài nguyên theo cấp; CM có editor tại chỗ; chế độ đọc tách quyền.

#### S54.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Cấp, tên hoặc mô tả, link, nguồn | theo UC-58 | Theo UC/BR, không thêm giới hạn ngầm. |
| Tạo, Sửa, Gỡ | CM | Theo UC/BR, không thêm giới hạn ngầm. |
| Mở tài nguyên | quyền đọc còn cần chốt. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S54.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | CM tạo/sửa/gỡ, nhập nguồn; gỡ khi chủ sở hữu yêu cầu; chế độ Learner xem là đề xuất UI chưa có UC đọc riêng. |
| Chặn/vòng đời | Could; không tải video mạng xã hội; không có mục nguồn rỗng; quyền đọc Learner cần chốt nếu triển khai. |
| Đích | Menu tài nguyên → S54; liên kết tham khảo mở ngoài. |

#### S54.5. Tiêu chí nghiệm thu

- **AC-S54-01:** Nguồn không được rỗng.
- **AC-S54-02:** gỡ theo yêu cầu chủ sở hữu.
- **AC-S54-03:** không tải video mạng xã hội.
- **AC-S54-04:** không tự cấp quyền đọc Learner như yêu cầu đã chốt.
- **AC-S54-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S54-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S54-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s55"></a>

### S55 — Trò chơi Kana

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/kana-game` |
| Ưu tiên theo phần | Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / L, T |
| Mục tiêu | Trò chơi ngắn ôn kana. |
| Shell — đề xuất UI | learner |
| Feature — đề xuất | features/resources |
| UC | [UC-35](#uc-35) |
| FR | FR-904 |
| BR | BR-15, BR-17 |

#### S55.1. Tiền điều kiện

- **UC-35:** Đã đăng nhập; có nội dung trò chơi kana.

#### S55.2. Bố cục và thành phần — đề xuất UI

Thiết lập/chơi/kết quả cùng trang; prompt kana và các lựa chọn dễ thao tác.

#### S55.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung kana | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Chọn đáp án | theo quy tắc quiz | Theo UC/BR, không thêm giới hạn ngầm. |
| Kết quả phiên | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S55.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Bắt đầu, chơi, xem kết quả trong màn; kết quả tính như quiz. |
| Chặn/vòng đời | Could; 4 phương án/đáp án theo BR-15 nếu dùng quiz; XP bị giới hạn, không thêm thưởng chưa có nguồn. |
| Đích | Quay S06/S07; xem tiến độ S24. |

#### S55.5. Tiêu chí nghiệm thu

- **AC-S55-01:** Kết quả tính như quiz.
- **AC-S55-02:** không thưởng vượt BR-17.
- **AC-S55-03:** không tự thêm bảng xếp hạng hoặc cơ chế tiền tệ.
- **AC-S55-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S55-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S55-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s56"></a>

### S56 — Đấu nhóm

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/team-game` |
| Ưu tiên theo phần | Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Thiết lập và phiên đấu nhóm trình chiếu cho Teacher, hai trạng thái trong một trang. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-73](#uc-73) |
| FR | FR-711 |
| BR | — |

#### S56.1. Tiền điều kiện

- **UC-73:** Teacher có quyền hoạt động; có thiết bị trình chiếu và nội dung kana/kanji.

#### S56.2. Bố cục và thành phần — đề xuất UI

Thiết lập đội rồi màn trình chiếu; giao diện tương phản rõ ở khoảng cách xa.

#### S56.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung | kana hoặc kanji | Theo UC/BR, không thêm giới hạn ngầm. |
| Số đội | số nguyên 2–5 | Theo UC/BR, không thêm giới hạn ngầm. |
| Điều khiển phiên, kết quả đội | cơ chế chi tiết còn mở. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S56.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn kana/kanji, 2–5 đội, bắt đầu, hiển thị kết quả phiên. |
| Chặn/vòng đời | Could; không lưu tên cá nhân; không tự gán XP/streak cá nhân; cơ chế điểm/điều khiển cần chốt. |
| Đích | Quay S33/S65. |

#### S56.5. Tiêu chí nghiệm thu

- **AC-S56-01:** Không thu tên cá nhân.
- **AC-S56-02:** không gán XP/streak cá nhân.
- **AC-S56-03:** không tự đặt công thức điểm chưa được chốt.
- **AC-S56-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S56-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S56-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s57"></a>

### S57 — Báo lỗi nội dung

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `:source?dialog=report` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Modal / L, T |
| Mục tiêu | Modal báo lỗi có định danh và loại nội dung nguồn. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/reports |
| UC | [UC-55](#uc-55) |
| FR | FR-208 |
| BR | BR-21 |

#### S57.1. Tiền điều kiện

- **UC-55:** Đã đăng nhập; xác định được kanji, từ, câu hỏi, đề hoặc điểm ngữ pháp.

#### S57.2. Bố cục và thành phần — đề xuất UI

Modal theo nội dung đang xem; định danh nội dung chỉ đọc; form mô tả và CTA.

#### S57.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Loại và mã nội dung | hệ thống gắn, không cho đổi để vượt quyền | Theo UC/BR, không thêm giới hạn ngầm. |
| Mô tả lỗi | textarea | cần nội dung mô tả |
| Người tiếp nhận | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S57.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập mô tả, gửi; kiểm giới hạn OPEN; hiển thị người tiếp nhận theo loại. |
| Chặn/vòng đời | Learner/Teacher; tối đa một OPEN/nội dung; không tự gỡ; khi thi vẫn không lộ đáp án để báo lỗi. |
| Đích | Gửi/hủy → màn nguồn S09/S10/S18/S21/S22 theo quyền xem. |

#### S57.5. Tiêu chí nghiệm thu

- **AC-S57-01:** Một OPEN/người/nội dung.
- **AC-S57-02:** không tự ẩn.
- **AC-S57-03:** báo lỗi khi thi không lộ đáp án.
- **AC-S57-04:** lỗi gửi giữ mô tả.
- **AC-S57-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S57-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S57-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s58"></a>

### S58 — Gửi góp ý

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `:source?dialog=feedback` |
| Ưu tiên theo phần | Could |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Modal / L, T, CM, A |
| Mục tiêu | Modal góp ý chung dùng từ menu trợ giúp/cài đặt. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/reports |
| UC | [UC-12](#uc-12) |
| FR | FR-112 |
| BR | BR-21 |

#### S58.1. Tiền điều kiện

- **UC-12:** Có phiên hợp lệ.

#### S58.2. Bố cục và thành phần — đề xuất UI

Modal góp ý chung; mô tả ngắn người tiếp nhận; form và footer hủy/gửi.

#### S58.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Nội dung góp ý | textarea | cần nội dung để xử lý |
| Trạng thái gửi | đọc. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S58.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập và gửi góp ý OPEN cho CM; hủy đóng modal. |
| Chặn/vòng đời | Could; người đã đăng nhập; lưu lỗi giữ nội dung nhập, không báo gửi thành công giả. |
| Đích | Đóng → màn mở, thường S25. |

#### S58.5. Tiêu chí nghiệm thu

- **AC-S58-01:** Chỉ người đăng nhập.
- **AC-S58-02:** gửi OPEN tới CM.
- **AC-S58-03:** không tự áp giới hạn một OPEN/nội dung cho góp ý chung.
- **AC-S58-04:** lỗi giữ nội dung.
- **AC-S58-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S58-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S58-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s59"></a>

### S59 — Tham gia lớp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/classes?dialog=join` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Dialog / L, T |
| Mục tiêu | Dialog nhập mã và xem trước quyền dữ liệu trước khi tham gia. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/classes |
| UC | [UC-64](#uc-64) |
| FR | FR-705 |
| BR | BR-30, BR-31, BR-33 |

#### S59.1. Tiền điều kiện

- **UC-64:** Đã đăng nhập; lớp ACTIVE, dưới 50 học viên và người học không bị chặn.

#### S59.2. Bố cục và thành phần — đề xuất UI

Dialog hai bước nhập mã và xác nhận dữ liệu chia sẻ; không tham gia ở bước xem trước.

#### S59.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Mã lớp | text | 6 ký tự |
| Thông tin lớp | đọc sau kiểm mã | Theo UC/BR, không thêm giới hạn ngầm. |
| Thông báo chia sẻ bài làm, streak, % cấp | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Đồng ý tham gia | hành động chủ động. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S59.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập mã 6 ký tự; xác thực lớp; thông báo Teacher thấy bài làm/streak/% thuộc; đồng ý tham gia. |
| Chặn/vòng đời | Lớp ACTIVE, <50 người, không bị chặn, không là chủ lớp; mã cũ/sai/đầy/bị xóa chưa bỏ chặn thì từ chối; chưa đồng ý không tạo thành viên. |
| Đích | Thành công → S31; hủy → S30. |

#### S59.5. Tiêu chí nghiệm thu

- **AC-S59-01:** Không chủ lớp, không bị chặn, ACTIVE, dưới 50.
- **AC-S59-02:** kiểm lại khi xác nhận.
- **AC-S59-03:** chưa đồng ý không tạo thành viên.
- **AC-S59-04:** nhận bài OPEN đang có.
- **AC-S59-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S59-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S59-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s60"></a>

### S60 — Tạo / sửa lớp

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `:source?dialog=class` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Modal / T |
| Mục tiêu | Modal tạo/sửa lớp chỉ Teacher sở hữu. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/classes |
| UC | [UC-63](#uc-63) |
| FR | FR-704 |
| BR | BR-28, BR-30 |

#### S60.1. Tiền điều kiện

- **UC-63:** Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp.

#### S60.2. Bố cục và thành phần — đề xuất UI

Modal tạo/sửa lớp; nhãn ngữ cảnh và đối tượng lớp rõ.

#### S60.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Thông tin lớp | form theo UC-63 | tập trường chi tiết cần thiết kế tiếp |
| Chủ lớp, mã 6 ký tự | hệ thống gắn. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S60.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập thông tin lớp; lưu; tạo mới sinh mã 6 ký tự; xem mã ở chi tiết lớp. |
| Chặn/vòng đời | Không sửa lớp người khác; Teacher tạm ngưng không dùng chức năng; không tự thêm trường bắt buộc nghiệp vụ chưa được đặc tả. |
| Đích | Tạo/sửa thành công → S66; hủy → S65/S66. |

#### S60.5. Tiêu chí nghiệm thu

- **AC-S60-01:** Không tự đặt thêm điều kiện trường bắt buộc.
- **AC-S60-02:** chỉ chủ lớp hoạt động.
- **AC-S60-03:** tạo xong mở S66 và mã do hệ thống sinh.
- **AC-S60-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S60-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S60-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s61"></a>

### S61 — Xác nhận thao tác

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `:source?dialog=confirm` |
| Ưu tiên theo phần | Must / Should |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Dialog / L, T, CM, A |
| Mục tiêu | Dialog xác nhận dùng lại theo ngữ cảnh; có mode đặc biệt hủy yêu cầu xóa sau đăng nhập. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/dashboards |
| UC | [UC-08](#uc-08), [UC-39](#uc-39), [UC-53](#uc-53), [UC-59](#uc-59), [UC-61](#uc-61), [UC-63](#uc-63), [UC-65](#uc-65), [UC-66](#uc-66), [UC-68](#uc-68), [UC-47](#uc-47), [UC-50](#uc-50), [UC-54](#uc-54), [UC-67](#uc-67) |
| FR | FR-108, FR-606, FR-607, FR-701, FR-702, FR-704, FR-705, FR-706, FR-501, FR-603, FR-610 |
| BR | BR-03, BR-09, BR-10, BR-13, BR-24, BR-26, BR-28, BR-29, BR-30, BR-31, BR-33, BR-34 |

#### S61.1. Tiền điều kiện

- **UC-08:** Yêu cầu xóa: tài khoản ACTIVE. Hủy xóa: PENDING_DELETION còn trong 30 ngày.
- **UC-39:** Có lượt IN_PROGRESS thuộc Learner.
- **UC-53:** Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3.
- **UC-59:** Tài khoản Learner ACTIVE; nộp mới không có đơn PENDING/APPROVED/SUSPENDED.
- **UC-61:** Admin đã đăng nhập; đối tượng ở APPROVED hoặc SUSPENDED tương ứng.
- **UC-63:** Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp.
- **UC-65:** Đã đăng nhập; đang là thành viên lớp.
- **UC-66:** Teacher có quyền hoạt động và sở hữu lớp.
- **UC-68:** Teacher có quyền sở hữu; bài giao OPEN.
- **UC-47:** Điểm ngữ pháp đã đăng hoặc bị gỡ tồn tại; đã đăng nhập đúng quyền.
- **UC-50:** Đã đăng nhập; có câu hỏi/nhóm để chọn.
- **UC-54:** Admin đã đăng nhập; có đề, phiên bản ngữ pháp, câu hỏi hoặc nhóm câu hỏi để xử lý.
- **UC-67:** Teacher sở hữu lớp ACTIVE, không bị tạm ngưng.

#### S61.2. Bố cục và thành phần — đề xuất UI

Dialog theo ngữ cảnh; nêu đối tượng, hậu quả, lý do và nút có tên hành động.

#### S61.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| actionKind/target | read-only | Đối tượng đúng quyền |
| Lý do | textarea | Bắt buộc gỡ/từ chối/tạm ngưng |
| Xóa DRAFT | mode | Đề/phiên bản ngữ pháp DRAFT |
| Gỡ câu/nhóm | mode | Đặt/bỏ cờ bị gỡ, không chuyển HIDDEN |
| Hủy xóa tài khoản | mandatory gate | Không hủy phải đăng xuất |

#### S61.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Hành động/đối tượng/hậu quả rõ; lý do bắt buộc gỡ/từ chối/tạm ngưng. Thêm mode xóa đề/phiên bản DRAFT, đặt/bỏ cờ bị gỡ câu/nhóm và sửa hạn OPEN khi cần xác nhận; quyền và state kiểm lại, không mở lại CLOSED. |
| Chặn/vòng đời | Không dùng nút hủy chung để vượt cổng xóa; không có chuyển trạng thái ngoài vòng đời; không coi dialog là quyền Admin cho mọi actor. |
| Đích | Xác nhận → màn nguồn cập nhật; hủy → màn nguồn; mode PENDING_DELETION không hủy xóa thì kết thúc phiên. |

#### S61.5. Tiêu chí nghiệm thu v1.3

- **AC-S61-V13:** Không dùng nút hủy chung để vượt cổng xóa; không có chuyển trạng thái ngoài vòng đời; không coi dialog là quyền Admin cho mọi actor.
- **AC-S61-ACTION:** Hành động/đối tượng/hậu quả rõ; lý do bắt buộc gỡ/từ chối/tạm ngưng. Thêm mode xóa đề/phiên bản DRAFT, đặt/bỏ cờ bị gỡ câu/nhóm và sửa hạn OPEN khi cần xác nhận; quyền và state kiểm lại, không mở lại CLOSED.
- **AC-S61-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S61-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="s62"></a>

### S62 — Nhập dữ liệu và báo cáo

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/content/dictionary?dialog=import` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Modal / CM |
| Mục tiêu | Modal nhập CSV/JSON và xem báo cáo từng dòng. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/dictionary |
| UC | [UC-42](#uc-42) |
| FR | FR-206 |
| BR | BR-19, BR-20 |

#### S62.1. Tiền điều kiện

- **UC-42:** Đã đăng nhập Content Manager; có tệp CSV/JSON.

#### S62.2. Bố cục và thành phần — đề xuất UI

Modal chọn file; tiến trình; báo cáo nhập tổng và từng dòng.

#### S62.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| File | CSV hoặc JSON | Theo UC/BR, không thêm giới hạn ngầm. |
| Báo cáo | số tạo, cập nhật, bỏ qua và lỗi từng dòng | Theo UC/BR, không thêm giới hạn ngầm. |
| Chi tiết lỗi | dòng, trường, lý do theo kết quả hệ thống. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S62.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Chọn tệp, thực hiện nhập; hiển thị số thành công/cập nhật/bỏ qua và lý do; dòng sai không chặn dòng hợp lệ. |
| Chặn/vòng đời | Không ghi đè trường sửa tay/xác nhận; trùng danh sách chọn N5; không xóa tiến độ; lịch sử ghi cho thay đổi nhập. |
| Đích | Đóng → S37 làm mới; sửa mục → S38. |

#### S62.5. Tiêu chí nghiệm thu

- **AC-S62-01:** Dòng sai không chặn dòng đúng.
- **AC-S62-02:** giữ trường sửa tay/xác nhận và tiến độ.
- **AC-S62-03:** trùng cấp lấy N5.
- **AC-S62-04:** thay đổi nhập có lịch sử.
- **AC-S62-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S62-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S62-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s63"></a>

### S63 — Tạo tài khoản nội bộ

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/admin/accounts?dialog=account` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Modal / A |
| Mục tiêu | Modal Admin tạo tài khoản Content Manager/Admin riêng. |
| Shell — đề xuất UI | dialog |
| Feature — đề xuất | features/account |
| UC | [UC-10](#uc-10) |
| FR | FR-110 |
| BR | BR-02, BR-04, BR-09, BR-34 |

#### S63.1. Tiền điều kiện

- **UC-10:** Admin đã đăng nhập.

#### S63.2. Bố cục và thành phần — đề xuất UI

Modal tạo tài khoản nhân sự; cảnh báo tài khoản riêng và bắt đổi mật khẩu lần đầu.

#### S63.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Họ tên, email, mật khẩu khởi tạo | thiết kế theo UC-10, BR-06 | Theo UC/BR, không thêm giới hạn ngầm. |
| Vai trò | chỉ CM hoặc Admin | Theo UC/BR, không thêm giới hạn ngầm. |
| Yêu cầu đổi mật khẩu | thuộc tính hệ thống. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S63.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Họ tên/email/thông tin mật khẩu theo thiết kế; chọn đúng hai role nhân sự; lưu và thông báo yêu cầu đổi lần đầu. |
| Chặn/vòng đời | Email duy nhất; không biến Learner hiện có thành nhân sự; mật khẩu hợp lệ; chưa có quy định gửi mật khẩu qua email nên không tự thêm. |
| Đích | Thành công/hủy → S48. |

#### S63.5. Tiêu chí nghiệm thu

- **AC-S63-01:** Email duy nhất.
- **AC-S63-02:** không chuyển Learner hiện có thành nhân sự.
- **AC-S63-03:** không tự thêm gửi mật khẩu qua email.
- **AC-S63-04:** không hiện mật khẩu trong danh sách sau tạo.
- **AC-S63-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S63-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S63-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s64"></a>

### S64 — Quên mật khẩu

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/forgot-password` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / G |
| Mục tiêu | Bước yêu cầu OTP bằng email, tách khỏi bước xác thực/đặt lại mật khẩu S04. |
| Shell — đề xuất UI | auth |
| Feature — đề xuất | features/account |
| UC | [UC-05](#uc-05) |
| FR | FR-105 |
| BR | BR-05, BR-06, BR-07 |

#### S64.1. Tiền điều kiện

- **UC-05:** Người dùng truy cập chức năng quên mật khẩu.

#### S64.2. Bố cục và thành phần — đề xuất UI

Form email độc lập; phản hồi chung và link quay đăng nhập.

#### S64.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Email | email | bắt buộc đúng định dạng |
| Gửi OTP | hành động | Theo UC/BR, không thêm giới hạn ngầm. |
| Phản hồi | không tiết lộ email tồn tại. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S64.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Nhập email, gửi yêu cầu; luôn phản hồi chung không tiết lộ tồn tại. |
| Chặn/vòng đời | Email không tồn tại vẫn cùng cách phản hồi; email lỗi không xác nhận đã đổi mật khẩu; không dựng bước xác minh email riêng lúc đăng ký. |
| Đích | Tiếp tục → S04; quay S02. |

#### S64.5. Tiêu chí nghiệm thu

- **AC-S64-01:** Email tồn tại và không tồn tại cùng cách phản hồi.
- **AC-S64-02:** chuyển S04 không đồng nghĩa OTP đã xác thực hay mật khẩu đã đổi.
- **AC-S64-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S64-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S64-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s65"></a>

### S65 — Lớp đang giảng dạy

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/classes` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Danh sách lớp giảng dạy ACTIVE/ARCHIVED của Teacher. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-63](#uc-63) |
| FR | FR-704 |
| BR | BR-28, BR-30 |

#### S65.1. Tiền điều kiện

- **UC-63:** Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp.

#### S65.2. Bố cục và thành phần — đề xuất UI

Danh sách lớp sở hữu; tabs ACTIVE/ARCHIVED; CTA tạo lớp.

#### S65.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Trạng thái lớp | filter | Theo UC/BR, không thêm giới hạn ngầm. |
| Thông tin lớp | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Tạo, Mở, Lưu trữ, Khôi phục | đúng điều kiện. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S65.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Tạo lớp, mở lớp, khôi phục/lưu trữ theo quyền; truy cập trực tiếp qua menu dù dashboard S33 chưa triển khai. |
| Chặn/vòng đời | Teacher được khôi phục vẫn thấy lớp ARCHIVED; không tự mở lại; Teacher không sở hữu không thấy lớp. |
| Đích | Tạo → S60; chi tiết → S66; xác nhận → S61. |

#### S65.5. Tiêu chí nghiệm thu

- **AC-S65-01:** Không thấy lớp Teacher khác.
- **AC-S65-02:** khôi phục Teacher không tự đổi trạng thái lớp.
- **AC-S65-03:** S65 Must truy cập không cần dashboard Should.
- **AC-S65-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S65-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S65-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s66"></a>

### S66 — Quản lý lớp giảng dạy

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/classes/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Chi tiết lớp giảng dạy: học viên, mã tham gia, bài giao và trạng thái lớp. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-63](#uc-63), [UC-66](#uc-66), [UC-67](#uc-67), [UC-71](#uc-71) |
| FR | FR-704, FR-705, FR-706, FR-709 |
| BR | BR-28, BR-30, BR-31, BR-33 |

#### S66.1. Tiền điều kiện

- **UC-63:** Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp.
- **UC-66:** Teacher có quyền hoạt động và sở hữu lớp.
- **UC-67:** Teacher sở hữu lớp ACTIVE, không bị tạm ngưng.
- **UC-71:** Teacher có quyền truy cập lớp mình sở hữu.

#### S66.2. Bố cục và thành phần — đề xuất UI

Header lớp và mã; tabs học viên/bài giao; vùng thao tác lớp rõ hậu quả.

#### S66.3. Dữ liệu và control

Control là đề xuất trình bày dữ liệu nguồn. Chỉ ràng buộc có FR/BR/UC mới là nghiệp vụ bắt buộc; tập trường chưa rõ được giữ để chốt, chưa thành hợp đồng API.

| Dữ liệu / control | Kiểu / cách thể hiện | Ràng buộc / phạm vi |
|---|---|---|
| Mã tham gia | đọc | Theo UC/BR, không thêm giới hạn ngầm. |
| Học viên, đã rời, bị chặn | danh sách đúng quyền | Theo UC/BR, không thêm giới hạn ngầm. |
| Bài giao | danh sách | Theo UC/BR, không thêm giới hạn ngầm. |
| Đổi mã, Sửa, Lưu trữ, Khôi phục, Xóa học viên, Bỏ chặn | xác nhận phù hợp. | Theo UC/BR, không thêm giới hạn ngầm. |

#### S66.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Đổi mã, sửa/lưu trữ/khôi phục; xóa/bỏ chặn học viên; tạo bài; mở bảng điểm; hành động ảnh hưởng dùng S61. |
| Chặn/vòng đời | ARCHIVED không nhận bài/thành viên; lưu trữ tự đóng bài OPEN; bỏ chặn không tự thêm lại; kết quả cũ có nhãn rời lớp. |
| Đích | S60, S61, S34, S67, S35. |

#### S66.5. Tiêu chí nghiệm thu

- **AC-S66-01:** Đổi mã làm mã cũ vô hiệu.
- **AC-S66-02:** lưu trữ đóng bài OPEN.
- **AC-S66-03:** khôi phục không mở lại bài.
- **AC-S66-04:** bỏ chặn không tự thêm thành viên.
- **AC-S66-05:** không giao/nhận thành viên mới khi ARCHIVED.
- **AC-S66-ACCESS:** Đúng quyền trên bản ghi khi mở URL trực tiếp, qua thông báo hoặc quyền thay đổi trong lúc xem.
- **AC-S66-STATE:** Loading/lỗi/rỗng không giả thành dữ liệu thành công; thao tác gửi lặp nếu có không tạo thay đổi trùng.
- **AC-S66-RESP:** Tại 360 px vẫn đọc/thao tác được nội dung, lỗi và CTA; kiểm bàn phím/audio/canvas khi có.

<a id="s67"></a>

### S67 — Chi tiết bài giao của giáo viên

| Định tuyến | Theo nguồn |
|---|---|
| Route đề xuất | `/teacher/assignments/:id` |
| Ưu tiên theo phần | Must |

| Thuộc tính | Đặc tả |
|---|---|
| Loại/quyền | Page / T |
| Mục tiêu | Chi tiết bài giao Teacher:nội dung, hạn hiện hành, OPEN/CLOSED, tiêu chí bộ ngữ pháp có mục bị gỡ, tiến độ/kết quả. |
| Shell — đề xuất UI | teacher |
| Feature — đề xuất | features/classes |
| UC | [UC-67](#uc-67), [UC-68](#uc-68), [UC-71](#uc-71), [UC-72](#uc-72) |
| FR | FR-706, FR-709 |
| BR | BR-30, BR-31, BR-33 |

#### S67.1. Tiền điều kiện

- **UC-67:** Teacher sở hữu lớp ACTIVE, không bị tạm ngưng.
- **UC-68:** Teacher có quyền sở hữu; bài giao OPEN.
- **UC-71:** Teacher có quyền truy cập lớp mình sở hữu.
- **UC-72:** Teacher có quyền xem kết quả lớp mình.

#### S67.2. Bố cục theo DESIGN.md

Chi tiết bài giao Teacher; hạn hiện hành và form Sửa hạn chỉ OPEN; bảng trạng thái, tiêu chí và cảnh báo nội dung bị gỡ.

#### S67.3. Dữ liệu và control

| Dữ liệu | Control | Ràng buộc |
|---|---|---|
| Hạn hiện hành | datetime đọc | Giờ Việt Nam |
| Sửa hạn | datetime form | Chỉ OPEN; hạn mới tương lai |
| Trạng thái/cờ Trễ | nhãn | CLOSED không mở lại |
| Tiêu chí ngữ pháp | danh sách | Bỏ mục đang bị gỡ; trường hợp rỗng OI-08 |

#### S67.4. Thao tác và trạng thái

| Nội dung | Hành vi v1.3 |
|---|---|
| Thao tác | Theo dõi, nhận xét/xuất CSV; sửa hạn khi OPEN bằng form tại chỗ, hạn mới tương lai; đóng qua S61; đề bị gỡ chỉ cảnh báo để Teacher quyết định đóng. |
| Chặn/vòng đời | Quá hạn không tự CLOSED; CLOSED không mở lại, muốn giao tiếp tạo bài mới. Lượt làm/nộp sau CLOSED không tính; đề bị gỡ bài OPEN vẫn mở/nộp mới; điểm ngữ pháp đang bị gỡ không tính tiêu chí. |
| Đích | S61, S35, S66. |

#### S67.5. Tiêu chí nghiệm thu v1.3

- **AC-S67-V13:** Quá hạn không tự CLOSED; CLOSED không mở lại, muốn giao tiếp tạo bài mới. Lượt làm/nộp sau CLOSED không tính; đề bị gỡ bài OPEN vẫn mở/nộp mới; điểm ngữ pháp đang bị gỡ không tính tiêu chí.
- **AC-S67-ACTION:** Theo dõi, nhận xét/xuất CSV; sửa hạn khi OPEN bằng form tại chỗ, hạn mới tương lai; đóng qua S61; đề bị gỡ chỉ cảnh báo để Teacher quyết định đóng.
- **AC-S67-ACCESS:** Kiểm quyền trên bản ghi và trạng thái mới nhất trước khi gửi; retry không nhân đôi dữ liệu.
- **AC-S67-VISUAL:** Đúng tokens DESIGN.md; 360 px, keyboard và trạng thái loading/lỗi phù hợp.

<a id="special"></a>

## 5. Hợp đồng đặc biệt v1.3

- Xóa DRAFT tại S42/S43 và S44/S45 qua S61; chỉ đúng loại/role/trạng thái. DRAFT chưa đăng không cần giữ lịch sử theo mục 6.3. Không suy diễn xóa câu/nhóm hoặc xóa bản đã đăng.
- S50 gỡ/bỏ cờ câu/nhóm với lý do; hiển thị các đề chứa chúng để Admin quyết định. Không tự gỡ đề. Câu/nhóm không có vòng đời HIDDEN riêng.
- S32→S21 có assignment context đúng quyền: đề bị gỡ đang được dùng trong bài OPEN vẫn cho học viên bắt đầu và nộp lượt mới. Kho chung vẫn chặn lượt mới từ HIDDEN/ARCHIVED; không biến ngoại lệ lớp thành quyền công khai.
- S67 cho Teacher sở hữu sửa hạn khi OPEN, hạn mới tương lai. CLOSED không mở lại, muốn giao tiếp tạo bài mới; lượt làm/nộp sau đóng không tính cho bài giao.
- Điểm ngữ pháp đang bị gỡ bỏ khỏi tiêu chí bộ bài; giữ mức theo mã điểm. Không tự SUBMITTED bộ không còn mục hoặc thu hồi kết quả sau khôi phục khi luật chưa chốt OI-08/09.
- Ngữ pháp có cấp và số thứ tự bài trong cấp; không chủ đề kanji/từ. Bài tập riêng phiên bản, không ngân hàng câu đề/không trường phần. Bản PUBLISHED/HIDDEN/ARCHIVED chỉ đọc; đăng mới thay bản cũ PUBLISHED/HIDDEN thành ARCHIVED.
- S61 cổng hủy xóa tài khoản không dùng Escape/backdrop để vượt; chỉ hủy xóa mới ACTIVE, không hủy phải đăng xuất. Dialog thường theo focus/Escape DESIGN.md.
- Timer thi theo hệ thống, không reset do refresh; rời trang không dừng giờ; Thi thử không đáp án trước nộp cả đề. Luyện không đỗ/trượt. Điểm hai phần đầu/120, Nghe/60, tổng180 theo BR-25.

### 5.1. Vòng đời

| Đối tượng | Chuyển trạng thái hợp lệ |
|---|---|
| Tài khoản | Tạo → ACTIVE; ACTIVE ↔ INACTIVE qua Admin; ACTIVE → PENDING_DELETION; PENDING_DELETION → ACTIVE khi hủy trong 30 ngày; PENDING_DELETION → DELETED sau 30 ngày. |
| Đơn giáo viên | Tạo → PENDING; PENDING → APPROVED/REJECTED/WITHDRAWN; APPROVED → SUSPENDED; SUSPENDED → APPROVED. |
| Đề / phiên bản ngữ pháp | Tạo → DRAFT; DRAFT → xóa hoặc PUBLISHED; PUBLISHED → HIDDEN/ARCHIVED; HIDDEN → PUBLISHED khi khôi phục hợp lệ. Riêng ngữ pháp: HIDDEN → ARCHIVED khi có bản mới; không khôi phục bản cũ đã có bản mới hơn được đăng. Không áp cho đề sinh riêng. |
| Câu hỏi / nhóm câu hỏi | Không có vòng đời nội dung riêng; cờ bị gỡ + lý do do Admin đặt/bỏ. Không tự gỡ đề đang chứa chúng. |
| Lượt làm đề | Tạo → IN_PROGRESS; IN_PROGRESS → SUBMITTED hoặc ABANDONED. |
| Lớp | Tạo → ACTIVE; ACTIVE ↔ ARCHIVED, chỉ khôi phục khi Teacher không bị tạm ngưng. |
| Bài giao | Tạo → OPEN; OPEN → CLOSED. |
| Bài làm | Tạo → NOT_STARTED; NOT_STARTED → IN_PROGRESS; NOT_STARTED/IN_PROGRESS → SUBMITTED hoặc MISSED theo điều kiện. |
| Báo lỗi / góp ý | Tạo → OPEN; OPEN → RESOLVED hoặc DISMISSED, phải có ghi chú. |

Khóa tạm và cờ email xác minh là thuộc tính tài khoản. Đã kiểm/chưa hậu kiểm là thuộc tính nội dung. Trễ là cờ bài làm. Không biến các cờ này thành trạng thái vòng đời mới. Chuyển trạng thái ngoài bảng nguồn bị chặn.

<a id="architecture"></a>

## 6. Phân công kiến trúc theo D-10 và tiêu chuẩn source

app điều phối router/providers/guard; feature giữ logic và API riêng; shared giữ control/layout tổng quát, không phụ thuộc ngược feature. Chỉ tạo module có nhu cầu thật, public API rõ, không deep import hoặc vòng lặp. Không tạo source trong tác vụ này.

| Chủ sở hữu | Hợp đồng dùng chung |
|---|---|
| BF-01 | Đăng nhập, phân quyền, thông báo app, nhật ký; duyệt/từ chối đơn Teacher |
| BF-02 | Bộ chấm nét, kana/kanji writing, quiz, mức thuộc, Leitner, XP, streak; học/ôn ngữ pháp |
| BF-03 | Dữ liệu kanji/từ/chủ đề, viết cả từ dùng BF-02, báo lỗi mọi loại; gọi BF-04 để gỡ |
| BF-04 | Soạn/đăng ngữ pháp/đề, hậu kiểm/gỡ/khôi phục, cờ câu/nhóm, làm đề và điểm |
| BF-05 | Lớp, bài giao, đề tự sinh, kết quả lớp, tạm ngưng/khôi phục Teacher |

Tên feature trong từng màn là đề xuất frontend, không tự thay quyền sở hữu API D-10. Các feature phối hợp qua public API/composition; không viết lại bộ chấm nét hoặc bảng tiến độ ở từng luồng.

<a id="traceability"></a>

## 7. Truy vết

### 7.1. FR → màn/tự động

| FR | Ưu tiên nguồn | Screen / vị trí thể hiện |
|---|---|---|
| FR-101 | Must | S03 |
| FR-102 | Must | S02 |
| FR-103 | Should | S02, S03 |
| FR-104 | Must | S25 |
| FR-105 | Must | S04, S64 |
| FR-106 | Must | S25 |
| FR-107 | Must | S05, S25 |
| FR-108 | Should | S25, S61 |
| FR-109 | Could | S25 |
| FR-110 | Must | S48, S63 |
| FR-111 | Should | S51 |
| FR-112 | Could | S46, S58 |
| FR-201 | Must | S07, S09 |
| FR-202 | Must | S08 |
| FR-203 | Must | S09 |
| FR-204 | Must | S10 |
| FR-205 | Must | S11 |
| FR-206 | Must | S37, S62 |
| FR-207 | Must | S37, S38 |
| FR-208 | Must | S46, S57 |
| FR-209 | Could | S09, S37, S38 |
| FR-210 | Must | S39 |
| FR-301 | Must | S12 |
| FR-302 | Must | S12 |
| FR-303 | Should | S12 |
| FR-304 | Should | S12 |
| FR-305 | Must | S12 |
| FR-306 | Must | S12 |
| FR-307 | Could | S12 |
| FR-401 | Must | S14, S15, S16 |
| FR-402 | Must | S14, S15, S16 |
| FR-403 | Must | S13 |
| FR-404 | Must | S07, S11, S13, S24 |
| FR-405 | Must | S14, S15, S16 |
| FR-501 | Must | S44, S45; v1.3: Content Manager soạn điểm ngữ pháp: cấp, số thứ tự bài trong cấp, cấu trúc, giải thích, ví dụ có furigana, nguồn; xóa phiên bản nháp |
| FR-502 | Must | S44, S45 |
| FR-503 | Must | S17, S18 |
| FR-505 | Must | S44, S45 |
| FR-601 | Must | S40, S41 |
| FR-602 | Must | S40, S41 |
| FR-603 | Must | S42, S43; v1.3: Content Manager tạo đề: cấp, loại (đầy đủ hoặc rút gọn), thời gian từng phần, chọn câu và nhóm câu cho từng phần; xóa đề nháp |
| FR-604 | Must | S42, S43, S44, S45 |
| FR-605 | Must | S40, S41, S42, S43 |
| FR-606 | Should | S42, S43, S44, S61 |
| FR-607 | Must | S19, S20, S21, S61 |
| FR-608 | Must | S19, S20, S21, S22, S23 |
| FR-609 | Should | S23 |
| FR-610 | Must | S50; v1.3: Admin xem hàng chờ hậu kiểm (lọc chưa hậu kiểm, nguồn AI hỗ trợ), kiểm theo danh sách ở BF-04, đánh dấu đã kiểm, gỡ kèm lý do (cả câu hỏi và nhóm câu hỏi riêng lẻ), khôi phục nội dung gỡ nhầm |
| FR-701 | Must | S29, S61 |
| FR-702 | Must | S49, S61 |
| FR-703 | Should | S27, S28 |
| FR-704 | Must | S60, S61, S65, S66 |
| FR-705 | Must | S30, S31, S59, S61, S66 |
| FR-706 | Must | S34, S61, S66, S67; v1.3: Teacher giao bài cho lớp kèm hạn nộp: bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp; sửa hạn nộp khi bài còn OPEN; Teacher đóng bài giao |
| FR-707 | Should | S34 |
| FR-708 | Must | S30, S31, S32 |
| FR-709 | Must | S35, S66, S67 |
| FR-710 | Could | Không có màn riêng: tác vụ email sau S34 tạo bài và trước hạn 24 giờ; nội dung dẫn về S32. Lỗi ghi log, không hủy bài. S26 là thông báo trong ứng dụng theo FR-809, không phải hộp email. |
| FR-711 | Could | S56 |
| FR-801 | Must | S06, S24 |
| FR-802 | Should | S06, S24 |
| FR-803 | Could | S24 |
| FR-804 | Should | S24 |
| FR-805 | Must | S06, S24 |
| FR-806 | Should | S33 |
| FR-807 | Should | S36 |
| FR-808 | Must | S47 |
| FR-809 | Must | S26 |
| FR-901 | Should | S52 |
| FR-902 | Could | S52 |
| FR-903 | Could | S54 |
| FR-904 | Could | S55 |
| FR-905 | Must | S53 |

### 7.2. UC → màn

| UC | Màn |
|---|---|
| UC-01 | S01, S03 |
| UC-02 | S02 |
| UC-03 | S02, S03 |
| UC-04 | S25 |
| UC-05 | S04, S64 |
| UC-06 | S25 |
| UC-07 | S05, S25 |
| UC-08 | S25, S61 |
| UC-09 | S25 |
| UC-10 | S48, S63 |
| UC-11 | S51 |
| UC-12 | S58 |
| UC-13 | S46 |
| UC-14 | S07, S09 |
| UC-15 | S01, S08 |
| UC-16 | S09 |
| UC-17 | S10 |
| UC-18 | S11 |
| UC-19 | S09 |
| UC-20 | S52 |
| UC-21 | S53 |
| UC-22 | S01, S12 |
| UC-23 | S12 |
| UC-24 | S12 |
| UC-25 | S12 |
| UC-26 | S12 |
| UC-27 | S12 |
| UC-28 | S14, S15, S16 |
| UC-29 | S14, S15, S16 |
| UC-30 | S13 |
| UC-31 | S07, S11, S13, S24 |
| UC-32 | S14, S15, S16 |
| UC-33 | S17, S18 |
| UC-34 | S52 |
| UC-35 | S55 |
| UC-36 | S19, S20, S21 |
| UC-37 | S19, S20, S21 |
| UC-38 | S20, S21 |
| UC-39 | S20, S21, S61 |
| UC-40 | S22, S23 |
| UC-41 | S23 |
| UC-42 | S37, S62 |
| UC-43 | S37, S38 |
| UC-44 | S37, S38 |
| UC-45 | S39 |
| UC-46 | S44, S45 |
| UC-47 | S44, S45, S61 |
| UC-48 | S40, S41 |
| UC-49 | S40, S41 |
| UC-50 | S42, S43, S61 |
| UC-51 | S42, S43, S44, S45 |
| UC-52 | S40, S41, S42, S43 |
| UC-53 | S42, S43, S44, S61 |
| UC-54 | S50, S61 |
| UC-55 | S57 |
| UC-56 | S46 |
| UC-57 | S46 |
| UC-58 | S54 |
| UC-59 | S29, S61 |
| UC-60 | S49 |
| UC-61 | S49, S61 |
| UC-62 | S01, S27, S28 |
| UC-63 | S60, S61, S65, S66 |
| UC-64 | S30, S31, S59 |
| UC-65 | S30, S31, S61 |
| UC-66 | S61, S66 |
| UC-67 | S34, S61, S66, S67 |
| UC-68 | S61, S67 |
| UC-69 | S34 |
| UC-70 | S30, S31, S32 |
| UC-71 | S35, S66, S67 |
| UC-72 | S35, S67 |
| UC-73 | S56 |
| UC-74 | S06, S24 |
| UC-75 | S06, S24 |
| UC-76 | S24 |
| UC-77 | S24 |
| UC-78 | S33 |
| UC-79 | S36 |
| UC-80 | S47 |
| UC-81 | S26 |

### 7.3. NFR

| NFR | Áp dụng và tiêu chí |
|---|---|
| NFR-01 | Tra cứu/chi tiết p95 dưới 1 giây; dữ liệu nét một chữ tải dưới 300 ms; kiểm với đủ dữ liệu N5–N4 và 1.000 Learner giả lập. |
| NFR-02 | HTTPS, mật khẩu bcrypt, access token hạn ngắn; kiểm quyền theo bản ghi; không trả đáp án đúng khi Thi thử đang làm; kiểm kịch bản liên kết Google chống chiếm tài khoản. |
| NFR-03 | Thực thi BR; gửi lặp kết quả luyện/nộp không tạo bản ghi trùng; email lỗi ghi log, không hủy thao tác. |
| NFR-04 | AWS/Azure, CSDL managed và sao lưu hằng ngày; bí mật ở GitHub Secrets; ảnh/audio ở object storage. |
| NFR-05 | Giao diện tiếng Việt, Chrome/Edge/Safari mới, từ 360 px; viết bằng chuột/tay/bút; font Nhật đúng; audio không phụ thuộc giọng cài trên máy. |
| NFR-06 | Lưu UTC, tính ngày/hiển thị theo Việt Nam; kiểm mốc 0 giờ cho streak và hạn ôn. |
| NFR-07 | OpenAPI trước code; lỗi `{error_code, message, request_id}`; CI kiểm endpoint và test mỗi PR. |
| NFR-08 | Chỉ dữ liệu cá nhân cần thiết; ảnh JPG/PNG tối đa 2 MB và kiểm theo nội dung; audio câu hỏi MP3 tối đa 5 MB; xóa tài khoản sau 30 ngày; log 180 ngày. |
| NFR-09 | Dữ liệu có giấy phép, ghi nguồn và thực hiện nghĩa vụ giấy phép theo nguồn; không chép đề thật/giáo trình; có trang ghi nguồn và tuyên bố không liên kết tổ chức JLPT. |

### 7.4. Nghiệm thu bổ sung v1.3

| Kịch bản v1.3 | Kết quả bắt buộc |
|---|---|
| Gỡ câu/nhóm đang ở nhiều đề | Đặt cờ+lý do, liệt kê đề; không tự gỡ mọi đề; không dùng trong đề mới/nhân bản/tự sinh. |
| Ngữ pháp HIDDEN có bản mới đăng | Bản cũ ARCHIVED, không khôi phục lại; giữ mức theo mã điểm. |
| Xóa nháp đề/ngữ pháp | Chỉ CM đúng quyền và DRAFT; xóa xong về danh sách; không tự xóa câu dùng chung hoặc bản đã đăng. |
| Đề bị gỡ trong bài giao OPEN | Đúng học viên và context vẫn bắt đầu/nộp lượt mới Thi thử; không mở từ kho công khai. |
| Sửa hạn bài giao | Chỉ Teacher sở hữu khi OPEN; hạn mới tương lai; CLOSED từ chối. |
| Ngữ pháp bị gỡ trong bộ bài | Bỏ khỏi tiêu chí; giữ mức cá nhân; trường hợp không còn mục chưa tự quyết. |
| Lượt nộp sau CLOSED | Không tính bài giao; không mở lại bài; không tự xóa kết quả học độc lập. |

<a id="open-issues"></a>

## 8. Điểm chưa chốt



Các điểm dưới đây không chặn việc xây dựng các luồng đã rõ. Nhóm cần chốt trước khi thiết kế/test phần liên quan; không coi giải pháp gợi ý là requirement mới.

| ID | Vấn đề | Xử lý trong tài liệu này |
|---|---|---|
| OI-01 | BF-03 v1.3 nói Guest xem chi tiết từ, trong khi BR-11 vẫn chỉ liệt kê chi tiết kana/kanji: còn xung đột nội bộ cần nhóm xác nhận. FR-905 là trang ghi nguồn nhưng phạm vi công khai chưa nói trực tiếp trong danh sách Guest. | Guest được tìm từ; UC-17 giữ actor Learner cho chi tiết từ. UC-21 dùng actor Người xem trang vì mục đích ghi nguồn; cần xác nhận mức truy cập công khai. |
| OI-02 | Phụ lục A chưa điền số câu từng phần đề đầy đủ; thời gian chưa được nhóm đối chiếu. | Không tự điền số câu hoặc khẳng định cấu trúc đề đầy đủ đã chuẩn. Dùng đề rút gọn đủ điều kiện để triển khai/demo; không thực hiện tra cứu ngoài để sửa requirement trong tác vụ này. |
| OI-03 | BR-28 quy định nộp lại khi REJECTED và cấm khi PENDING/APPROVED/SUSPENDED, nhưng chưa mô tả rõ nộp lại sau WITHDRAWN. | Cho rút đơn đang chờ theo FR-701; việc nộp lại sau rút cần nhóm chốt. |
| OI-04 | Chi tiết chưa định lượng: thời lượng Thử thách; tiến độ chữ bên trong lượt viết từ; quiz thiếu dữ liệu; mẫu số tiến độ bằng 0; tính điểm/tiến độ bài nghe và đấu nhóm; điểm cao nhất theo chế độ; cách lấy nhóm đủ số câu đề tự sinh; đếm mục mới thuộc lại; định nghĩa người học hoạt động mỗi ngày; cửa sổ sắp hết hạn trong ứng dụng. | Chỉ mô tả hành vi đã có nguồn. Không gán ngưỡng, cơ chế điểm, trường dữ liệu bắt buộc hoặc chính sách thống kê mới. FR-710 riêng có mốc email 24 giờ. |
| OI-05 | Spike chấm nét có thể dẫn đến thay đổi BR-14, FR-302, FR-305. | Tài liệu giữ quy tắc v1.3. Nếu spike không đạt, cập nhật theo phiên bản requirement được nhóm chốt, không tự đổi sang phương án dự phòng. |
| OI-06 | Xóa tài khoản: cần chi tiết thực thi xóa dữ liệu cá nhân, giữ kết quả lớp và ẩn danh theo BR-10/NFR-08. | Đặc tả hành vi người dùng và mốc 30 ngày; chính sách từng trường dữ liệu cần được chốt khi thiết kế CSDL. |
| OI-07 | Danh mục UC-01…UC-81 trước đó chưa tách thao tác Teacher chỉnh hồ sơ công khai, dù actor và BR-29 yêu cầu chỉ công khai trường Teacher chọn. | Ghi nhận chọn thông tin công khai trong UC-59/UC-60 và quyền hồ sơ Teacher. Nếu cần một màn cập nhật hồ sơ Teacher độc lập, chốt mở rộng UC riêng và FR tương ứng thay vì âm thầm gán vào FR-107. |

| OI-08 | Bộ ngữ pháp bị gỡ hết điểm nên không còn tiêu chí hợp lệ. | Cần chốt có tự SUBMITTED hay giữ chờ; không tự quyết định. |
| OI-09 | Khôi phục điểm đã gỡ hoặc đăng bản thay thế sau khi bài giao đã đạt. | Cần chốt thời điểm tính lại tiêu chí và có giữ kết quả đã SUBMITTED không; không tự thu hồi kết quả. |
| OI-10 | Đề nhân bản có câu/nhóm mang cờ bị gỡ. | Cấm đưa nội dung bị gỡ vào bản sao là đã chốt; chặn toàn bộ hay cho loại mục trước khi nhân bản chưa được nêu. |



Phiên sau đăng ký, quyền đọc tài nguyên và chi tiết triển khai/thiết kế xem [ui_ux_readiness_review.md](ui_ux_readiness_review.md). Giá trị thiết kế đã có trong DESIGN.md được áp dụng, không coi toàn bộ nhận diện còn mở.

<a id="uc-contracts"></a>

## 9. Phụ lục use case đã đồng bộ

<a id="uc-01"></a>

### UC-01 — Đăng ký Learner bằng email

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-101 |
| Quy tắc nghiệp vụ | BR-01, BR-02, BR-05, BR-06 |
| Tiền điều kiện | Guest chưa đăng nhập. |
| Kích hoạt | Guest mở đăng ký và nhập họ tên, email, mật khẩu. |

**Luồng chính**

1. Guest mở đăng ký và nhập họ tên, email, mật khẩu.
2. Hệ thống kiểm tra email duy nhất không phân biệt hoa thường và mật khẩu hợp lệ.
3. Hệ thống tạo tài khoản Learner ACTIVE với email chưa xác minh và thông báo thành công.

**Luồng thay thế / ngoại lệ**

- **UC-01-A01:** Email đã dùng: thông báo email đã được dùng, không tạo tài khoản.
- **UC-01-A02:** Mật khẩu dưới 8 ký tự hoặc thiếu chữ/số: yêu cầu sửa.

**Hậu điều kiện thành công:** Tài khoản Learner được tạo; không bắt buộc xác minh email khi đăng ký.

<a id="uc-02"></a>

### UC-02 — Đăng nhập bằng email và mật khẩu

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người chưa đăng nhập, đại diện chủ tài khoản |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-102 |
| Quy tắc nghiệp vụ | BR-03, BR-04, BR-05 |
| Tiền điều kiện | Có tài khoản; chưa có phiên đăng nhập hợp lệ. |
| Kích hoạt | Người dùng nhập email và mật khẩu. |

**Luồng chính**

1. Người dùng nhập email và mật khẩu.
2. Hệ thống kiểm tra thông tin, trạng thái và khóa tạm.
3. Hệ thống tạo phiên truy cập và chuyển dashboard theo role.

**Luồng thay thế / ngoại lệ**

- **UC-02-A01:** Sai thông tin: báo lỗi không tiết lộ email tồn tại.
- **UC-02-A02:** Sai mật khẩu 5 lần liên tiếp: khóa 15 phút và chặn mọi cách đăng nhập.
- **UC-02-A03:** INACTIVE hoặc DELETED: từ chối.
- **UC-02-A04:** PENDING_DELETION: hỏi hủy xóa, hủy thì về ACTIVE qua UC-08, không hủy thì đăng xuất.
- **UC-02-A05:** Tài khoản nhân sự đăng nhập lần đầu: bắt buộc UC-06 trước khi dùng chức năng nghiệp vụ.

- **UC-02-A06 (v1.3):** Teacher đăng nhập vào dashboard Teacher và chuyển được sang phần học Learner; các cổng bắt buộc vẫn ưu tiên. Dashboard Teacher FR-806 là Should: nếu chưa triển khai, phải có đường trực tiếp tới chức năng giảng dạy Must, không giả dashboard đã hoàn thiện.

**Hậu điều kiện thành công:** Phiên truy cập hợp lệ được tạo khi đáp ứng điều kiện.

<a id="uc-03"></a>

### UC-03 — Đăng ký hoặc đăng nhập bằng Google

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner, Teacher; hỗ trợ: Google OAuth |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-103 |
| Quy tắc nghiệp vụ | BR-04, BR-08 |
| Tiền điều kiện | Có thể xác thực với Google; tài khoản không bị khóa tạm. |
| Kích hoạt | Người dùng chọn tiếp tục bằng Google. |

**Luồng chính**

1. Người dùng chọn tiếp tục bằng Google.
2. Google trả kết quả xác thực.
3. Hệ thống đối chiếu email, tạo Learner mới hoặc liên kết Learner hiện có.
4. Hệ thống đánh dấu email đã xác minh và chuyển dashboard.

**Luồng thay thế / ngoại lệ**

- **UC-03-A01:** Email của Learner chưa xác minh: liên kết và xóa mật khẩu cũ.
- **UC-03-A02:** Email thuộc Content Manager/Admin: từ chối liên kết và đăng nhập.
- **UC-03-A03:** Người dùng hủy hoặc Google xác thực thất bại: không tạo phiên.
- **UC-03-A04:** Khóa tạm còn hiệu lực: từ chối.

**Hậu điều kiện thành công:** Learner mới hoặc tài khoản Learner/Teacher hiện có được xác thực; không tạo tài khoản trùng email.

<a id="uc-04"></a>

### UC-04 — Đăng xuất

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-104 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Có phiên đăng nhập. |
| Kích hoạt | Người dùng chọn đăng xuất. |

**Luồng chính**

1. Người dùng chọn đăng xuất.
2. Hệ thống kết thúc phiên hiện tại.
3. Hệ thống trở về giao diện công khai.

**Luồng thay thế / ngoại lệ**

- **UC-04-A01:** Phiên đã hết hạn: đưa về giao diện công khai.

**Hậu điều kiện thành công:** Phiên hiện tại không còn quyền truy cập chức năng cần đăng nhập.

<a id="uc-05"></a>

### UC-05 — Đặt lại mật khẩu bằng OTP

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Chủ tài khoản; hỗ trợ: Dịch vụ email |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-105 |
| Quy tắc nghiệp vụ | BR-05, BR-06, BR-07 |
| Tiền điều kiện | Người dùng truy cập chức năng quên mật khẩu. |
| Kích hoạt | Người dùng nhập email. |

**Luồng chính**

1. Người dùng nhập email.
2. Hệ thống phản hồi chung và gửi OTP cho tài khoản phù hợp.
3. Người dùng nhập OTP và mật khẩu mới.
4. Hệ thống kiểm tra mã và mật khẩu, lưu mật khẩu mới và đánh dấu email đã xác minh.

**Luồng thay thế / ngoại lệ**

- **UC-05-A01:** OTP gồm 6 số, hết hạn sau 10 phút: từ chối mã sai/hết hạn.
- **UC-05-A02:** Nhập sai quá 5 lần: hủy OTP.
- **UC-05-A03:** Xin mã mới: mã cũ hết hiệu lực.
- **UC-05-A04:** Email không tồn tại: vẫn phản hồi không tiết lộ sự tồn tại của tài khoản.
- **UC-05-A05:** Email gửi lỗi: ghi log theo NFR-03 và cho phép yêu cầu lại, không báo đã xác thực.

**Hậu điều kiện thành công:** Mật khẩu được đổi chỉ khi OTP hợp lệ; email được xác minh sau khi thành công.

<a id="uc-06"></a>

### UC-06 — Đổi mật khẩu

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-106 |
| Quy tắc nghiệp vụ | BR-02, BR-06 |
| Tiền điều kiện | Đã xác thực; có thể đang bị yêu cầu đổi mật khẩu lần đầu. |
| Kích hoạt | Người dùng mở đổi mật khẩu. |

**Luồng chính**

1. Người dùng mở đổi mật khẩu.
2. Người dùng nhập thông tin mật khẩu theo biểu mẫu.
3. Hệ thống kiểm tra mật khẩu mới từ 8 ký tự, gồm chữ và số.
4. Hệ thống lưu mật khẩu và bỏ cờ bắt buộc đổi nếu có.

**Luồng thay thế / ngoại lệ**

- **UC-06-A01:** Mật khẩu mới không hợp lệ: báo lỗi và giữ mật khẩu hiện tại.
- **UC-06-A02:** Nhân sự chưa đổi mật khẩu lần đầu: tiếp tục chặn truy cập nghiệp vụ.

**Hậu điều kiện thành công:** Mật khẩu mới có hiệu lực; bước đổi bắt buộc được hoàn thành nếu áp dụng.

<a id="uc-07"></a>

### UC-07 — Cập nhật hồ sơ và cài đặt học tập

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-107 |
| Quy tắc nghiệp vụ | BR-16 |
| Tiền điều kiện | Đã đăng nhập Learner; Teacher được kế thừa. |
| Kích hoạt | Người dùng xem hồ sơ/cài đặt hiện tại. |

**Luồng chính**

1. Người dùng xem hồ sơ/cài đặt hiện tại.
2. Cập nhật tên, ảnh, cấp học, mục tiêu ngày, furigana, âm Hán-Việt, lưới viết, gợi ý nét và âm thanh.
3. Hệ thống kiểm tra dữ liệu và lưu cài đặt.

**Luồng thay thế / ngoại lệ**

- **UC-07-A01:** Mục tiêu ngoài 1–20 hoặc cấp không hợp lệ: yêu cầu sửa.
- **UC-07-A02:** Ảnh không phải JPG/PNG hoặc trên 2 MB: từ chối theo NFR-08.

**Hậu điều kiện thành công:** Cài đặt cá nhân được lưu và áp dụng; mục tiêu ngày không thay đổi điều kiện giữ streak.

<a id="uc-08"></a>

### UC-08 — Yêu cầu xóa hoặc hủy yêu cầu xóa tài khoản

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Chủ tài khoản |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-108 |
| Quy tắc nghiệp vụ | BR-03, BR-09, BR-10 |
| Tiền điều kiện | Yêu cầu xóa: tài khoản ACTIVE. Hủy xóa: PENDING_DELETION còn trong 30 ngày. |
| Kích hoạt | Chủ tài khoản yêu cầu xóa. |

**Luồng chính**

1. Chủ tài khoản yêu cầu xóa.
2. Hệ thống kiểm tra điều kiện và chuyển PENDING_DELETION.
3. Trong 30 ngày, chủ tài khoản có thể đăng nhập và chọn hủy để về ACTIVE.
4. Nếu không hủy, hệ thống xóa hẳn sau 30 ngày.

**Luồng thay thế / ngoại lệ**

- **UC-08-A01:** Teacher còn lớp ACTIVE: phải lưu trữ hết lớp trước.
- **UC-08-A02:** Admin ACTIVE cuối cùng: chặn yêu cầu xóa.
- **UC-08-A03:** Đăng nhập trong thời gian chờ nhưng không hủy xóa: đăng xuất.
- **UC-08-A04:** Đã DELETED: không thể hủy.

**Hậu điều kiện thành công:** Tài khoản chờ xóa, được khôi phục ACTIVE hoặc DELETED theo mốc thời gian; kết quả lớp còn giữ với tên Học viên đã xóa tài khoản sau khi xóa hẳn.

<a id="uc-09"></a>

### UC-09 — Xuất dữ liệu học cá nhân ra JSON

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-109 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập và được phép truy cập dữ liệu của mình. |
| Kích hoạt | Learner yêu cầu xuất dữ liệu học. |

**Luồng chính**

1. Learner yêu cầu xuất dữ liệu học.
2. Hệ thống tập hợp dữ liệu thuộc tài khoản.
3. Hệ thống tạo tệp JSON để tải.

**Luồng thay thế / ngoại lệ**

- **UC-09-A01:** Không có dữ liệu học: trả dữ liệu rỗng hợp lệ.
- **UC-09-A02:** Yêu cầu dữ liệu người khác: từ chối theo NFR-02.

**Hậu điều kiện thành công:** Có tệp JSON chứa dữ liệu học cá nhân; dữ liệu gốc không đổi.

<a id="uc-10"></a>

### UC-10 — Quản lý tài khoản người dùng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-110 |
| Quy tắc nghiệp vụ | BR-02, BR-04, BR-09, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin tìm kiếm/lọc và xem tài khoản. |

**Luồng chính**

1. Admin tìm kiếm/lọc và xem tài khoản.
2. Admin chọn tạo Content Manager/Admin, vô hiệu hóa, kích hoạt lại hoặc mở khóa tạm.
3. Hệ thống kiểm tra điều kiện, cập nhật và ghi nhật ký các thao tác thuộc BR-34.

**Luồng thay thế / ngoại lệ**

- **UC-10-A01:** Tạo tài khoản trùng email: từ chối.
- **UC-10-A02:** Không chuyển Learner thành Content Manager/Admin.
- **UC-10-A03:** Admin không tự vô hiệu hóa mình và không làm mất Admin ACTIVE cuối cùng.
- **UC-10-A04:** Tài khoản DELETED: không kích hoạt lại qua luồng INACTIVE.

**Hậu điều kiện thành công:** Tài khoản hoặc thuộc tính khóa được cập nhật hợp lệ; tài khoản nhân sự mới phải đổi mật khẩu lần đầu.

<a id="uc-11"></a>

### UC-11 — Xem nhật ký thao tác

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-111 |
| Quy tắc nghiệp vụ | BR-34 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin mở nhật ký. |

**Luồng chính**

1. Admin mở nhật ký.
2. Lọc theo người thực hiện, loại thao tác và thời gian.
3. Hệ thống hiển thị người làm, thời điểm, đối tượng và lý do.

**Luồng thay thế / ngoại lệ**

- **UC-11-A01:** Không có bản ghi phù hợp: hiển thị danh sách rỗng.
- **UC-11-A02:** Không cung cấp sửa/xóa thủ công nhật ký.

**Hậu điều kiện thành công:** Admin xem được lịch sử trong thời gian lưu 180 ngày; nhật ký không bị sửa.

<a id="uc-12"></a>

### UC-12 — Gửi góp ý chung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-112 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Có phiên hợp lệ. |
| Kích hoạt | Người dùng nhập và gửi góp ý. |

**Luồng chính**

1. Người dùng nhập và gửi góp ý.
2. Hệ thống lưu góp ý OPEN và đưa vào danh sách của Content Manager.
3. Hệ thống thông báo tiếp nhận.

**Luồng thay thế / ngoại lệ**

- **UC-12-A01:** Nội dung đầu vào không hợp lệ: yêu cầu chỉnh sửa trước khi lưu.

**Hậu điều kiện thành công:** Góp ý OPEN được tạo và chờ xử lý.

<a id="uc-13"></a>

### UC-13 — Xử lý góp ý chung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-112 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Có góp ý OPEN và đúng quyền xử lý. |
| Kích hoạt | Content Manager mở góp ý. |

**Luồng chính**

1. Content Manager mở góp ý.
2. Xem xét và nhập ghi chú xử lý.
3. Chọn giải quyết hoặc bác bỏ.
4. Hệ thống chuyển RESOLVED/DISMISSED và gửi thông báo cho người gửi.

**Luồng thay thế / ngoại lệ**

- **UC-13-A01:** Thiếu ghi chú: chưa hoàn tất xử lý.
- **UC-13-A02:** Góp ý đã được xử lý: hiển thị trạng thái hiện tại, không ghi đè ngoài vòng đời cho phép.

**Hậu điều kiện thành công:** Góp ý có kết quả và ghi chú; người gửi có thông báo.

<a id="uc-14"></a>

### UC-14 — Xem bảng kana và chi tiết chữ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-201 |
| Quy tắc nghiệp vụ | BR-11, BR-12 |
| Tiền điều kiện | Nội dung kana có sẵn; tiến độ cá nhân yêu cầu đăng nhập. |
| Kích hoạt | Người dùng chọn hiragana hoặc katakana. |

**Luồng chính**

1. Người dùng chọn hiragana hoặc katakana.
2. Hệ thống hiển thị âm cơ bản, âm có dấu, âm ghép theo hàng.
3. Người dùng chọn chữ để nghe và xem cách viết.
4. Nếu đăng nhập Learner, hệ thống hiển thị mức thuộc cá nhân.

**Luồng thay thế / ngoại lệ**

- **UC-14-A01:** Guest: không hiển thị tiến độ cá nhân và không lưu kết quả.
- **UC-14-A02:** Âm ghép: không tạo mục học có mức thuộc riêng.

**Hậu điều kiện thành công:** Người dùng xem/nghe được nội dung kana; tiến độ không đổi chỉ vì xem.

<a id="uc-15"></a>

### UC-15 — Tra cứu kanji và từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-202 |
| Quy tắc nghiệp vụ | BR-11 |
| Tiền điều kiện | Có dữ liệu từ điển. |
| Kích hoạt | Người dùng nhập chữ Nhật, kana, romaji, nghĩa tiếng Việt hoặc âm Hán-Việt. |

**Luồng chính**

1. Người dùng nhập chữ Nhật, kana, romaji, nghĩa tiếng Việt hoặc âm Hán-Việt.
2. Hệ thống tìm kiếm và hiển thị kết quả.
3. Người dùng chọn kết quả trong phạm vi quyền xem.

**Luồng thay thế / ngoại lệ**

- **UC-15-A01:** Không tìm thấy: hiển thị kết quả rỗng.
- **UC-15-A02:** Guest xem kết quả tra cứu nhưng quyền trang chi tiết từ cần làm rõ theo OI-01.

**Hậu điều kiện thành công:** Danh sách kết quả phù hợp được hiển thị; không tự cập nhật mức thuộc.

<a id="uc-16"></a>

### UC-16 — Xem chi tiết kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-203 |
| Quy tắc nghiệp vụ | BR-11, BR-12 |
| Tiền điều kiện | Kanji tồn tại và được cung cấp để xem. |
| Kích hoạt | Người dùng chọn kanji. |

**Luồng chính**

1. Người dùng chọn kanji.
2. Hệ thống hiển thị nghĩa, on/kun, âm Hán-Việt, bộ thủ, số nét, hoạt ảnh nét, từ thường gặp, cấp và chủ đề.
3. Learner xem thêm mức thuộc cá nhân.

**Luồng thay thế / ngoại lệ**

- **UC-16-A01:** Guest: không có mức thuộc cá nhân.
- **UC-16-A02:** Kanji không tồn tại: thông báo không tìm thấy.

**Hậu điều kiện thành công:** Thông tin kanji được hiển thị; có thể chuyển luyện viết hoặc báo lỗi theo quyền.

<a id="uc-17"></a>

### UC-17 — Xem chi tiết từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-204 |
| Quy tắc nghiệp vụ | BR-12 |
| Tiền điều kiện | Learner đã đăng nhập; từ tồn tại. |
| Kích hoạt | Learner mở một từ. |

**Luồng chính**

1. Learner mở một từ.
2. Hệ thống hiển thị cách viết, cách đọc, nghĩa, từ loại, ví dụ có furigana và phát âm.
3. Learner nghe phát âm và đọc ví dụ.

**Luồng thay thế / ngoại lệ**

- **UC-17-A01:** Không có từ tương ứng: thông báo không tìm thấy.
- **UC-17-A02:** Phạm vi Guest chưa rõ: xem OI-01.

- **UC-17-A03 (v1.3, điểm chưa nhất quán):** BF-03 bước 2 nói Guest xem chi tiết từ, nhưng BR-11 vẫn chỉ nêu chi tiết kana/kanji. Chưa tự mở quyền Guest; cần nhóm xác nhận OI-01.

**Hậu điều kiện thành công:** Nội dung từ được hiển thị; không tăng mức thuộc chỉ vì xem.

<a id="uc-18"></a>

### UC-18 — Học kanji và từ theo cấp, chủ đề

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-205 |
| Quy tắc nghiệp vụ | BR-12, BR-18, BR-19 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu cấp/chủ đề. |
| Kích hoạt | Learner chọn cấp và chủ đề. |

**Luồng chính**

1. Learner chọn cấp và chủ đề.
2. Hệ thống hiển thị kanji, từ, mức thuộc và tỷ lệ thuộc.
3. Hệ thống gợi ý chủ đề tiếp theo.
4. Learner chọn mục để học hoặc luyện.

**Luồng thay thế / ngoại lệ**

- **UC-18-A01:** Chủ đề trước chưa hoàn thành: vẫn mở được chủ đề sau.
- **UC-18-A02:** Chủ đề rỗng: hiển thị chưa có nội dung.

**Hậu điều kiện thành công:** Learner truy cập được nội dung theo lộ trình gợi ý, không khóa tiến trình.

<a id="uc-19"></a>

### UC-19 — Xem mẹo nhớ kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-209 |
| Quy tắc nghiệp vụ | BR-20 |
| Tiền điều kiện | Đã đăng nhập; mở chi tiết kanji. |
| Kích hoạt | Learner mở phần mẹo nhớ. |

**Luồng chính**

1. Learner mở phần mẹo nhớ.
2. Hệ thống hiển thị mẹo do Content Manager soạn.

**Luồng thay thế / ngoại lệ**

- **UC-19-A01:** Chưa có mẹo: hiển thị chưa có nội dung.

**Hậu điều kiện thành công:** Mẹo nhớ được hiển thị, không ảnh hưởng tiến độ.

<a id="uc-20"></a>

### UC-20 — Xem hướng dẫn phát âm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-901 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập; có hướng dẫn và audio. |
| Kích hoạt | Learner chọn chủ đề trường âm, âm ngắt hoặc âm mũi. |

**Luồng chính**

1. Learner chọn chủ đề trường âm, âm ngắt hoặc âm mũi.
2. Hệ thống hiển thị giải thích và ví dụ.
3. Learner phát audio để nghe.

**Luồng thay thế / ngoại lệ**

- **UC-20-A01:** Audio không tải được: thông báo và cho phép thử lại.

**Hậu điều kiện thành công:** Learner xem/nghe hướng dẫn; không có chấm phát âm bằng giọng nói.

<a id="uc-21"></a>

### UC-21 — Xem nguồn dữ liệu và giấy phép

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người xem trang |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-905 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Trang nguồn dữ liệu được cung cấp. |
| Kích hoạt | Người dùng mở trang nguồn. |

**Luồng chính**

1. Người dùng mở trang nguồn.
2. Hệ thống hiển thị các nguồn dữ liệu, giấy phép và ghi nhận liên quan.
3. Hệ thống hiển thị tuyên bố không liên kết với tổ chức thi JLPT.

**Luồng thay thế / ngoại lệ**

- **UC-21-A01:** Nguồn được thay đổi: nội dung trang cần được cập nhật tương ứng theo NFR-09.

**Hậu điều kiện thành công:** Người dùng truy cập được thông tin ghi nguồn và tuyên bố liên kết.

<a id="uc-22"></a>

### UC-22 — Thử viết không lưu kết quả

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest |
| Ưu tiên | Theo BR-11, không có mức MoSCoW riêng |
| Yêu cầu chức năng | — |
| Quy tắc nghiệp vụ | BR-11 |
| Tiền điều kiện | Chưa đăng nhập; có chữ cho phép thử viết. |
| Kích hoạt | Guest mở chữ và chọn thử viết. |

**Luồng chính**

1. Guest mở chữ và chọn thử viết.
2. Hệ thống hiển thị vùng viết và cho phép thử.
3. Hệ thống hiển thị phản hồi trong phiên thử.

**Luồng thay thế / ngoại lệ**

- **UC-22-A01:** Guest yêu cầu lưu tiến độ hoặc dùng chức năng học yêu cầu xác thực: hướng tới đăng ký/đăng nhập.

**Hậu điều kiện thành công:** Không lưu kết quả học, không cộng XP và không tạo tiến độ cho Guest.

<a id="uc-23"></a>

### UC-23 — Luyện viết chế độ Tô

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-301, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu nét của kana/kanji. |
| Kích hoạt | Learner chọn chữ và chế độ Tô. |

**Luồng chính**

1. Learner chọn chữ và chế độ Tô.
2. Hệ thống hiển thị nét mờ để viết theo thứ tự.
3. Hệ thống phản hồi từng nét và ghi lượt khi hoàn thành.
4. Hệ thống cập nhật XP/streak theo quy tắc.

**Luồng thay thế / ngoại lệ**

- **UC-23-A01:** Dữ liệu nét không tải được: chưa bắt đầu lượt.
- **UC-23-A02:** Gửi lặp kết quả: không tạo lượt trùng theo NFR-03.

**Hậu điều kiện thành công:** Lượt Tô được ghi; không đổi mức thuộc/hạn ôn; XP cơ sở 2 trong giới hạn BR-17.

<a id="uc-24"></a>

### UC-24 — Luyện viết chế độ Nhớ viết

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-302, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu nét của chữ. |
| Kích hoạt | Learner chọn chữ và Nhớ viết. |

**Luồng chính**

1. Learner chọn chữ và Nhớ viết.
2. Hệ thống mở vùng viết không có nét mẫu.
3. Learner viết, hệ thống chấm từng nét và đếm lỗi.
4. Hoàn thành đủ nét: đạt nếu tổng nét sai không quá 2 và không xem gợi ý.
5. Hệ thống lưu lượt và cập nhật tiến độ, hạn ôn, XP/streak theo quy tắc.

**Luồng thay thế / ngoại lệ**

- **UC-24-A01:** Sai 3 lần cùng một nét: hiện gợi ý, lượt không đạt.
- **UC-24-A02:** Chủ động xem gợi ý: lượt không đạt.
- **UC-24-A03:** Đạt trước hạn: giữ mức và hạn ôn.
- **UC-24-A04:** Không đạt: mục đã học về mức 1, mục mức 0 giữ nguyên.

**Hậu điều kiện thành công:** Có kết quả lượt viết; cập nhật dữ liệu đúng BR-13, BR-17 và BR-35.

<a id="uc-25"></a>

### UC-25 — Luyện viết chế độ Thử thách

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-303, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có chữ và thời lượng thử thách được cấu hình. |
| Kích hoạt | Learner chọn Thử thách. |

**Luồng chính**

1. Learner chọn Thử thách.
2. Hệ thống bắt đầu giới hạn thời gian và nhận nét.
3. Hệ thống chấm nét.
4. Khi hoàn thành, kiểm tra đủ nét, lỗi không quá 2, không gợi ý và còn trong thời gian.
5. Hệ thống lưu kết quả và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-25-A01:** Quá thời gian: lượt không đạt.
- **UC-25-A02:** Sai 3 lần cùng nét hoặc xem gợi ý: lượt không đạt.
- **UC-25-A03:** Thời lượng cụ thể chưa được đặc tả: OI-04.

**Hậu điều kiện thành công:** Lượt có kết quả đạt/không đạt; tiến độ và XP theo BR, không tự đặt ngưỡng thời gian mới.

<a id="uc-26"></a>

### UC-26 — Luyện viết từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-304, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; từ có dữ liệu chữ cần viết. |
| Kích hoạt | Learner chọn từ. |

**Luồng chính**

1. Learner chọn từ.
2. Hệ thống lần lượt đưa từng chữ để luyện viết.
3. Hệ thống đánh giá lượt viết từng chữ.
4. Chỉ khi đạt cả từ, hệ thống ghi lượt đạt cho mục từ và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-26-A01:** Một chữ không đạt: cả từ không có lượt đạt.
- **UC-26-A02:** Cách ghi nhận tiến độ riêng cho từng chữ trong lượt từ cần xác nhận ở OI-04.

**Hậu điều kiện thành công:** Kết quả từ được lưu; không tự suy diễn tăng mức thuộc của mọi kanji trong từ.

<a id="uc-27"></a>

### UC-27 — Luyện Nghe rồi viết

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-307, FR-305, FR-306 |
| Quy tắc nghiệp vụ | BR-13, BR-14, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; mục luyện có audio và dữ liệu nét. |
| Kích hoạt | Learner chọn Nghe rồi viết. |

**Luồng chính**

1. Learner chọn Nghe rồi viết.
2. Hệ thống phát âm để Learner viết chữ tương ứng.
3. Hệ thống chấm các nét và xác định kết quả theo BR-14.
4. Hệ thống lưu lượt và cập nhật tiến độ.

**Luồng thay thế / ngoại lệ**

- **UC-27-A01:** Audio không phát được: cho thử lại.
- **UC-27-A02:** Xem gợi ý hoặc vượt số nét sai: lượt không đạt.

**Hậu điều kiện thành công:** Kết quả được tính cho mục học tương ứng theo BR-35.

<a id="uc-28"></a>

### UC-28 — Làm quiz kana

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-401 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có đủ dữ liệu câu hỏi và phương án hợp lệ. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu và kiểu xem kana chọn romaji/nghe chọn kana. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu và kiểu xem kana chọn romaji/nghe chọn kana.
2. Hệ thống chọn mục theo thứ tự đến hạn, mức thấp, mục mới.
3. Learner chọn một trong 4 phương án.
4. Hệ thống chấm, phản hồi và cập nhật mục học tương ứng.
5. Hệ thống hiển thị tổng kết.

**Luồng thay thế / ngoại lệ**

- **UC-28-A01:** Âm ghép có thể xuất hiện nhưng không có mức thuộc riêng.
- **UC-28-A02:** Thiếu dữ liệu để tạo đủ câu/phương án: cần chính sách OI-04, không sinh đáp án nhiễu sai quy tắc.

**Hậu điều kiện thành công:** Kết quả quiz được ghi; tiến độ/XP/streak được cập nhật hợp lệ.

<a id="uc-29"></a>

### UC-29 — Làm quiz kanji và cách đọc từ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-402 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu hợp lệ. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu.
2. Hệ thống tạo câu kanji chọn nghĩa hoặc từ có kanji chọn cách đọc.
3. Learner trả lời.
4. Hệ thống chấm và cập nhật đúng loại mục.
5. Hệ thống tổng kết kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-29-A01:** Câu hỏi cách đọc của từ: chỉ tính tiến độ cho từ, không cho các kanji trong từ.
- **UC-29-A02:** Không hỏi cách đọc kanji đứng riêng.
- **UC-29-A03:** Không tạo phương án nhiễu là một đáp án hợp lệ khác của mục.

**Hậu điều kiện thành công:** Tiến độ được ghi đúng cho kanji hoặc từ tùy câu hỏi.

<a id="uc-30"></a>

### UC-30 — Ôn các mục đến hạn hôm nay

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-403 |
| Quy tắc nghiệp vụ | BR-13, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có thể có các mục đã đến hạn. |
| Kích hoạt | Learner mở hàng đợi ôn. |

**Luồng chính**

1. Learner mở hàng đợi ôn.
2. Hệ thống gom kana, kanji, từ và ngữ pháp đến hạn.
3. Learner chọn mục và thực hiện viết, quiz hoặc bài tập ngữ pháp.
4. Hệ thống xác định lượt đạt theo loại và cập nhật mức/hạn ôn.
5. Hàng đợi được cập nhật sau kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-30-A01:** Không có mục đến hạn: hiển thị hàng đợi rỗng.
- **UC-30-A02:** Ngữ pháp bị gỡ/lưu trữ không có phiên bản thay thế: loại khỏi hàng đợi nhưng giữ tiến độ.

**Hậu điều kiện thành công:** Mục được ôn có mức và hạn mới theo Leitner; không tự coi xem nội dung là lượt đạt.

<a id="uc-31"></a>

### UC-31 — Xem mức thuộc và tỷ lệ thuộc

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-404 |
| Quy tắc nghiệp vụ | BR-12, BR-18 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner chọn mục, cấp hoặc bảng kana. |

**Luồng chính**

1. Learner chọn mục, cấp hoặc bảng kana.
2. Hệ thống lấy mức thuộc cá nhân 0–5.
3. Hệ thống tính và hiển thị tỷ lệ thuộc tương ứng.

**Luồng thay thế / ngoại lệ**

- **UC-31-A01:** Mục chưa học: mức 0.
- **UC-31-A02:** Mức từ 4 trở lên mới tính đã thuộc.
- **UC-31-A03:** Mẫu số bằng 0 cần chính sách hiển thị theo OI-04.

**Hậu điều kiện thành công:** Tiến độ được hiển thị; tỷ lệ cấp dùng kanji và từ, không cộng ngữ pháp/kana vào mẫu số cấp.

<a id="uc-32"></a>

### UC-32 — Làm quiz từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-405 |
| Quy tắc nghiệp vụ | BR-13, BR-15, BR-16, BR-17, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có dữ liệu từ và audio nếu chọn dạng nghe. |
| Kích hoạt | Learner chọn 5, 10 hoặc 20 câu. |

**Luồng chính**

1. Learner chọn 5, 10 hoặc 20 câu.
2. Hệ thống tạo dạng từ chọn nghĩa, nghĩa chọn từ hoặc nghe chọn từ.
3. Learner chọn đáp án.
4. Hệ thống chấm, cập nhật tiến độ từ và tổng kết.

**Luồng thay thế / ngoại lệ**

- **UC-32-A01:** Không dùng một nghĩa/cách đọc hợp lệ khác của chính từ làm đáp án sai.
- **UC-32-A02:** Thiếu audio: không đưa câu nghe không hợp lệ vào lượt.

**Hậu điều kiện thành công:** Kết quả và tiến độ từ được lưu theo quy tắc.

<a id="uc-33"></a>

### UC-33 — Học và ôn ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-503 |
| Quy tắc nghiệp vụ | BR-12, BR-13, BR-27, BR-35 |
| Tiền điều kiện | Đã đăng nhập; có phiên bản ngữ pháp đang được cung cấp. |
| Kích hoạt | Learner chọn cấp và lọc đến hạn/đã thuộc. |

**Luồng chính**

1. Learner chọn cấp và lọc đến hạn/đã thuộc.
2. Hệ thống hiển thị cấu trúc, giải thích và ví dụ có furigana.
3. Learner làm các bài tập của phiên bản hiện hành của điểm trong một lượt học hoặc lượt ôn.
4. Hệ thống chấm và chỉ xác định đạt nếu đúng mọi bài tập.
5. Hệ thống cập nhật mức, hạn ôn và XP/streak.

**Luồng thay thế / ngoại lệ**

- **UC-33-A01:** Sai một bài trở lên: lượt học/ôn không đạt.
- **UC-33-A02:** Phiên bản hiện hành bị gỡ và chưa có thay thế: không cho học/ôn, giữ mức thuộc.
- **UC-33-A03:** Phiên bản mới: tiếp tục dùng mức thuộc gắn với mã điểm.

**Hậu điều kiện thành công:** Kết quả học/ôn được lưu theo mã điểm ngữ pháp, không tạo tiến độ mới theo từng phiên bản.

<a id="uc-34"></a>

### UC-34 — Làm bài nghe phân biệt âm dễ nhầm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-902 |
| Quy tắc nghiệp vụ | BR-15 |
| Tiền điều kiện | Đã đăng nhập; có audio và đáp án cho các cặp âm. |
| Kích hoạt | Learner mở bài nghe. |

**Luồng chính**

1. Learner mở bài nghe.
2. Hệ thống phát ví dụ của cặp dễ nhầm.
3. Learner chọn đáp án.
4. Hệ thống chấm và hiển thị kết quả.

**Luồng thay thế / ngoại lệ**

- **UC-34-A01:** Audio không tải được: cho thử lại.
- **UC-34-A02:** Không suy diễn chấm phát âm bằng microphone.

**Hậu điều kiện thành công:** Kết quả bài nghe được hiển thị; cách liên kết tiến độ/XP nếu có cần OI-04.

<a id="uc-35"></a>

### UC-35 — Chơi trò chơi ôn kana

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-904 |
| Quy tắc nghiệp vụ | BR-15, BR-17 |
| Tiền điều kiện | Đã đăng nhập; có nội dung trò chơi kana. |
| Kích hoạt | Learner bắt đầu trò chơi. |

**Luồng chính**

1. Learner bắt đầu trò chơi.
2. Hệ thống đưa các lượt nhận diện kana.
3. Learner trả lời.
4. Hệ thống chấm kết quả như quiz và áp dụng giới hạn XP.

**Luồng thay thế / ngoại lệ**

- **UC-35-A01:** Trả lời sai: ghi kết quả không đạt của câu theo quy tắc quiz.
- **UC-35-A02:** Gửi lặp kết quả: không nhân đôi lượt/XP.

**Hậu điều kiện thành công:** Kết quả được tính như quiz; không thêm cơ chế thưởng ngoài BR-17.

<a id="uc-36"></a>

### UC-36 — Làm đề chế độ Luyện

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607, FR-608 |
| Quy tắc nghiệp vụ | BR-17, BR-25, BR-26, BR-35 |
| Tiền điều kiện | Đã đăng nhập; đề cho phép bắt đầu lượt mới. |
| Kích hoạt | Learner chọn cấp, loại đề và chế độ Luyện. |

**Luồng chính**

1. Learner chọn cấp, loại đề và chế độ Luyện.
2. Hệ thống kiểm tra lượt IN_PROGRESS cho đề/chế độ.
3. Hệ thống mở lượt không tính giờ.
4. Learner trả lời và hệ thống lưu ngay, hiện đáp án/giải thích sau từng câu.
5. Learner nộp, hệ thống chấm và hiển thị điểm.

**Luồng thay thế / ngoại lệ**

- **UC-36-A01:** Có lượt đang làm: tiếp tục UC-38.
- **UC-36-A02:** Learner bỏ lượt: UC-39.
- **UC-36-A03:** Đề HIDDEN/ARCHIVED không mở lượt mới từ kho chung; lượt đã có vẫn nộp được. Ngoại lệ bài giao OPEN đúng học viên cho mở lượt mới Thi thử khi đề bị gỡ.

- **UC-36-CTX (v1.3):** Đề HIDDEN không mở từ kho chung. Chỉ ngữ cảnh bài giao còn OPEN đúng học viên có ngoại lệ mở lượt mới theo BR-24; bài giao đề luôn dùng Thi thử, không dùng Luyện.

**Hậu điều kiện thành công:** Lượt nộp chuyển SUBMITTED; không báo đỗ/trượt; làm đề không cập nhật mức thuộc từng mục.

<a id="uc-37"></a>

### UC-37 — Làm đề chế độ Thi thử

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607, FR-608 |
| Quy tắc nghiệp vụ | BR-17, BR-25, BR-26, BR-35 |
| Tiền điều kiện | Đã đăng nhập; đề được phép bắt đầu lượt mới. |
| Kích hoạt | Learner chọn đề và Thi thử. |

**Luồng chính**

1. Learner chọn đề và Thi thử.
2. Hệ thống kiểm tra lượt IN_PROGRESS rồi tạo lượt nếu chưa có.
3. Hệ thống bắt đầu phần 1 và lưu đáp án ngay khi chọn.
4. Learner nộp phần, hệ thống khóa phần và tính giờ phần sau ngay.
5. Hệ thống lần lượt thực hiện đủ 3 phần.
6. Hệ thống chấm, quy đổi điểm và hiển thị kết quả, đáp án sau khi nộp cả đề.

**Luồng thay thế / ngoại lệ**

- **UC-37-A01:** Hết giờ phần: tự nộp bằng đáp án đã lưu.
- **UC-37-A02:** Rời trang: giờ vẫn chạy, phần sau bắt đầu khi phần trước nộp.
- **UC-37-A03:** Không quay lại phần đã nộp.
- **UC-37-A04:** Có lượt đang làm: UC-38.
- **UC-37-A05:** Bỏ lượt: UC-39.
- **UC-37-A06:** Đề bị gỡ/lưu trữ trong lúc làm: lượt hiện có vẫn nộp được.

- **UC-37-CTX (v1.3):** Đề HIDDEN không mở từ kho chung. Chỉ ngữ cảnh bài giao còn OPEN đúng học viên có ngoại lệ mở lượt mới theo BR-24; bài giao đề luôn dùng Thi thử, không dùng Luyện.

**Hậu điều kiện thành công:** Lượt hoàn thành SUBMITTED; kết quả theo BR-25; đề rút gọn ghi đỗ/trượt dự kiến; không tăng mức thuộc từ kết quả đề.

<a id="uc-38"></a>

### UC-38 — Tiếp tục lượt làm đề dang dở

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607 |
| Quy tắc nghiệp vụ | BR-26 |
| Tiền điều kiện | Có lượt IN_PROGRESS thuộc Learner, đúng đề và chế độ. |
| Kích hoạt | Learner mở lại đề. |

**Luồng chính**

1. Learner mở lại đề.
2. Hệ thống tìm lượt IN_PROGRESS.
3. Hệ thống khôi phục đáp án đã lưu và phần được phép làm.
4. Với Thi thử, hệ thống đối chiếu thời gian thực để xử lý phần hết giờ.
5. Learner tiếp tục làm.

**Luồng thay thế / ngoại lệ**

- **UC-38-A01:** Lượt đã SUBMITTED/ABANDONED: không tiếp tục, hiển thị trạng thái tương ứng.
- **UC-38-A02:** Không khởi động lại đồng hồ.
- **UC-38-A03:** Không mở lại phần đã nộp.

**Hậu điều kiện thành công:** Tiếp tục đúng lượt hiện có, không tạo bản sao và không tăng thời gian.

<a id="uc-39"></a>

### UC-39 — Bỏ lượt làm đề dang dở

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-607 |
| Quy tắc nghiệp vụ | BR-26 |
| Tiền điều kiện | Có lượt IN_PROGRESS thuộc Learner. |
| Kích hoạt | Learner chọn bỏ lượt. |

**Luồng chính**

1. Learner chọn bỏ lượt.
2. Hệ thống tiếp nhận yêu cầu và chuyển lượt sang ABANDONED.
3. Hệ thống đóng lượt hiện tại.

**Luồng thay thế / ngoại lệ**

- **UC-39-A01:** Lượt đã nộp hoặc đã bỏ: không chuyển trạng thái trái vòng đời.
- **UC-39-A02:** Yêu cầu lặp: không phát sinh lượt khác.

**Hậu điều kiện thành công:** Lượt ABANDONED không chấm, không XP và không tính hoàn thành bài giao.

<a id="uc-40"></a>

### UC-40 — Xem kết quả, đáp án và giải thích

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-608 |
| Quy tắc nghiệp vụ | BR-25, BR-26 |
| Tiền điều kiện | Có quyền xem lượt làm; xem toàn bộ đáp án Thi thử cần lượt đã SUBMITTED. |
| Kích hoạt | Learner mở kết quả. |

**Luồng chính**

1. Learner mở kết quả.
2. Hệ thống hiển thị điểm và số câu đúng theo phần.
3. Với Thi thử, hiển thị kết quả theo tổng và điểm sàn.
4. Learner xem lại đáp án và giải thích.

**Luồng thay thế / ngoại lệ**

- **UC-40-A01:** Thi thử IN_PROGRESS: không trả đáp án đúng/giải thích.
- **UC-40-A02:** Luyện: cho xem giải thích sau từng câu nhưng không báo đỗ/trượt.
- **UC-40-A03:** Đề rút gọn: ghi kết quả dự kiến.
- **UC-40-A04:** ABANDONED: không tạo điểm.

**Hậu điều kiện thành công:** Kết quả hiển thị đúng chế độ và kèm tuyên bố là điểm luyện tập, không phải điểm JLPT chính thức.

<a id="uc-41"></a>

### UC-41 — Xem lịch sử làm đề và điểm cao nhất

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-609 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner mở lịch sử. |

**Luồng chính**

1. Learner mở lịch sử.
2. Hệ thống hiển thị các lượt và điểm cao nhất theo đề.
3. Learner mở chi tiết lượt được phép xem.

**Luồng thay thế / ngoại lệ**

- **UC-41-A01:** Chưa có lượt: hiển thị rỗng.
- **UC-41-A02:** Lượt ABANDONED không được tự gán điểm.
- **UC-41-A03:** Cách gộp điểm cao nhất giữa hai chế độ chưa rõ: OI-04.

**Hậu điều kiện thành công:** Learner xem được lịch sử của mình, không truy cập lịch sử người khác.

<a id="uc-42"></a>

### UC-42 — Nhập dữ liệu kanji, từ từ CSV/JSON

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-206 |
| Quy tắc nghiệp vụ | BR-19, BR-20 |
| Tiền điều kiện | Đã đăng nhập Content Manager; có tệp CSV/JSON. |
| Kích hoạt | Content Manager tải tệp. |

**Luồng chính**

1. Content Manager tải tệp.
2. Hệ thống kiểm tra từng dòng.
3. Hệ thống thêm mới hoặc cập nhật dữ liệu hợp lệ theo cấp/chủ đề.
4. Hệ thống bảo vệ các trường đã sửa tay hoặc xác nhận, ghi lịch sử thay đổi.
5. Hệ thống trả báo cáo kết quả và dòng lỗi.

**Luồng thay thế / ngoại lệ**

- **UC-42-A01:** Dòng sai: bỏ qua và liệt kê lỗi, không chặn các dòng hợp lệ.
- **UC-42-A02:** Mục trùng danh sách N5/N4: chọn N5.
- **UC-42-A03:** Nhập lại: không xóa tiến độ và không ghi đè trường đã bảo vệ.

**Hậu điều kiện thành công:** Dữ liệu hợp lệ được nhập; lịch sử và báo cáo lỗi được lưu/trả; tiến độ người học giữ nguyên.

<a id="uc-43"></a>

### UC-43 — Sửa dữ liệu từ điển, xác nhận nghĩa và xem lịch sử

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-207 |
| Quy tắc nghiệp vụ | BR-19, BR-20 |
| Tiền điều kiện | Đã đăng nhập đúng quyền; kanji/từ tồn tại. |
| Kích hoạt | Content Manager mở mục và lịch sử. |

**Luồng chính**

1. Content Manager mở mục và lịch sử.
2. Sửa nghĩa, âm Hán-Việt, chủ đề hoặc ví dụ, hoặc xác nhận nghĩa chưa kiểm.
3. Hệ thống kiểm tra và lưu hiệu lực ngay.
4. Hệ thống ghi người sửa, lúc sửa, giá trị trước/sau.

**Luồng thay thế / ngoại lệ**

- **UC-43-A01:** Dữ liệu cấp/chủ đề không hợp lệ: chưa lưu.
- **UC-43-A02:** Không gửi dữ liệu từ điển vào hàng chờ hậu kiểm Admin.
- **UC-43-A03:** Nghĩa AI chưa xác nhận: tiếp tục mang nhãn chưa kiểm.

**Hậu điều kiện thành công:** Nội dung và lịch sử được cập nhật; trường đã sửa/xác nhận được bảo vệ khi nhập lại.

<a id="uc-44"></a>

### UC-44 — Soạn mẹo nhớ kanji

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-209 |
| Quy tắc nghiệp vụ | BR-20 |
| Tiền điều kiện | Đã đăng nhập; kanji tồn tại. |
| Kích hoạt | Content Manager mở phần mẹo nhớ. |

**Luồng chính**

1. Content Manager mở phần mẹo nhớ.
2. Soạn hoặc sửa nội dung.
3. Hệ thống lưu và ghi lịch sử theo BR-20.

**Luồng thay thế / ngoại lệ**

- **UC-44-A01:** Kanji không tồn tại hoặc dữ liệu đầu vào không hợp lệ: từ chối.

**Hậu điều kiện thành công:** Mẹo nhớ được cung cấp ở trang chi tiết cho Learner.

<a id="uc-45"></a>

### UC-45 — Quản lý chủ đề và gán nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-210 |
| Quy tắc nghiệp vụ | BR-19 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager chọn cấp. |

**Luồng chính**

1. Content Manager chọn cấp.
2. Tạo/sửa chủ đề và thứ tự hiển thị.
3. Gán kanji, từ vào chủ đề.
4. Hệ thống kiểm tra cấp và lưu.

**Luồng thay thế / ngoại lệ**

- **UC-45-A01:** Mục không phù hợp cấp hoặc vi phạm đúng một cấp/một chủ đề: từ chối.
- **UC-45-A02:** Không bổ sung xóa chủ đề vì FR-210 chưa quy định.

**Hậu điều kiện thành công:** Chủ đề và phân loại được cập nhật, dùng cho lộ trình học gợi ý.

<a id="uc-46"></a>

### UC-46 — Soạn điểm ngữ pháp và bài tập

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-501, FR-502 |
| Quy tắc nghiệp vụ | BR-22, BR-27 |
| Tiền điều kiện | Đã đăng nhập; có quyền quản lý nội dung. |
| Kích hoạt | Content Manager tạo điểm với mã cố định và bản DRAFT. |

**Luồng chính**

1. Content Manager tạo điểm với mã cố định và bản DRAFT.
2. Đặt cấp và số thứ tự bài trong cấp cho điểm ngữ pháp; soạn cấu trúc, giải thích, ví dụ có furigana và nguồn cho phiên bản. Điểm ngữ pháp không dùng chủ đề kanji/từ.
3. Soạn bài tập chọn đáp án hoặc sắp xếp thành phần câu thuộc riêng phiên bản này; không dùng ngân hàng câu hỏi đề thi và không có trường phần.
4. Hệ thống lưu bản nháp.

**Luồng thay thế / ngoại lệ**

- **UC-46-A01:** Thiếu điều kiện đăng: vẫn là bản nháp và chưa được đăng qua UC-51.
- **UC-46-A02:** Nguồn AI: ghi AI hỗ trợ.
- **UC-46-A03:** Dạng bài ngoài BR-22: không chấp nhận.

**Hậu điều kiện thành công:** Bản nháp ngữ pháp và bài tập được lưu; không tự công khai.

<a id="uc-47"></a>

### UC-47 — Quản lý phiên bản ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-505, FR-501 |
| Quy tắc nghiệp vụ | BR-12, BR-27 |
| Tiền điều kiện | Điểm ngữ pháp đã đăng hoặc bị gỡ tồn tại; đã đăng nhập đúng quyền. |
| Kích hoạt | Content Manager xem các phiên bản cũ. |

**Luồng chính**

1. Content Manager xem các phiên bản cũ.
2. Yêu cầu tạo bản DRAFT mới của cùng mã điểm.
3. Hệ thống kiểm tra không có DRAFT khác.
4. Content Manager chỉnh bản mới và lưu.
5. Khi cần đăng, chuyển UC-51.

**Luồng thay thế / ngoại lệ**

- **UC-47-A01:** Đã có một DRAFT: sử dụng bản hiện có, không tạo DRAFT thứ hai.
- **UC-47-A02:** Không sửa trực tiếp phiên bản PUBLISHED, HIDDEN hoặc ARCHIVED.

- **UC-47-A03 (v1.3):** Content Manager xóa được phiên bản DRAFT không dùng nữa; không yêu cầu giữ lịch sử cho bản nháp chưa từng đăng theo mục 6.3. Phiên bản không còn tồn tại không được thao tác tiếp.
- **UC-47-A04 (v1.3):** Đăng bản mới thay cả bản đang PUBLISHED hoặc HIDDEN thành ARCHIVED; không khôi phục bản bị gỡ nếu đã có bản mới hơn được đăng. Giữ mức thuộc theo mã điểm.

**Hậu điều kiện thành công:** Có bản nháp mới hoặc xem được lịch sử; mức thuộc vẫn gắn mã điểm và được giữ.

<a id="uc-48"></a>

### UC-48 — Soạn câu hỏi

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-601 |
| Quy tắc nghiệp vụ | BR-22 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo câu với cấp, phần, dạng và nội dung có furigana. |

**Luồng chính**

1. Content Manager tạo câu với cấp, phần, dạng và nội dung có furigana.
2. Nhập audio/ảnh nếu cần, đáp án, giải thích và nguồn.
3. Hệ thống kiểm tra định dạng và lưu câu có thể chỉnh sửa.

**Luồng thay thế / ngoại lệ**

- **UC-48-A01:** Chọn đáp án phải có 4 lựa chọn và đúng 1.
- **UC-48-A02:** Câu nghe phải có audio tại câu hoặc nhóm.
- **UC-48-A03:** Câu trong đề PUBLISHED/HIDDEN/ARCHIVED không sửa trực tiếp, dùng UC-52.
- **UC-48-A04:** Audio không phải MP3 hoặc trên 5 MB: từ chối theo NFR-08.

**Hậu điều kiện thành công:** Câu hỏi hợp lệ được lưu cho việc ghép đề; tạo câu không đồng nghĩa đăng một đề.

<a id="uc-49"></a>

### UC-49 — Soạn nhóm câu hỏi dùng chung nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-602 |
| Quy tắc nghiệp vụ | BR-22 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo nhóm với đoạn văn, audio hoặc hình dùng chung và nguồn. |

**Luồng chính**

1. Content Manager tạo nhóm với đoạn văn, audio hoặc hình dùng chung và nguồn.
2. Thêm câu hỏi và thông tin đáp án/giải thích.
3. Hệ thống kiểm tra cấu trúc và lưu nhóm.

**Luồng thay thế / ngoại lệ**

- **UC-49-A01:** Câu nghe dùng audio nhóm phải có audio hợp lệ.
- **UC-49-A02:** Nhóm đã nằm trong đề PUBLISHED/HIDDEN/ARCHIVED không sửa trực tiếp, dùng UC-52.
- **UC-49-A03:** Khi ghép đề phải đưa nguyên nhóm.

**Hậu điều kiện thành công:** Nhóm câu hỏi và nội dung dùng chung được lưu để dùng trong đề.

<a id="uc-50"></a>

### UC-50 — Tạo đề thi JLPT

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-603 |
| Quy tắc nghiệp vụ | BR-22, BR-23 |
| Tiền điều kiện | Đã đăng nhập; có câu hỏi/nhóm để chọn. |
| Kích hoạt | Content Manager tạo DRAFT với cấp N5/N4 và loại đầy đủ/rút gọn. |

**Luồng chính**

1. Content Manager tạo DRAFT với cấp N5/N4 và loại đầy đủ/rút gọn.
2. Thiết lập 3 phần và thời gian từng phần.
3. Chọn câu hỏi/nhóm cùng cấp, không mang cờ bị gỡ, cho từng phần; giữ nguyên nhóm.
4. Hệ thống lưu cấu trúc bản nháp.

**Luồng thay thế / ngoại lệ**

- **UC-50-A01:** Không tách một phần nhóm câu hỏi.
- **UC-50-A02:** Đề rút gọn cần ít nhất 5 câu mỗi phần để đăng.
- **UC-50-A03:** Đề đầy đủ chưa có số câu chuẩn trong Phụ lục A: chưa khẳng định đủ điều kiện đăng, xem OI-02.

- **UC-50-A04 (v1.3):** Content Manager xóa được đề DRAFT không dùng; không xóa đề PUBLISHED/HIDDEN/ARCHIVED qua thao tác xóa nháp.
- **UC-50-A05 (v1.3):** Câu hỏi/nhóm mang cờ bị gỡ không được đưa vào đề mới; nếu cờ thay đổi lúc đang soạn, kiểm lại trước lưu cấu trúc hợp lệ và trước đăng.

**Hậu điều kiện thành công:** Đề DRAFT được tạo, chưa xuất hiện cho lượt làm mới của Learner.

<a id="uc-51"></a>

### UC-51 — Đăng đề hoặc phiên bản ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-604 |
| Quy tắc nghiệp vụ | BR-23, BR-24, BR-27, BR-34 |
| Tiền điều kiện | Đã đăng nhập; có DRAFT đủ điều kiện đăng. |
| Kích hoạt | Content Manager chọn đăng. |

**Luồng chính**

1. Content Manager chọn đăng.
2. Hệ thống kiểm tra điều kiện của đề hoặc ngữ pháp.
3. Hệ thống chuyển PUBLISHED và cho người học sử dụng ngay.
4. Hệ thống gắn nhãn chưa hậu kiểm và đưa vào hàng chờ ưu tiên AI.
5. Hệ thống ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-51-A01:** Thiếu điều kiện: giữ DRAFT và chỉ rõ lỗi.
- **UC-51-A02:** Ngữ pháp đăng bản mới: bản cũ PUBLISHED hoặc HIDDEN chuyển ARCHIVED, giữ mức thuộc.
- **UC-51-A03:** Không yêu cầu Admin duyệt trước khi đăng.

- **UC-51-A04 (v1.3):** Đề không chứa câu/nhóm mang cờ bị gỡ; ngữ pháp có cấp/số thứ tự ở mã điểm, bài tập riêng của phiên bản và không có chủ đề kanji/từ hoặc trường phần đề thi.

**Hậu điều kiện thành công:** Nội dung PUBLISHED; có nhãn hậu kiểm và nhật ký; bản đã đăng bị khóa sửa trực tiếp theo quy tắc.

<a id="uc-52"></a>

### UC-52 — Nhân bản đề, câu hỏi hoặc nhóm câu hỏi

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-605 |
| Quy tắc nghiệp vụ | BR-22, BR-24 |
| Tiền điều kiện | Đã đăng nhập; đối tượng nguồn có thể truy cập. |
| Kích hoạt | Content Manager chọn nhân bản đối tượng. |

**Luồng chính**

1. Content Manager chọn nhân bản đối tượng.
2. Hệ thống tạo đối tượng mới có định danh riêng.
3. Content Manager chỉnh sửa bản mới.
4. Nếu là đề, bản mới ở DRAFT và phải qua UC-51 để đăng.

**Luồng thay thế / ngoại lệ**

- **UC-52-A01:** Đề sinh tự động riêng cho bài giao không được nhân bản.
- **UC-52-A02:** Khi sửa câu/nhóm đã khóa cần bản sao riêng, không thay đổi dữ liệu mà lượt cũ sử dụng.

- **UC-52-A03 (v1.3):** Không đưa câu hoặc nhóm mang cờ bị gỡ vào đề nhân bản. Chính sách chặn toàn bộ hoặc yêu cầu loại đối tượng bị gỡ trước khi tạo bản sao còn cần chốt (OI-10); không tự tạo bản sao hợp lệ chứa nội dung bị cấm.

**Hậu điều kiện thành công:** Bản nguồn giữ nguyên; có bản sao có thể chỉnh theo vòng đời được phép.

<a id="uc-53"></a>

### UC-53 — Lưu trữ đề hoặc điểm ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-606 |
| Quy tắc nghiệp vụ | BR-13, BR-24, BR-34 |
| Tiền điều kiện | Đã đăng nhập; nội dung đang PUBLISHED theo vòng đời 6.3. |
| Kích hoạt | Content Manager chọn nội dung và lưu trữ. |

**Luồng chính**

1. Content Manager chọn nội dung và lưu trữ.
2. Hệ thống chuyển sang ARCHIVED theo đối tượng/phiên bản áp dụng.
3. Hệ thống ngừng cung cấp cho lượt mới và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-53-A01:** Đề đang có lượt làm: lượt hiện tại vẫn nộp được.
- **UC-53-A02:** Ngữ pháp không có bản thay thế: loại khỏi hàng đợi ôn, giữ mức thuộc.
- **UC-53-A03:** Không suy diễn khôi phục ARCHIVED về PUBLISHED vì vòng đời không cho phép.

**Hậu điều kiện thành công:** Nội dung được lưu trữ; dữ liệu lịch sử được giữ.

<a id="uc-54"></a>

### UC-54 — Hậu kiểm, gỡ và khôi phục nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-610 |
| Quy tắc nghiệp vụ | BR-24, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; có đề, phiên bản ngữ pháp, câu hỏi hoặc nhóm câu hỏi để xử lý. |
| Kích hoạt | Admin mở hàng chờ và lọc chưa hậu kiểm/nguồn AI. |

**Luồng chính**

1. Admin mở hàng chờ và lọc chưa hậu kiểm/nguồn AI.
2. Hệ thống ưu tiên AI rồi thời gian đăng.
3. Admin kiểm tra cách đọc, đáp án duy nhất, đúng cấp, câu tự nhiên và không chép đề thật.
4. Nếu hợp lệ, Admin đánh dấu đã kiểm.
5. Hệ thống ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-54-A01:** Nội dung sai: Admin nhập lý do, chuyển PUBLISHED sang HIDDEN và thông báo người tạo.
- **UC-54-A02:** Gỡ nhầm: HIDDEN sang PUBLISHED, thông báo và ghi nhật ký; không khôi phục phiên bản ngữ pháp đã có bản mới hơn được đăng.
- **UC-54-A03:** Đề trong bài giao bị gỡ: báo Teacher, không tự đóng bài; học viên bài giao còn OPEN vẫn bắt đầu và nộp lượt mới được trong ngữ cảnh bài giao.
- **UC-54-A04:** Ngữ pháp bị gỡ: ẩn và bỏ khỏi hàng ôn tới khi có phiên bản mới, giữ mức thuộc; điểm đang bị gỡ bỏ khỏi tiêu chí hoàn thành bài giao bộ ngữ pháp.

- **UC-54-A05 (v1.3):** Admin gỡ câu/nhóm riêng lẻ bằng cờ bị gỡ và lý do; bỏ cờ khi gỡ nhầm. Cờ không là trạng thái HIDDEN riêng của câu hỏi.
- **UC-54-A06 (v1.3):** Liệt kê các đề đang chứa câu/nhóm bị gỡ để Admin quyết định gỡ cả đề; không tự đổi trạng thái đề. Chặn dùng đối tượng bị gỡ trong đề mới, đề nhân bản và đề tự sinh.

**Hậu điều kiện thành công:** Nhãn kiểm tra hoặc trạng thái nội dung được cập nhật đúng quyền; người liên quan nhận thông báo.

<a id="uc-55"></a>

### UC-55 — Báo lỗi nội dung

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-21 |
| Tiền điều kiện | Đã đăng nhập; xác định được kanji, từ, câu hỏi, đề hoặc điểm ngữ pháp. |
| Kích hoạt | Learner mở báo lỗi từ nội dung. |

**Luồng chính**

1. Learner mở báo lỗi từ nội dung.
2. Nhập mô tả và gửi.
3. Hệ thống kiểm tra báo lỗi OPEN của người gửi với nội dung.
4. Hệ thống lưu OPEN và định tuyến người xử lý.

**Luồng thay thế / ngoại lệ**

- **UC-55-A01:** Đã có một báo lỗi OPEN cùng người/cùng nội dung: không tạo thêm.
- **UC-55-A02:** Báo lỗi không tự động ẩn nội dung.
- **UC-55-A03:** Kanji/từ chuyển Content Manager, câu hỏi/đề/ngữ pháp chuyển Admin.

**Hậu điều kiện thành công:** Báo lỗi được ghi và chuyển đúng người xử lý.

<a id="uc-56"></a>

### UC-56 — Xử lý báo lỗi kanji, từ vựng

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-20, BR-21 |
| Tiền điều kiện | Đã đăng nhập Content Manager; báo lỗi kanji/từ OPEN. |
| Kích hoạt | Content Manager xem báo lỗi và nội dung. |

**Luồng chính**

1. Content Manager xem báo lỗi và nội dung.
2. Xác minh và sửa nội dung qua UC-43 nếu lỗi có thật.
3. Nhập ghi chú và đánh dấu RESOLVED.
4. Hệ thống thông báo người gửi.

**Luồng thay thế / ngoại lệ**

- **UC-56-A01:** Báo lỗi không hợp lệ: ghi chú và chuyển DISMISSED.
- **UC-56-A02:** Thiếu ghi chú: chưa hoàn tất.
- **UC-56-A03:** Không dùng quyền này để gỡ đề/ngữ pháp.

**Hậu điều kiện thành công:** Báo lỗi có kết quả; sửa từ điển hiệu lực ngay và có lịch sử.

<a id="uc-57"></a>

### UC-57 — Xử lý báo lỗi câu hỏi, đề, ngữ pháp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-208 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; báo lỗi đúng loại đang OPEN. |
| Kích hoạt | Admin xem báo lỗi và đối chiếu nội dung. |

**Luồng chính**

1. Admin xem báo lỗi và đối chiếu nội dung.
2. Admin xử lý nội dung sai bằng cơ chế hậu kiểm/gỡ hoặc yêu cầu Content Manager sửa bằng bản sao/phiên bản.
3. Khi đã xử lý lỗi, Admin nhập ghi chú và chuyển RESOLVED.
4. Hệ thống thông báo người gửi và ghi nhật ký thao tác thuộc BR-34.

**Luồng thay thế / ngoại lệ**

- **UC-57-A01:** Báo lỗi không có cơ sở: ghi chú, chuyển DISMISSED.
- **UC-57-A02:** Câu hỏi đã khóa không được sửa trực tiếp.
- **UC-57-A03:** Chưa xử lý xong: giữ OPEN, không tự coi yêu cầu sửa là đã giải quyết.

- **UC-57-A04 (v1.3):** Khi lỗi thuộc câu/nhóm, Admin dùng UC-54 đặt cờ bị gỡ riêng và xem các đề liên quan; không buộc gỡ mọi đề và không sửa trực tiếp câu đã khóa.

**Hậu điều kiện thành công:** Báo lỗi có kết quả hợp lệ; nội dung thay đổi đúng vòng đời và quyền.

<a id="uc-58"></a>

### UC-58 — Quản lý tài nguyên tham khảo

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-903 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager tạo/sửa tài nguyên theo cấp. |

**Luồng chính**

1. Content Manager tạo/sửa tài nguyên theo cấp.
2. Nhập tài liệu hoặc kênh nghe và nguồn.
3. Hệ thống lưu danh sách.
4. Khi chủ sở hữu yêu cầu, Content Manager gỡ tài nguyên.

**Luồng thay thế / ngoại lệ**

- **UC-58-A01:** Thiếu nguồn: chưa hoàn tất mục tài nguyên.
- **UC-58-A02:** Không bổ sung chức năng tải video mạng xã hội.

**Hậu điều kiện thành công:** Danh sách tham khảo có nguồn được cập nhật; tài nguyên có thể được gỡ theo yêu cầu chủ sở hữu.

<a id="uc-59"></a>

### UC-59 — Nộp, theo dõi và rút đơn giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-701 |
| Quy tắc nghiệp vụ | BR-28, BR-29 |
| Tiền điều kiện | Tài khoản Learner ACTIVE; nộp mới không có đơn PENDING/APPROVED/SUSPENDED. |
| Kích hoạt | Learner nhập kinh nghiệm, chứng chỉ, chuyên môn, khu vực, kênh liên hệ và thông tin công khai. |

**Luồng chính**

1. Learner nhập kinh nghiệm, chứng chỉ, chuyên môn, khu vực, kênh liên hệ và thông tin công khai.
2. Hệ thống kiểm tra điều kiện, lưu đơn PENDING.
3. Learner xem trạng thái.
4. Nếu còn PENDING, Learner có thể rút đơn thành WITHDRAWN.

**Luồng thay thế / ngoại lệ**

- **UC-59-A01:** Đơn REJECTED: được nộp lại.
- **UC-59-A02:** PENDING/APPROVED/SUSPENDED: không nộp đơn mới.
- **UC-59-A03:** SUSPENDED chỉ trở lại qua Admin khôi phục.
- **UC-59-A04:** Quy tắc nộp lại sau WITHDRAWN chưa rõ: OI-03.

**Hậu điều kiện thành công:** Đơn được lưu hoặc rút đúng vòng đời; chưa có quyền Teacher trước khi được duyệt.

<a id="uc-60"></a>

### UC-60 — Duyệt hoặc từ chối đơn giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-702 |
| Quy tắc nghiệp vụ | BR-28, BR-29, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; đơn PENDING. |
| Kích hoạt | Admin xem danh sách và mở hồ sơ, gồm lý do từ chối trước nếu có. |

**Luồng chính**

1. Admin xem danh sách và mở hồ sơ, gồm lý do từ chối trước nếu có.
2. Admin duyệt hoặc từ chối kèm lý do.
3. Nếu duyệt, hệ thống chuyển APPROVED, cấp quyền Teacher và hiển thị các trường hồ sơ được chọn công khai.
4. Hệ thống thông báo người nộp và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-60-A01:** Từ chối: REJECTED và phải có lý do.
- **UC-60-A02:** Đơn không còn PENDING: không xử lý lặp.
- **UC-60-A03:** Không thay Learner bằng tài khoản nhân sự.

**Hậu điều kiện thành công:** Đơn có kết quả; người được duyệt giữ quyền Learner và có thêm Teacher.

<a id="uc-61"></a>

### UC-61 — Tạm ngưng hoặc khôi phục giáo viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-702 |
| Quy tắc nghiệp vụ | BR-28, BR-30, BR-34 |
| Tiền điều kiện | Admin đã đăng nhập; đối tượng ở APPROVED hoặc SUSPENDED tương ứng. |
| Kích hoạt | Admin chọn giáo viên và thao tác. |

**Luồng chính**

1. Admin chọn giáo viên và thao tác.
2. Tạm ngưng: nhập lý do, chuyển SUSPENDED, ẩn hồ sơ và lưu trữ mọi lớp.
3. Hệ thống đóng bài giao OPEN của các lớp bị lưu trữ.
4. Khôi phục: chuyển SUSPENDED về APPROVED.
5. Hệ thống thông báo và ghi nhật ký.

**Luồng thay thế / ngoại lệ**

- **UC-61-A01:** Khôi phục Teacher không tự mở lại lớp hay bài giao.
- **UC-61-A02:** Học viên vẫn xem được kết quả cũ khi giáo viên bị tạm ngưng.
- **UC-61-A03:** Chuyển trạng thái không đúng vòng đời: từ chối.

**Hậu điều kiện thành công:** Trạng thái Teacher được cập nhật; lớp sau khôi phục vẫn ARCHIVED để Teacher quyết định riêng.

<a id="uc-62"></a>

### UC-62 — Tìm giáo viên và mở kênh liên hệ

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Guest, Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-703 |
| Quy tắc nghiệp vụ | BR-11, BR-29 |
| Tiền điều kiện | Có bảng giáo viên công khai. |
| Kích hoạt | Người dùng mở bảng giáo viên. |

**Luồng chính**

1. Người dùng mở bảng giáo viên.
2. Lọc theo khu vực và chuyên môn.
3. Mở hồ sơ và xem các trường được chọn công khai.
4. Mở kênh liên hệ do giáo viên khai.

**Luồng thay thế / ngoại lệ**

- **UC-62-A01:** Không có kết quả: hiển thị danh sách rỗng.
- **UC-62-A02:** Giáo viên SUSPENDED: không hiển thị hồ sơ.
- **UC-62-A03:** Không tạo chat hoặc thanh toán trong ứng dụng.

**Hậu điều kiện thành công:** Người dùng xem được thông tin công khai và liên hệ qua kênh ngoài.

<a id="uc-63"></a>

### UC-63 — Quản lý lớp học và mã tham gia

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-704 |
| Quy tắc nghiệp vụ | BR-28, BR-30 |
| Tiền điều kiện | Teacher không bị tạm ngưng; sửa/lưu trữ/khôi phục yêu cầu sở hữu lớp. |
| Kích hoạt | Teacher tạo lớp, hệ thống tạo ACTIVE và mã 6 ký tự. |

**Luồng chính**

1. Teacher tạo lớp, hệ thống tạo ACTIVE và mã 6 ký tự.
2. Teacher xem/sửa lớp hoặc xem/đổi mã.
3. Khi lưu trữ, hệ thống chuyển ARCHIVED và đóng mọi bài giao OPEN.
4. Khi khôi phục hợp lệ, hệ thống chuyển lớp ARCHIVED về ACTIVE.

**Luồng thay thế / ngoại lệ**

- **UC-63-A01:** Đổi mã: mã cũ hết hiệu lực.
- **UC-63-A02:** Teacher bị tạm ngưng: không khôi phục lớp.
- **UC-63-A03:** Không được thao tác lớp của Teacher khác.
- **UC-63-A04:** Khôi phục lớp không tự mở lại bài CLOSED.

**Hậu điều kiện thành công:** Lớp và mã được cập nhật; mỗi lớp có đúng một Teacher sở hữu.

<a id="uc-64"></a>

### UC-64 — Tham gia lớp bằng mã

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-30, BR-31, BR-33 |
| Tiền điều kiện | Đã đăng nhập; lớp ACTIVE, dưới 50 học viên và người học không bị chặn. |
| Kích hoạt | Learner nhập mã 6 ký tự. |

**Luồng chính**

1. Learner nhập mã 6 ký tự.
2. Hệ thống kiểm tra lớp và điều kiện.
3. Hệ thống báo trước Teacher thấy bài làm, streak và tỷ lệ thuộc cấp.
4. Learner đồng ý tham gia.
5. Hệ thống thêm thành viên và cấp các bài giao đang OPEN.

**Luồng thay thế / ngoại lệ**

- **UC-64-A01:** Mã sai/cũ hoặc lớp ARCHIVED: từ chối.
- **UC-64-A02:** Đủ 50 học viên: từ chối.
- **UC-64-A03:** Teacher không tham gia lớp mình.
- **UC-64-A04:** Học viên đã bị xóa chưa bỏ chặn: từ chối.
- **UC-64-A05:** Đã là thành viên: không tạo thành viên trùng.

**Hậu điều kiện thành công:** Learner là thành viên lớp và nhận các bài đang OPEN.

<a id="uc-65"></a>

### UC-65 — Rời lớp học

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-33 |
| Tiền điều kiện | Đã đăng nhập; đang là thành viên lớp. |
| Kích hoạt | Learner chọn rời lớp. |

**Luồng chính**

1. Learner chọn rời lớp.
2. Hệ thống cập nhật quan hệ thành viên.
3. Hệ thống bỏ lớp khỏi danh sách được truy cập của Learner.

**Luồng thay thế / ngoại lệ**

- **UC-65-A01:** Teacher vẫn thấy kết quả cũ với nhãn Đã rời lớp.
- **UC-65-A02:** Không xóa kết quả cũ khỏi bảng của Teacher.

**Hậu điều kiện thành công:** Learner không còn thấy lớp; dữ liệu lịch sử lớp được giữ theo BR-33.

<a id="uc-66"></a>

### UC-66 — Xóa học viên hoặc bỏ chặn

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-705 |
| Quy tắc nghiệp vụ | BR-30, BR-33 |
| Tiền điều kiện | Teacher có quyền hoạt động và sở hữu lớp. |
| Kích hoạt | Teacher chọn học viên và xóa khỏi lớp. |

**Luồng chính**

1. Teacher chọn học viên và xóa khỏi lớp.
2. Hệ thống chấm dứt quyền thấy lớp, chặn tự tham gia lại bằng mã và thông báo học viên.
3. Teacher có thể chọn bỏ chặn người đã xóa.
4. Hệ thống cho phép người đó tự tham gia lại khi đủ điều kiện.

**Luồng thay thế / ngoại lệ**

- **UC-66-A01:** Không thao tác học viên của lớp khác.
- **UC-66-A02:** Bỏ chặn không tự thêm lại thành viên.
- **UC-66-A03:** Kết quả cũ giữ nhãn Đã rời lớp.

**Hậu điều kiện thành công:** Thành viên bị xóa hoặc được bỏ chặn; lịch sử kết quả vẫn còn cho Teacher.

<a id="uc-67"></a>

### UC-67 — Giao bài cho lớp

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-706 |
| Quy tắc nghiệp vụ | BR-30, BR-31 |
| Tiền điều kiện | Teacher sở hữu lớp ACTIVE, không bị tạm ngưng. |
| Kích hoạt | Teacher chọn bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp. |

**Luồng chính**

1. Teacher chọn bộ kana, bộ kanji, đề JLPT trong kho hoặc bộ ngữ pháp.
2. Nhập nội dung và hạn nộp ở tương lai.
3. Hệ thống kiểm tra lớp, nội dung và hạn.
4. Teacher gửi bài giao.
5. Hệ thống tạo OPEN, tạo bài làm NOT_STARTED và thông báo học viên.

**Luồng thay thế / ngoại lệ**

- **UC-67-A01:** Lớp ARCHIVED hoặc hạn không ở tương lai: từ chối.
- **UC-67-A02:** Chọn đề sinh tự động: thực hiện UC-69.
- **UC-67-A03:** Học viên vào lớp khi bài còn OPEN vẫn nhận bài.
- **UC-67-A04:** Nếu triển khai FR-710, lên lịch email nhưng lỗi email không hủy giao bài.

- **UC-67-A05 (v1.3):** Teacher sở hữu sửa được hạn nộp khi bài còn OPEN; hạn mới phải ở tương lai. Lưu lỗi hoặc bài vừa CLOSED thì không cập nhật. Không tự bổ sung sửa loại/nội dung bài đã giao.

**Hậu điều kiện thành công:** Bài giao OPEN được tạo cho lớp; có thông báo trong ứng dụng.

<a id="uc-68"></a>

### UC-68 — Đóng bài giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-706 |
| Quy tắc nghiệp vụ | BR-30, BR-31 |
| Tiền điều kiện | Teacher có quyền sở hữu; bài giao OPEN. |
| Kích hoạt | Teacher chọn đóng bài. |

**Luồng chính**

1. Teacher chọn đóng bài.
2. Hệ thống chuyển OPEN sang CLOSED.
3. Bài làm NOT_STARTED/IN_PROGRESS chưa nộp được chuyển MISSED.
4. Hệ thống giữ kết quả bài đã nộp.

**Luồng thay thế / ngoại lệ**

- **UC-68-A01:** Bài đã CLOSED: không đóng lặp và không mở lại; BR-31 v1.3 cấm mở lại CLOSED, muốn giao tiếp phải tạo bài mới.
- **UC-68-A02:** Lưu trữ lớp cũng tự đóng bài OPEN.
- **UC-68-A03:** Không coi hết hạn là tự đóng bài.

- **UC-68-A04 (v1.3):** Lượt làm hoặc lượt nộp sau khi bài giao đã CLOSED không tính cho bài giao; kết quả học độc lập của người dùng không được tự xóa chỉ vì bài đã đóng.

**Hậu điều kiện thành công:** Bài giao CLOSED, không nhận nộp mới; kết quả đã nộp được giữ.

<a id="uc-69"></a>

### UC-69 — Sinh đề JLPT tự động cho bài giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-707 |
| Quy tắc nghiệp vụ | BR-23, BR-32 |
| Tiền điều kiện | Teacher tạo bài giao cho lớp của mình; ngân hàng có câu đủ điều kiện. |
| Kích hoạt | Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn. |

**Luồng chính**

1. Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn.
2. Hệ thống lấy ngẫu nhiên câu/nhóm cùng cấp, nằm trong ít nhất một đề PUBLISHED và không mang cờ bị gỡ; giữ nguyên nhóm.
3. Hệ thống tạo một đề riêng gắn bài giao.
4. Cả lớp nhận cùng đề.

**Luồng thay thế / ngoại lệ**

- **UC-69-A01:** Không đủ câu: báo phần thiếu, không tạo đề.
- **UC-69-A02:** Không lấy câu/nhóm mang cờ bị gỡ hoặc không còn nằm trong bất kỳ đề PUBLISHED nào; một đề khác bị gỡ không tự loại câu còn đủ điều kiện ở ít nhất một đề PUBLISHED.
- **UC-69-A03:** Đề sinh không vào hậu kiểm, không vào kho chung và không được nhân bản.
- **UC-69-A04:** Quy tắc đủ số lượng khi nhóm có nhiều câu cần OI-04.

**Hậu điều kiện thành công:** Đề được tạo riêng cho bài giao khi đáp ứng số câu và cấp.

<a id="uc-70"></a>

### UC-70 — Xem, làm và nộp bài được giao

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-708 |
| Quy tắc nghiệp vụ | BR-31, BR-35 |
| Tiền điều kiện | Đã đăng nhập; là học viên lớp và bài giao OPEN để bắt đầu/hoàn thành. |
| Kích hoạt | Learner xem nội dung, trạng thái và hạn. |

**Luồng chính**

1. Learner xem nội dung, trạng thái và hạn.
2. Bắt đầu hoạt động học, hệ thống chuyển bài làm sang IN_PROGRESS.
3. Hệ thống ghi kết quả sau thời điểm giao.
4. Đề JLPT dùng Thi thử và lấy lượt đầu tiên bắt đầu sau lúc giao rồi được nộp.
5. Bộ chữ đủ mọi chữ có lượt viết đạt hoặc bộ ngữ pháp đủ mọi điểm còn được tính (bỏ điểm đang bị gỡ) có lượt đạt thì tự SUBMITTED.
6. Hệ thống cập nhật kết quả để Teacher theo dõi.

**Luồng thay thế / ngoại lệ**

- **UC-70-A01:** Sau hạn nhưng còn OPEN: nhận và gắn cờ Trễ.
- **UC-70-A02:** Bài CLOSED khi chưa nộp: MISSED; lượt làm/nộp sau CLOSED không tính cho bài giao.
- **UC-70-A03:** Bỏ lượt đề: không hoàn thành bài giao.
- **UC-70-A04:** Kết quả trước lúc giao không đủ tiêu chí.
- **UC-70-A05:** Đề trong bài giao bị gỡ: bài giao OPEN vẫn cho học viên bắt đầu lượt mới và nộp trong ngữ cảnh bài giao, đến khi Teacher đóng.

- **UC-70-A06 (v1.3):** Điểm ngữ pháp đang bị gỡ được bỏ khỏi tiêu chí hoàn thành. Nếu không còn điểm hợp lệ hoặc điểm được khôi phục sau khi bài đã đạt, cần chính sách OI-08/OI-09; không tự quyết định tự nộp hoặc thu hồi kết quả.

**Hậu điều kiện thành công:** Bài làm được cập nhật; không yêu cầu nộp thủ công bộ chữ/ngữ pháp đã tự đủ tiêu chí.

<a id="uc-71"></a>

### UC-71 — Theo dõi bài làm và nhận xét học viên

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-709 |
| Quy tắc nghiệp vụ | BR-31, BR-33 |
| Tiền điều kiện | Teacher có quyền truy cập lớp mình sở hữu. |
| Kích hoạt | Teacher mở bảng theo dõi. |

**Luồng chính**

1. Teacher mở bảng theo dõi.
2. Hệ thống hiển thị chưa làm, đang làm, đã nộp, cờ trễ hoặc bỏ lỡ.
3. Teacher xem bảng điểm, streak, tỷ lệ thuộc cấp.
4. Teacher nhập nhận xét cho từng học viên.

**Luồng thay thế / ngoại lệ**

- **UC-71-A01:** Chỉ xem học viên lớp mình.
- **UC-71-A02:** Học viên đã rời/bị xóa: vẫn xem kết quả cũ với nhãn Đã rời lớp.
- **UC-71-A03:** Trễ là cờ của bài SUBMITTED, không thay thế trạng thái vòng đời.

**Hậu điều kiện thành công:** Teacher xem dữ liệu đúng phạm vi và lưu nhận xét; không tự sửa điểm chấm tự động.

<a id="uc-72"></a>

### UC-72 — Xuất kết quả lớp ra CSV

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-709 |
| Quy tắc nghiệp vụ | BR-33 |
| Tiền điều kiện | Teacher có quyền xem kết quả lớp mình. |
| Kích hoạt | Teacher mở bảng kết quả và chọn xuất CSV. |

**Luồng chính**

1. Teacher mở bảng kết quả và chọn xuất CSV.
2. Hệ thống tập hợp dữ liệu trong phạm vi lớp.
3. Hệ thống tạo tệp CSV để tải.

**Luồng thay thế / ngoại lệ**

- **UC-72-A01:** Không có kết quả: tệp/danh sách rỗng có cấu trúc.
- **UC-72-A02:** Lớp người khác: từ chối.

**Hậu điều kiện thành công:** Có tệp CSV kết quả lớp; dữ liệu học viên ngoài lớp không bị lộ.

<a id="uc-73"></a>

### UC-73 — Tổ chức trò chơi đấu nhóm

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-711 |
| Quy tắc nghiệp vụ | — |
| Tiền điều kiện | Teacher có quyền hoạt động; có thiết bị trình chiếu và nội dung kana/kanji. |
| Kích hoạt | Teacher mở đấu nhóm và chọn 2–5 đội. |

**Luồng chính**

1. Teacher mở đấu nhóm và chọn 2–5 đội.
2. Hệ thống hiển thị câu nhận diện kana/kanji.
3. Các đội tham gia theo điều khiển phiên.
4. Hệ thống hiển thị kết quả phiên.

**Luồng thay thế / ngoại lệ**

- **UC-73-A01:** Số đội ngoài 2–5: không bắt đầu.
- **UC-73-A02:** Không thu/lưu tên cá nhân.
- **UC-73-A03:** Chi tiết điểm/điều khiển chưa được quy định: OI-04.

**Hậu điều kiện thành công:** Phiên đấu nhóm có kết quả; không tự gắn tiến độ/XP cá nhân.

<a id="uc-74"></a>

### UC-74 — Xem dashboard Learner và streak

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-801, FR-805 |
| Quy tắc nghiệp vụ | BR-13, BR-16, BR-18 |
| Tiền điều kiện | Đã đăng nhập Learner. |
| Kích hoạt | Learner mở dashboard. |

**Luồng chính**

1. Learner mở dashboard.
2. Hệ thống hiển thị streak hiện tại/kỷ lục, mục tiêu ngày, mục đến hạn và tỷ lệ thuộc cấp.
3. Hệ thống chọn chủ đề đầu tiên theo thứ tự có tỷ lệ dưới 100%.
4. Hiển thị bài giao sắp hết hạn để Learner truy cập.

**Luồng thay thế / ngoại lệ**

- **UC-74-A01:** Chưa có hoạt động: hiển thị dữ liệu ban đầu.
- **UC-74-A02:** Qua ngày không có lượt luyện: streak về 0, kỷ lục giữ.
- **UC-74-A03:** Mục tiêu ngày không phải điều kiện duy trì streak.

**Hậu điều kiện thành công:** Dashboard cá nhân phản ánh dữ liệu theo ngày Việt Nam.

<a id="uc-75"></a>

### UC-75 — Xem XP và cấp người học

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-802 |
| Quy tắc nghiệp vụ | BR-17 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner mở tiến độ XP. |

**Luồng chính**

1. Learner mở tiến độ XP.
2. Hệ thống lấy XP đã ghi theo giới hạn.
3. Hệ thống tính cấp bằng phần nguyên của XP/500 cộng 1 và hiển thị.

**Luồng thay thế / ngoại lệ**

- **UC-75-A01:** Không cộng lại XP khi chỉ xem.
- **UC-75-A02:** Gửi lặp kết quả hoạt động không tạo thêm XP.

**Hậu điều kiện thành công:** XP và cấp hiển thị đúng; cấp người học khác với cấp JLPT đang học.

<a id="uc-76"></a>

### UC-76 — Xem huy hiệu đạt được

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Could |
| Yêu cầu chức năng | FR-803 |
| Quy tắc nghiệp vụ | BR-16, BR-18 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Hệ thống kiểm tra các mốc streak 7 ngày, xong hiragana/katakana/chủ đề và hoàn thành N5. |

**Luồng chính**

1. Hệ thống kiểm tra các mốc streak 7 ngày, xong hiragana/katakana/chủ đề và hoàn thành N5.
2. Hệ thống cấp huy hiệu chưa có khi đủ điều kiện.
3. Learner mở danh sách huy hiệu.

**Luồng thay thế / ngoại lệ**

- **UC-76-A01:** Xong bảng kana: mọi kana mục học của bảng có mức ≥4; xong chủ đề/cấp: mọi kanji và từ trong phạm vi có mức ≥4, không tính ngữ pháp.
- **UC-76-A02:** Mức thuộc giảm sau đó: không thu hồi huy hiệu.

**Hậu điều kiện thành công:** Huy hiệu đã đạt được giữ vĩnh viễn.

<a id="uc-77"></a>

### UC-77 — Xem thống kê hoạt động

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Learner |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-804 |
| Quy tắc nghiệp vụ | BR-12 |
| Tiền điều kiện | Đã đăng nhập. |
| Kích hoạt | Learner chọn khoảng 7, 30 hoặc 90 ngày. |

**Luồng chính**

1. Learner chọn khoảng 7, 30 hoặc 90 ngày.
2. Hệ thống tổng hợp số lượt hoạt động và số mục mới thuộc.
3. Hệ thống hiển thị thống kê.

**Luồng thay thế / ngoại lệ**

- **UC-77-A01:** Khoảng không có hoạt động: hiển thị giá trị 0.
- **UC-77-A02:** Định nghĩa đếm mới thuộc khi tụt mức rồi đạt lại cần OI-04.

**Hậu điều kiện thành công:** Thống kê cá nhân được hiển thị theo khoảng thời gian chọn.

<a id="uc-78"></a>

### UC-78 — Xem dashboard Teacher

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Teacher |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-806 |
| Quy tắc nghiệp vụ | BR-31 |
| Tiền điều kiện | Teacher có quyền hoạt động. |
| Kích hoạt | Teacher mở dashboard. |

**Luồng chính**

1. Teacher mở dashboard.
2. Hệ thống tổng hợp lớp, số học viên, bài giao đang mở và số bài chưa nộp.
3. Teacher mở lớp/bài giao cần xem.

**Luồng thay thế / ngoại lệ**

- **UC-78-A01:** Không có lớp: hiển thị dữ liệu rỗng.
- **UC-78-A02:** Không lấy số liệu lớp Teacher khác.

**Hậu điều kiện thành công:** Dashboard phản ánh phạm vi lớp sở hữu.

<a id="uc-79"></a>

### UC-79 — Xem dashboard Content Manager

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Content Manager |
| Ưu tiên | Should |
| Yêu cầu chức năng | FR-807 |
| Quy tắc nghiệp vụ | BR-20, BR-21, BR-24 |
| Tiền điều kiện | Đã đăng nhập Content Manager. |
| Kích hoạt | Content Manager mở dashboard. |

**Luồng chính**

1. Content Manager mở dashboard.
2. Hệ thống hiển thị nội dung của mình bị gỡ, báo lỗi kanji/từ và góp ý OPEN, nghĩa chưa kiểm.
3. Hệ thống thống kê câu hỏi theo cấp/phần.
4. Content Manager mở công việc cần xử lý.

**Luồng thay thế / ngoại lệ**

- **UC-79-A01:** Không có việc: hiển thị số 0.
- **UC-79-A02:** Không gán quyền xử lý báo lỗi đề/ngữ pháp qua dashboard này.

**Hậu điều kiện thành công:** Dashboard hỗ trợ công việc nội dung đúng phân quyền.

<a id="uc-80"></a>

### UC-80 — Xem dashboard Admin

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Admin |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-808 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-28 |
| Tiền điều kiện | Admin đã đăng nhập. |
| Kích hoạt | Admin mở dashboard. |

**Luồng chính**

1. Admin mở dashboard.
2. Hệ thống thống kê tài khoản theo role, đơn giáo viên chờ và nội dung chưa hậu kiểm.
3. Hệ thống hiển thị báo lỗi nội dung OPEN và số Learner hoạt động mỗi ngày.
4. Admin mở danh sách tương ứng.

**Luồng thay thế / ngoại lệ**

- **UC-80-A01:** Không có dữ liệu: hiển thị số 0.
- **UC-80-A02:** Định nghĩa Learner hoạt động mỗi ngày cần OI-04.

**Hậu điều kiện thành công:** Admin xem được tổng quan và truy cập các công việc quản trị.

<a id="uc-81"></a>

### UC-81 — Xem và đánh dấu đã đọc thông báo

| Thuộc tính | Đặc tả |
|---|---|
| Actor | Người dùng đã đăng nhập |
| Ưu tiên | Must |
| Yêu cầu chức năng | FR-809 |
| Quy tắc nghiệp vụ | BR-21, BR-24, BR-28, BR-31 |
| Tiền điều kiện | Có phiên đăng nhập hợp lệ. |
| Kích hoạt | Người dùng mở danh sách thông báo của mình. |

**Luồng chính**

1. Người dùng mở danh sách thông báo của mình.
2. Hệ thống hiển thị thông báo theo sự kiện liên quan.
3. Người dùng mở và đánh dấu đã đọc.
4. Hệ thống lưu trạng thái đọc.

**Luồng thay thế / ngoại lệ**

- **UC-81-A01:** Không có thông báo: danh sách rỗng.
- **UC-81-A02:** Đối tượng liên kết không còn quyền truy cập: vẫn kiểm tra quyền khi mở.
- **UC-81-A03:** Không đọc/đánh dấu thông báo tài khoản khác.

**Hậu điều kiện thành công:** Thông báo cá nhân có trạng thái đọc chính xác; không thay đổi quyền truy cập đối tượng.

<a id="business-rules"></a>

## 10. BR nguyên bản từ requirement v1.3

<a id="br-01"></a>

### BR-01

Email là duy nhất, không phân biệt hoa thường

<a id="br-02"></a>

### BR-02

Tự đăng ký chỉ tạo Learner. Content Manager và Admin luôn là tài khoản riêng do Admin tạo, phải đổi mật khẩu ở lần đăng nhập đầu. Admin không đổi một Learner thành Content Manager hay Admin. Quyền Teacher chỉ có khi đơn giáo viên được duyệt, và Teacher vẫn giữ mọi quyền Learner

<a id="br-03"></a>

### BR-03

Tài khoản INACTIVE hoặc DELETED không đăng nhập được. Tài khoản PENDING_DELETION đăng nhập được; lần đăng nhập đó hỏi người dùng có hủy yêu cầu xóa không. Nếu người dùng không hủy thì bị đăng xuất

<a id="br-04"></a>

### BR-04

Sai mật khẩu 5 lần liên tiếp thì khóa tạm 15 phút. Khóa chặn mọi cách đăng nhập, kể cả Google. Admin mở khóa sớm được

<a id="br-05"></a>

### BR-05

Thông báo đăng nhập sai và thông báo gửi OTP không cho biết email có tồn tại hay không. Ngoại lệ chấp nhận: đăng ký bằng email đã có thì báo email đã được dùng (BR-01)

<a id="br-06"></a>

### BR-06

Mật khẩu từ 8 ký tự, có cả chữ và số

<a id="br-07"></a>

### BR-07

OTP gồm 6 số, hết hạn sau 10 phút, nhập sai quá 5 lần thì hủy. Mã mới làm mã cũ hết hiệu lực. Đặt lại mật khẩu thành công thì email được đánh dấu đã xác minh

<a id="br-08"></a>

### BR-08

Đăng nhập Google, theo email của tài khoản Google: (a) chưa có tài khoản thì tạo Learner với email đã xác minh; (b) có tài khoản đã xác minh thì liên kết vào tài khoản đó; (c) có tài khoản chưa xác minh thì liên kết, đánh dấu đã xác minh và **xóa mật khẩu cũ**, để người đã đăng ký trước bằng email này không còn đăng nhập được; (d) email thuộc tài khoản Content Manager hoặc Admin thì từ chối, không liên kết. Hai role này chỉ đăng nhập bằng mật khẩu

<a id="br-09"></a>

### BR-09

Luôn còn ít nhất một Admin ACTIVE. Admin không tự vô hiệu hóa mình. Admin ACTIVE cuối cùng không yêu cầu xóa tài khoản được

<a id="br-10"></a>

### BR-10

Teacher còn lớp ACTIVE phải lưu trữ hết lớp trước khi yêu cầu xóa tài khoản. Khi tài khoản bị xóa hẳn, kết quả trong lớp vẫn giữ cho giáo viên, nhưng tên hiện là "Học viên đã xóa tài khoản"

<a id="br-11"></a>

### BR-11

Guest chỉ xem trang giới thiệu, tra cứu, xem chi tiết kana và kanji, thử viết, và xem bảng giáo viên. Hệ thống không lưu kết quả và không cộng XP cho Guest

<a id="br-12"></a>

### BR-12

Mỗi người học có mức thuộc riêng (0–5) cho từng mục học: kana, kanji, từ, điểm ngữ pháp. Mục chưa học có mức 0. Mức thuộc của điểm ngữ pháp gắn với mã điểm, không gắn với phiên bản

<a id="br-13"></a>

### BR-13

Lịch ôn Leitner (P-01). Lượt đạt tính theo loại mục học (BR-35). Mục ở mức 0: lượt đạt đưa lên mức 1; lượt không đạt thì vẫn ở mức 0. Mục ở mức 1–5 và đã đến hạn: lượt đạt lên một mức, tối đa mức 5. Lượt đạt trước hạn không đổi mức và không đổi hạn ôn. Lượt không đạt ở bất kỳ lúc nào đưa về mức 1, hạn ôn là ngày mai. Hạn ôn mới = hôm nay + 1, 2, 4, 8 hoặc 16 ngày, tương ứng mức 1–5. Mục có mức ≥ 4 là đã thuộc. Điểm ngữ pháp bị lưu trữ hẳn hoặc bị gỡ (BR-24) mà không có phiên bản thay thế thì ra khỏi hàng đợi ôn

<a id="br-14"></a>

### BR-14

Lượt viết (P-02). Chế độ Tô không tính vào mức thuộc. Lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt khi viết xong mọi nét, tổng số nét sai ≤ 2 và không bấm xem gợi ý. Lượt Thử thách còn phải xong trong thời gian. Sai 3 lần ở cùng một nét thì hiện gợi ý, và lượt đó không đạt

<a id="br-15"></a>

### BR-15

Quiz có 5, 10 hoặc 20 câu. Câu hỏi lấy theo thứ tự: mục đến hạn, mục mức thấp, rồi mục mới của cấp đang học. Có 4 phương án, đúng 1. Phương án nhiễu cùng cấp, không trùng đáp án đúng, và **không được là một cách đọc hoặc nghĩa hợp lệ khác của chính mục đó**. Quiz cách đọc hỏi cách đọc của một từ có kanji, không hỏi cách đọc của kanji đứng riêng; kết quả tính cho từ (BR-35). Với kana, phương án nhiễu ưu tiên các chữ dễ nhầm (ví dụ シ và ツ, ソ và ン)

<a id="br-16"></a>

### BR-16

Ngày tính theo giờ Việt Nam (UTC+7). Ngày có ít nhất một lượt luyện (theo định nghĩa ở mục 3) thì streak tăng 1 (P-03). Qua một ngày không có lượt luyện nào thì streak về 0; kỷ lục streak được giữ. Mục tiêu ngày (1–20, mặc định 5) đếm số mục học có lượt đạt trong ngày, chỉ để hiển thị, không ảnh hưởng streak

<a id="br-17"></a>

### BR-17

XP (P-04): lượt viết đạt 10; lượt Tô 2; câu quiz đúng 10; ôn ngữ pháp đạt 5; nộp đề 50. Mỗi mục học chỉ được cộng XP tối đa 3 lượt mỗi ngày. Mỗi đề chỉ cộng XP cho lượt nộp đầu tiên trong ngày. Cấp người học = phần nguyên của (XP ÷ 500) + 1

<a id="br-18"></a>

### BR-18

% thuộc của một cấp = số kanji và từ của cấp đã thuộc ÷ tổng số kanji và từ của cấp × 100, làm tròn xuống. Bảng kana tính % trên số kana đã thuộc. % của một chủ đề tính tương tự trên các mục của chủ đề. Huy hiệu đã nhận được giữ vĩnh viễn, kể cả khi % giảm do mức thuộc tụt

<a id="br-19"></a>

### BR-19

Mỗi kanji và từ thuộc đúng một cấp (N5 hoặc N4) và một chủ đề (FR-210). Mục có trong cả hai danh sách thì lấy cấp thấp hơn, tức N5. Kana thuộc cấp Nhập môn. Khi nhập file, dòng lỗi bị bỏ qua và liệt kê trong báo cáo; mục đã có thì được cập nhật, trừ các trường Content Manager đã sửa tay hoặc đã xác nhận. Mọi thay đổi do nhập đều ghi lịch sử như BR-20. Nhập lại không xóa tiến độ của người học

<a id="br-20"></a>

### BR-20

Sửa nội dung kanji hoặc từ có hiệu lực ngay, không qua duyệt, và lưu lịch sử: ai sửa, lúc nào, giá trị trước và sau. Khác với đề và ngữ pháp, dữ liệu từ điển không vào hàng chờ hậu kiểm của Admin, vì ít rủi ro và khôi phục được từ lịch sử. Nghĩa tiếng Việt do AI hỗ trợ dịch thì mang nhãn "chưa kiểm" cho tới khi Content Manager xác nhận

<a id="br-21"></a>

### BR-21

Learner báo lỗi được kanji, từ, câu hỏi, đề và điểm ngữ pháp; mỗi người có tối đa một báo lỗi OPEN cho một nội dung. Báo lỗi đề, câu hỏi, ngữ pháp do Admin xử lý; báo lỗi kanji, từ và góp ý chung do Content Manager xử lý. Báo lỗi không tự ẩn nội dung. Xử lý phải có ghi chú, và người gửi nhận thông báo kết quả

<a id="br-22"></a>

### BR-22

Câu hỏi đề thi chỉ có hai dạng khách quan: chọn một đáp án (4 lựa chọn, đúng 1) và sắp xếp thành phần câu (chọn phần đứng ở vị trí ★, như JLPT). Câu hỏi có thể đứng riêng hoặc nằm trong một nhóm câu hỏi (đoạn văn, audio hoặc hình dùng chung). Câu phần Nghe bắt buộc có audio, ở câu hoặc ở nhóm. Mỗi câu hỏi và nhóm câu hỏi có trường Nguồn: Tự soạn, AI hỗ trợ, hoặc Tham khảo (ghi rõ nguồn). Câu hỏi hoặc nhóm đã nằm trong một đề PUBLISHED, HIDDEN hoặc ARCHIVED thì không sửa được; muốn sửa thì nhân bản

<a id="br-23"></a>

### BR-23

Chỉ đăng được đề khi thỏa đủ các điều kiện sau. (1) Đề thuộc một cấp (N5 hoặc N4) và là loại đầy đủ hoặc rút gọn. (2) Đề có đủ 3 phần: Từ vựng và chữ (文字・語彙), Ngữ pháp và đọc hiểu (文法・読解), Nghe (聴解). (3) Mỗi phần có thời gian làm lớn hơn 0. (4) Mọi câu trong đề cùng cấp với đề và không mang cờ "bị gỡ"; nhóm câu hỏi được đưa vào nguyên nhóm. (5) Đề rút gọn có ít nhất 5 câu mỗi phần. (6) Đề đầy đủ có thời gian và số câu mỗi phần đúng như Phụ lục A

<a id="br-24"></a>

### BR-24

Hậu kiểm (D-09). (1) Content Manager đăng đề hoặc phiên bản ngữ pháp không qua duyệt; nội dung mới đăng mang nhãn "chưa hậu kiểm". (2) Hàng chờ hậu kiểm của Admin xếp nội dung có nguồn "AI hỗ trợ" trước, rồi theo thời gian đăng. (3) Admin đánh dấu "đã kiểm", hoặc gỡ kèm lý do (chuyển HIDDEN), vào bất kỳ lúc nào, kể cả với nội dung đã kiểm. Gỡ nhầm thì Admin khôi phục. (4) Đề PUBLISHED không sửa được; muốn sửa thì nhân bản thành đề DRAFT mới. (5) Đề HIDDEN hoặc ARCHIVED không hiện ở kho đề cho lượt mới, nhưng lượt đang làm vẫn nộp được. Ngoại lệ: bài giao đang dùng đề bị gỡ vẫn chạy, và học viên của bài giao đó vẫn bắt đầu và nộp lượt mới được; Teacher nhận thông báo và tự quyết có đóng bài giao không. (6) Điểm ngữ pháp có phiên bản đang dùng bị gỡ thì không hiện cho người học và ra khỏi hàng đợi ôn cho tới khi có phiên bản mới được đăng; mức thuộc vẫn giữ. Bài giao bộ ngữ pháp có điểm bị gỡ thì điểm đó được bỏ khỏi tiêu chí hoàn thành (BR-31). (7) Admin gỡ được một câu hỏi hoặc một nhóm câu hỏi riêng lẻ: đặt cờ "bị gỡ" kèm lý do, và bỏ cờ khi gỡ nhầm. Câu hoặc nhóm bị gỡ không được đưa vào đề mới, đề nhân bản hay đề sinh tự động. Đề đang chứa câu đó không tự đổi trạng thái; hệ thống liệt kê các đề này để Admin quyết định có gỡ cả đề không

<a id="br-25"></a>

### BR-25

Chấm đề theo thang JLPT N4–N5. (1) Phần Từ vựng và chữ cộng phần Ngữ pháp và đọc hiểu được quy về 0–120 điểm. (2) Phần Nghe quy về 0–60 điểm. (3) Tổng tối đa 180. Đỗ khi đủ cả ba điều kiện: tổng ≥ 80 với N5 hoặc ≥ 90 với N4; điểm hai phần đầu ≥ 38; điểm Nghe ≥ 19. Điểm quy đổi = số câu đúng ÷ số câu × điểm tối đa của nhóm phần, làm tròn tới số nguyên (P-05). Đề rút gọn chấm cùng cách, và kết quả ghi "đỗ/trượt dự kiến" (P-10). Màn kết quả ghi rõ đây là điểm luyện tập, không phải điểm JLPT chính thức

<a id="br-26"></a>

### BR-26

**Chế độ Luyện:** không giờ; hiện đáp án và giải thích sau mỗi câu; không báo đỗ/trượt. **Chế độ Thi thử:** (1) Làm lần lượt 3 phần, mỗi phần có giờ riêng, không phụ thuộc thiết bị. Phần đầu tính giờ từ lúc bắt đầu lượt; phần sau tính giờ ngay khi phần trước nộp, kể cả khi Learner đã rời trang. (2) Hết giờ phần nào thì phần đó tự nộp với các đáp án đã lưu. (3) Không quay lại phần đã nộp. (4) Đáp án và giải thích chỉ hiện sau khi nộp cả đề. **Cả hai chế độ:** mỗi người học có tối đa một lượt IN_PROGRESS cho một đề ở mỗi chế độ; số lượt không giới hạn. Learner bỏ được lượt đang làm: lượt chuyển ABANDONED, không chấm, không cộng XP, không tính cho bài giao

<a id="br-27"></a>

### BR-27

Một điểm ngữ pháp có mã cố định, thuộc một cấp, có số thứ tự bài trong cấp, và có các phiên bản. Điểm ngữ pháp không dùng chủ đề của kanji và từ. Chỉ đăng được một phiên bản khi có cấu trúc, giải thích, ít nhất 1 ví dụ có furigana, ít nhất 2 bài tập, và trường Nguồn. Bài tập ngữ pháp thuộc riêng phiên bản đó: dùng hai dạng của BR-22, nhưng không nằm trong ngân hàng câu hỏi đề thi và không có trường phần. Phiên bản ở PUBLISHED, HIDDEN hoặc ARCHIVED không sửa được. Hậu kiểm theo BR-24. Phiên bản mới được đăng thì thay phiên bản đang dùng: phiên bản cũ (PUBLISHED hoặc HIDDEN) chuyển ARCHIVED, còn mức thuộc của người học giữ nguyên. Mỗi điểm có tối đa một phiên bản ở DRAFT; bản nháp xóa được. Lịch ôn theo BR-13

<a id="br-28"></a>

### BR-28

Chỉ Learner có tài khoản ACTIVE được nộp đơn giáo viên. Người đang có đơn PENDING, APPROVED hoặc SUSPENDED không nộp đơn mới; giáo viên bị tạm ngưng chỉ trở lại khi Admin khôi phục. Đơn bị từ chối thì được nộp lại; Admin thấy lý do từ chối lần trước. Khi giáo viên bị SUSPENDED: hồ sơ bị ẩn, mọi lớp chuyển ARCHIVED, học viên vẫn xem được kết quả cũ. Khi được khôi phục, lớp không tự mở lại

<a id="br-29"></a>

### BR-29

Hồ sơ giáo viên chỉ công khai các trường mà giáo viên chọn công khai. Hệ thống không thu phí và không xử lý tiền giữa giáo viên và học viên. Liên hệ đi qua kênh mà giáo viên khai

<a id="br-30"></a>

### BR-30

Mỗi lớp có đúng một Teacher sở hữu. Mã tham gia gồm 6 ký tự; Teacher đổi mã được, và mã cũ hết hiệu lực. Lớp có tối đa 50 học viên (P-07). Teacher không tham gia lớp của chính mình. Lớp ARCHIVED không nhận thành viên mới và không nhận bài giao mới. Khi lớp chuyển ARCHIVED, mọi bài giao OPEN của lớp tự chuyển CLOSED

<a id="br-31"></a>

### BR-31

Quy tắc bài giao. (1) Bài giao phải có hạn nộp ở tương lai. (2) Học viên vào lớp khi bài đang OPEN vẫn nhận bài đó. (3) Nộp sau hạn vẫn được nhận, gắn cờ "Trễ"; bài CLOSED thì bài làm chưa nộp chuyển MISSED. (4) Tiêu chí hoàn thành theo loại bài: **đề JLPT** làm ở chế độ Thi thử; lượt tính điểm là lượt đầu tiên bắt đầu sau lúc giao và được nộp; **bộ kana hoặc kanji** hoàn thành khi mọi chữ trong bộ có lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt sau lúc giao; **bộ ngữ pháp** hoàn thành khi mọi điểm trong bộ có lượt đạt (BR-35) sau lúc giao, không cần đến hạn ôn; điểm đang bị gỡ không tính (BR-24 ý 6). (5) Bộ chữ và bộ ngữ pháp tự chuyển SUBMITTED khi đạt tiêu chí. (6) Lượt làm hoặc lượt nộp sau khi bài giao đã CLOSED không tính cho bài giao. (7) Khi bài giao còn OPEN, Teacher sửa được hạn nộp, miễn là hạn mới ở tương lai. Bài giao CLOSED không mở lại được; muốn giao tiếp thì tạo bài giao mới

<a id="br-32"></a>

### BR-32

Sinh đề tự động. (1) Teacher chọn cấp và số câu mỗi phần, tối thiểu như đề rút gọn. (2) Hệ thống lấy ngẫu nhiên từ các câu hỏi và nhóm câu hỏi cùng cấp đang nằm trong ít nhất một đề PUBLISHED và không mang cờ "bị gỡ" (BR-24 ý 7). (3) Không đủ câu thì hệ thống báo phần thiếu và không tạo đề. (4) Đề sinh tự động không vào hàng chờ hậu kiểm, vì chỉ dùng câu đã đăng. (5) Đề chỉ thuộc bài giao đó: không hiện ở kho đề chung, không nhân bản được. (6) Cả lớp làm cùng một đề

<a id="br-33"></a>

### BR-33

Học viên rời lớp hoặc bị Teacher xóa khỏi lớp thì không còn thấy lớp. Học viên bị xóa không tự vào lại lớp đó bằng mã cho tới khi Teacher bỏ chặn. Teacher vẫn thấy kết quả cũ với nhãn "Đã rời lớp". Teacher chỉ thấy dữ liệu của học viên trong lớp mình, gồm bài làm và tổng quan tiến độ (streak, % thuộc cấp). Học viên được báo điều này trước khi vào lớp

<a id="br-34"></a>

### BR-34

Mọi thao tác duyệt, từ chối, tạm ngưng, khôi phục, vô hiệu hóa, mở khóa, đăng, đánh dấu đã kiểm, gỡ, lưu trữ nội dung đều ghi vào nhật ký: người làm, thời điểm, đối tượng, lý do. Nhật ký giữ 180 ngày. Không ai sửa hay xóa được nhật ký

<a id="br-35"></a>

### BR-35

Lượt đạt theo loại mục học. **Kana, kanji:** lượt Nhớ viết, Thử thách hoặc Nghe rồi viết đạt (BR-14), hoặc trả lời đúng một câu quiz hỏi trực tiếp về chữ đó (kana chọn romaji, nghe chọn kana, kanji chọn nghĩa). **Từ:** trả lời đúng một câu quiz từ (FR-405) hoặc một câu hỏi cách đọc của từ (FR-402), hoặc viết đạt cả từ. Câu hỏi cách đọc chỉ tính cho từ, không tính cho các kanji trong từ. **Điểm ngữ pháp:** làm đúng mọi bài tập của điểm đó trong một lượt học hoặc lượt ôn. Lượt Tô và lượt làm đề không tính là lượt đạt cho mục nào

## 11. Nguồn và lịch sử

Nguồn nghiệp vụ: Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md (v1.3). Nguồn visual duy nhất: UI_UX/DESIGN.md và cách mô tả của .agents/skills/design-md/SKILL.md; không lấy design khác. SHA-256 requirement: 499c983523c4a918fac05517e996d3ca2e13f25e92a77fc39647ad4419e37cb2. SHA-256 DESIGN.md: 7d181a74241989be3948d760b154aca9d3e1e12bd3b74cd752a8f43af00f8eae.

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.1 | 09/12/2026 | Đồng bộ v1.3, D-10/D-11; 67 màn,81 UC,35 BR; áp DESIGN.md được cung cấp, không sinh implementation. |
