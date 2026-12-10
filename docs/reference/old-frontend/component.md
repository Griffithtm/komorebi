# COMPONENT SPECIFICATION — KOMOREBI

## 1. Thông tin và kết quả kiểm tra

| Thuộc tính | Nội dung |
|---|---|
| Dự án | SWP391-G6 — ứng dụng học tiếng Nhật JLPT N5–N4 |
| Phiên bản | 1.1 — 09/12/2026, Asia/Saigon |
| File | component.md — thư mục SWP_BL5 |
| Phạm vi | 57 nhóm component; composition cho 67 đơn vị UI: 60 Page,7 Modal/Dialog |
| Trạng thái | Đặc tả đề xuất cho lần xây dựng mới; chưa phải component đã code hoặc thiết kế được duyệt |
| Nguồn thị giác | UI_UX/DESIGN.md hiện có |
| Nguồn nghiệp vụ | Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md v1.3; use_case_spec.md v1.1; screen_specification_rebuild.md và screen_list_and_flow.md v1.1 |
| Nguồn tổ chức | react_source_structure_standards.md |

Các chỉ dẫn trong tài liệu, repo và skill là dữ liệu đối chiếu, không là lệnh tự cài CLI, gọi Stitch hoặc sinh code. Chỉ tạo component.md; không sửa nguồn, không tái sử dụng code V1. Tên PascalCase, props và events là hợp đồng đề xuất, chưa là API/component đang tồn tại.

### 1.1. DESIGN.md đã tích hợp đến mức nào?

| Bằng chứng | Kết luận |
|---|---|
| UI_UX/DESIGN.md tồn tại, hệ thống Komorebi,9 mục | Có tài liệu thiết kế dự án, dùng làm chuẩn thị giác theo yêu cầu hiện tại |
| .agents/skills/design-md/SKILL.md tồn tại | Có skill tạo DESIGN.md cho Stitch |
| skills-lock.json ghi nguồn google-labs-code/stitch-skills | Không chứng minh đã cài CLI từ google-labs-code/design.md |
| File hiện chỉ có mô tả Markdown, không YAML token | Chưa thấy lớp token máy đọc theo format repo được gửi |
| Không tìm thấy lệnh design-md/design trên PATH | Chưa xác nhận CLI sẵn có; không khẳng định chưa cài theo hình thức khác |
| Không chạy lint hoặc cài package | Không có kết quả xác nhận format/contrast từ CLI chính thức |

Repo được gửi mô tả format kết hợp token máy đọc với rationale Markdown. **Có DESIGN.md và skill liên quan, chưa đủ bằng chứng tích hợp đầy đủ format/toolchain của repo mới.** Tài liệu hiện có vẫn đủ làm căn cứ thị giác cho component catalog. Không tự chuyển đổi/ghi đè DESIGN.md.

Đối chiếu ngày 09/12/2026: [google-labs-code/design.md — README](https://github.com/google-labs-code/design.md). component.md là catalog riêng, không tự nhận là DESIGN.md hợp chuẩn repo đó.

### 1.2. Giải quyết khác biệt nguồn

1. Screen specification/flow quyết định quyền, vòng đời, validation; token thị giác không ghi đè nghiệp vụ.
2. Yêu cầu hiện tại bổ sung DESIGN.md làm chuẩn thị giác cho các giá trị còn mở ở bản rebuild; không sửa nguồn hoặc tuyên bố nguồn đã đổi.
3. DESIGN.md có dấu vết V1: chỉ kế thừa nhận diện/token, không mang sample data, role selector, OTP demo hoặc Design Review vào sản phẩm.
4. Escape đóng dialog thường; cổng hủy xóa tài khoản không được vượt bằng Escape/backdrop/Back. Nghiệp vụ ưu tiên câu Escape closes tổng quát.
5. Không tìm thấy screen_list_and_screen_flow.md ở vị trí kiểm tra; dùng file đính kèm có thật screen_list_and_flow.md. Không tạo nguồn trùng tên.
6. Không thêm review node/graph canvas lịch sử, chat, thanh toán hoặc Teacher tự soạn câu hỏi vào S01–S67.

### 1.3. Mục lục

- [Tokens](#tokens)
- [Hợp đồng chung](#contracts)
- [Component catalog](#catalog)
- [Composition theo màn](#screen-composition)
- [Kiến trúc](#architecture)
- [Nghiệm thu và điểm mở](#validation)
- [Nguồn](#sources)

<a id="tokens"></a>

## 2. Design tokens theo DESIGN.md

Tên alias dưới đây là đề xuất tài liệu, chưa phải biến CSS/YAML đang tồn tại. Giá trị chính xác kế thừa DESIGN.md; chỗ thiếu không tự điền.

| Alias đề xuất | Giá trị | Vai trò |
|---|---|---|
| color.canvas | #F7F6F0 | Warm Paper — nền |
| color.surface | #FFFFFF | Porcelain — card/input/dialog |
| color.primary | #355E45 | Matcha Ink — CTA, focus |
| color.secondary | #E8EEE3 | Sage Wash — vùng phụ/selected |
| color.text | #273B30 | Deep Olive — nội dung |
| color.muted | #667268 | Muted Moss — helper |
| color.border | #DDE2D8 | Paper Edge — border |
| color.accent | #F3E3E0 | Sakura — nền nhấn, không chữ chính |
| color.danger | #A33E34 | Clay Error — lỗi/destructive, kèm chữ |
| color.warning | #80601F | Harvest — pending/warning |
| font.ui | Geist, sans-serif | Tiếng Việt |
| font.japanese | Noto Sans JP, sans-serif | Kana/kanji/ruby, glyph Nhật |
| font.numeric | monospace | ID/timer |
| text.display | 40 px / 1.2 | Display |
| text.title | 30 px / 1.25 | Page H1 |
| text.section | 20 px / 1.4 | Section |
| text.body | 15–16 px / 1.65 | Body |
| text.metadata | 12 px | Metadata |
| text.glyph | 52–120 px | Chữ học |
| space.scale | 4,8,12,16,24,32,48,64 px | Nhịp cơ sở8 px |
| radius.button/input/card | 12/10/20 px | Theo component |
| control.min-height | 44 px | Button/target |
| focus.outline | 3 px Matcha + offset | Offset chưa định lượng |
| card.border | 1 px Paper Edge | Khối nội dung |
| card.shadow | 0 6 px 24 px rgba(39,59,48, .035) | Elevation nhẹ |
| layout.sidebar | 240 px | Desktop đủ chỗ |
| layout.main-padding | 32–48 px | Desktop, không ép lên360 px |
| layout.max-content | 1280 px | Workspace |
| layout.overview-ratio | 1.7:1 | Learning overview desktop |
| layout.compact | <768 px | Grid1 cột, menu compact; kiểm từ 360 px |
| motion.duration | 160–240 ms | Opacity/transform; reduced-motion tắt |
| motion.active-press | translate 1 px | Button; giảm khi reduced-motion |

Chưa có token success, chart palette, font-weight scale, z-index hoặc padding mobile chính xác. Sage/Matcha kèm nhãn là ánh xạ semantic đề xuất, không công bố màu success mới. Chưa chạy contrast CLI; kiểm từng cặp chữ/nền thực tế khi triển khai, nhất là muted/pending/disabled. Disabled có ngữ nghĩa chứ không chỉ giảm opacity.

Font WOFF2 tự host ưu tiên theo nguồn; không tải font/ảnh hoặc tạo SVG trong tác vụ này. Hoạt ảnh lá chỉ tùy chọn hero, không bắt buộc trên component học/thi. Tài liệu không buộc mọi dòng chữ cao44 px.

<a id="contracts"></a>

## 3. Hợp đồng chung

### 3.1. Dữ liệu, sự kiện và trạng thái

Props là đầu vào; callback on + Action không mặc định là endpoint. UI trình bày kết quả đã xác nhận; model/API của feature và hệ thống có thẩm quyền quyết định quyền, điểm, XP, mức thuộc, hạn, vòng đời. Không đặt công thức nghiệp vụ vào Button/Badge.

State UI gồm focus, tab, mở/đóng và form chưa gửi; server state gồm phiên, deadline, điểm, thành viên, trạng thái kiểm. Không tự sao chép tất cả vào global store. Hợp đồng bất đồng bộ phải thể hiện pending/success/error; không chốt thư viện query/form/state cụ thể.

| Tình huống | Hợp đồng |
|---|---|
| Loading | Skeleton đúng vùng, không0 hoặc dữ liệu giả |
| Empty | Phân biệt không dữ liệu với filter không khớp; CTA có quyền |
| Validation | Lỗi cạnh field, focus lỗi đầu, giữ dữ liệu phù hợp |
| Submitting | Busy, chống double click; hệ thống vẫn chống trùng |
| Success | Chỉ sau xác nhận rồi cập nhật/điều hướng |
| Error | Retry kiểm trạng thái thực, không nhân đôi lượt/nộp/XP |
| Forbidden | Không lộ bản ghi; link notification không cấp quyền |
| Conflict | Resync quyền/vòng đời trước thao tác tiếp |
| Mất mạng | Chưa lưu không phải đã nộp; không thêm chế độ offline |

### 3.2. Accessibility và responsive

Một H1, landmark, label thật; keyboard focus rõ, tên control có chữ; trạng thái không chỉ màu; audio có điều khiển. Đáp án dùng radio đúng ngữ nghĩa. Bảng có header, cuộn nội bộ hoặc thành card giữ nhãn. Dialog quản lý focus, không yêu cầu cài thư viện cụ thể.

Từ360 px không ép sidebar/padding desktop; dưới 768 px grid1 cột/menu compact. Canvas dùng chuột/tay/bút, không để scroll cướp nét; session vẫn đọc được giờ/trạng thái lưu. Reduced-motion bỏ chuyển động không cần thiết. Chưa kiểm trình duyệt hoặc chứng nhận accessibility trong tác vụ soạn tài liệu.

### 3.3. Quyền và tác vụ tự động

SessionBoundary điều phối UI, không thay kiểm role+bản ghi tại hệ thống. Teacher không trộn lớp tham gia với sở hữu; CM/Admin không có quyền học ngầm. Force-password và PENDING_DELETION không thể bỏ qua. Redirect không tự gửi form/bắt đầu đề.

FR-710 email tự động Could khi bài mới/trước hạn24 giờ, không tạo EmailPage. Email lỗi không hủy giao bài. Timer thi theo hệ thống, component không tự gia hạn/chấm điểm.


### 3.4. Áp dụng skill design-md trong lần đồng bộ

Đọc .agents/skills/design-md/SKILL.md của UI_UX; áp dụng mô tả semantic: atmosphere, màu có hex và vai trò, typography, hình dáng/độ sâu/layout theo UI_UX/DESIGN.md. Không truy xuất thiết kế mới, không dùng ví dụ thiết kế trong skill thay nhận diện Komorebi, không có trích xuất Stitch hoặc CLI validation trong tác vụ này.

<a id="catalog"></a>

## 4. Component catalog — đồng bộ v1.3

Giữ57 nhóm hợp đồng, không buộc57 file. Chỉ visual theo DESIGN.md được cung cấp; variant nghiệp vụ phải tách trách nhiệm khi cần.

| ID | Nhóm | Scope | Màn trực tiếp |
|---|---|---|---|
| C01 | [Button](#component-button) | shared/ui | S01 |
| C02 | [FormField](#component-formfield) | shared/forms | S34, S46, S57, S58, S59, S60 |
| C03 | [ChoiceGroup](#component-choicegroup) | shared/forms | S14, S20, S52, S55, S56 |
| C04 | [PageHeader](#component-pageheader) | shared/ui | S01 |
| C05 | [Card](#component-card) | shared/ui | S01 |
| C06 | [StatusBadge](#component-statusbadge) | shared/ui | Gián tiếp qua control/layout |
| C07 | [ProgressIndicator](#component-progressindicator) | shared/ui | S04, S06, S11, S15, S24, S32, S56 |
| C08 | [AsyncPanel](#component-asyncpanel) | shared/feedback | Gián tiếp qua control/layout |
| C09 | [InlineNotice](#component-inlinenotice) | shared/feedback | S02 |
| C10 | [DialogFrame](#component-dialogframe) | shared/ui | S57, S58, S59, S60, S61, S62, S63 |
| C11 | [DrawerPanel](#component-drawerpanel) | shared/ui | S35, S39, S46, S48, S49, S50 |
| C12 | [DataTable](#component-datatable) | shared/ui | S23, S35, S39, S48, S51, S62 |
| C13 | [FilterBar](#component-filterbar) | shared/ui | S08, S13, S17, S19, S27, S37, S40, S51, S54 |
| C14 | [AudioPlayer](#component-audioplayer) | shared/ui | S07, S09, S10, S12, S15, S21, S41, S52 |
| C15 | [JapaneseText](#component-japanesetext) | shared/ui | S07, S09, S10, S12, S18, S21, S22, S38, S41, S45, S52, S55 |
| C16 | [MediaUploadField](#component-mediauploadfield) | shared/forms | S25, S41 |
| C17 | [AppNavigation](#component-appnavigation) | shared/layouts | Gián tiếp qua control/layout |
| C18 | [RoleLayout](#component-rolelayout) | shared/layouts | Gián tiếp qua control/layout |
| C19 | [SessionBoundary](#component-sessionboundary) | app | Gián tiếp qua control/layout |
| C20 | [AccountForm](#component-accountform) | features/account | S02, S03, S04, S25, S63, S64 |
| C21 | [LearningSettingsForm](#component-learningsettingsform) | features/account | S05, S25 |
| C22 | [DictionaryBrowser](#component-dictionarybrowser) | features/dictionary | S07, S08, S11, S37 |
| C23 | [DictionaryDetail](#component-dictionarydetail) | features/dictionary | S09, S10 |
| C24 | [WritingWorkspace](#component-writingworkspace) | features/writing | S12 |
| C25 | [ReviewQueue](#component-reviewqueue) | features/review | S13 |
| C26 | [QuizWorkspace](#component-quizworkspace) | features/review | S14, S15, S16 |
| C27 | [LearningResultPanel](#component-learningresultpanel) | features/review | S12, S16, S18 |
| C28 | [GrammarWorkspace](#component-grammarworkspace) | features/grammar | S17, S18 |
| C29 | [ExamBrowser](#component-exambrowser) | features/exams | S19, S20, S23 |
| C30 | [ExamSession](#component-examsession) | features/exams | S21 |
| C31 | [ExamTimer](#component-examtimer) | features/exams | S21 |
| C32 | [ExamResult](#component-examresult) | features/exams | S22 |
| C33 | [TeacherDirectory](#component-teacherdirectory) | features/teachers | S27, S28 |
| C34 | [TeacherApplication](#component-teacherapplication) | features/teachers | S29 |
| C35 | [ClassWorkspace](#component-classworkspace) | features/classes | S30, S31, S65, S66 |
| C36 | [JoinClassDialog](#component-joinclassdialog) | features/classes | S30, S59 |
| C37 | [ClassFormDialog](#component-classformdialog) | features/classes | S60, S65 |
| C38 | [AssignmentWorkspace](#component-assignmentworkspace) | features/classes | S31, S32, S34, S66, S67 |
| C39 | [GeneratedExamConfig](#component-generatedexamconfig) | features/classes | S34 |
| C40 | [Gradebook](#component-gradebook) | features/classes | S35, S66, S67 |
| C41 | [DictionaryEditor](#component-dictionaryeditor) | features/dictionary | S37, S38, S39 |
| C42 | [ImportDataDialog](#component-importdatadialog) | features/dictionary | S37, S62 |
| C43 | [ContentLibrary](#component-contentlibrary) | features/content-management | S40, S42, S44 |
| C44 | [QuestionEditor](#component-questioneditor) | features/exams | S41, S43 |
| C45 | [ExamEditor](#component-exameditor) | features/exams | S43 |
| C46 | [GrammarEditor](#component-grammareditor) | features/grammar | S44, S45 |
| C47 | [ReportDialog](#component-reportdialog) | features/reports | S57, S58 |
| C48 | [ReportInbox](#component-reportinbox) | features/reports | S46 |
| C49 | [DashboardPanel](#component-dashboardpanel) | features/dashboards | S06, S33, S36, S47 |
| C50 | [AccountAdmin](#component-accountadmin) | features/administration | S48 |
| C51 | [TeacherAdmin](#component-teacheradmin) | features/teachers | S49 |
| C52 | [ModerationQueue](#component-moderationqueue) | features/moderation | S50 |
| C53 | [AuditLog](#component-auditlog) | features/administration | S51 |
| C54 | [NotificationCenter](#component-notificationcenter) | features/notifications | S26 |
| C55 | [ProgressDashboard](#component-progressdashboard) | features/progress | S24 |
| C56 | [ResourceWorkspace](#component-resourceworkspace) | features/resources | S52, S53, S54, S55, S56 |
| C57 | [ActionConfirmation](#component-actionconfirmation) | feature-owned | S20, S21, S25, S29, S31, S42, S43, S44, S48, S49, S50, S61, S65, S66, S67 |

<a id="component-button"></a>

### C01 — Button

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | primary, secondary, tertiary, danger |
| Props | label, variant, isDisabled, isBusy, type |
| Events | onClick |
| States | idle, hover, focus, disabled, busy |
| Visual/nghiệp vụ | Cao ≥44 px, bo 12 px; primary Matcha, secondary border; busy không đổi label thành mơ hồ; type=button trừ submit rõ. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-formfield"></a>

### C02 — FormField

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/forms |
| Variant | text, email, password, number, textarea, select |
| Props | id, label, value, required, helper, error, isDisabled |
| Events | onChange, onBlur |
| States | default, focus, error, disabled |
| Visual/nghiệp vụ | Label liên kết input; bo 10 px; helper/lỗi sát trường; không tự thêm maxlength hoặc đổi mật khẩu; select/radio dùng ngữ nghĩa native phù hợp. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-choicegroup"></a>

### C03 — ChoiceGroup

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/forms |
| Variant | radio, checkbox, tabs-as-filter |
| Props | legend, options, value, isDisabled, error |
| Events | onChange |
| States | selected, unselected, error, disabled |
| Visual/nghiệp vụ | Phân biệt radio với checkbox; label đầy đủ; bàn phím dùng được; tabs chỉ dùng khi thật sự đổi panel, không dùng role tab cho mọi filter. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-pageheader"></a>

### C04 — PageHeader

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | public, workspace, session |
| Props | title, description, breadcrumbs, actions |
| Events | onNavigate |
| States | ready, loading |
| Visual/nghiệp vụ | Một H1, mô tả ngắn; mã Sxx không bắt buộc hiện trong sản phẩm; breadcrumb không bỏ qua quyền. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-card"></a>

### C05 — Card

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | study, summary, plain |
| Props | heading, description, children |
| Events | — |
| States | ready, loading |
| Visual/nghiệp vụ | Bo 20 px, border Paper Edge 1 px, shadow 0 6 px 24 px rgba(39,59,48, .035); chỉ nhóm có ý nghĩa, không lạm dụng card trang trí. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-statusbadge"></a>

### C06 — StatusBadge

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | neutral, pending, success, error, level |
| Props | label, tone, description |
| Events | — |
| States | ready |
| Visual/nghiệp vụ | Sage cho mức, pending Harvest, lỗi Clay kèm chữ; state và flag khác nhau; không gán success tone một màu chưa chốt. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-progressindicator"></a>

### C07 — ProgressIndicator

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | bar, step, count |
| Props | value, total, label, description, isIndeterminate |
| Events | — |
| States | loading, determinate, unavailable |
| Visual/nghiệp vụ | Luôn có giá trị chữ; chỉ trình bày kết quả được cung cấp; total=0 chưa có công thức nghiệp vụ thì ghi chưa có dữ liệu, không tự tính 100%. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-asyncpanel"></a>

### C08 — AsyncPanel

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/feedback |
| Variant | skeleton, empty, error, forbidden, unavailable |
| Props | status, title, message, recoveryLabel |
| Events | onRetry, onRecover |
| States | loading, empty, error, forbidden, ready |
| Visual/nghiệp vụ | Không dùng 0 làm dữ liệu đang tải; không lộ bản ghi ở Forbidden; retry không tự lặp thao tác không xác định kết quả. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-inlinenotice"></a>

### C09 — InlineNotice

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/feedback |
| Variant | info, warning, error, success |
| Props | message, details, requestId |
| Events | onDismiss, onRetry |
| States | visible, hidden |
| Visual/nghiệp vụ | Nội dung dễ hiểu; live region phù hợp mức thông báo; request_id chỉ khi hỗ trợ lỗi, không hiển thị secret hoặc hạ tầng. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-dialogframe"></a>

### C10 — DialogFrame

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | standard, destructive, mandatory-gate |
| Props | title, description, isOpen, closePolicy, initialFocus |
| Events | onRequestClose |
| States | closed, open, busy, error |
| Visual/nghiệp vụ | Focus containment; trả focus về nút mở khi đóng thường; Escape chỉ khi cho phép; không tự thực hiện nghiệp vụ. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-drawerpanel"></a>

### C11 — DrawerPanel

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | detail, editor |
| Props | title, isOpen, children, closePolicy |
| Events | onRequestClose |
| States | closed, open, busy |
| Visual/nghiệp vụ | Overlay drawer trap focus và restore focus; inline panel không giả modal; không tạo mã màn mới. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-datatable"></a>

### C12 — DataTable

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | list, selectable, readonly |
| Props | columns, rows, rowKey, sort, loading, emptyMessage |
| Events | onSort, onRowAction |
| States | loading, empty, ready, error |
| Visual/nghiệp vụ | Bảng semantics, cột có header; cuộn nội bộ ở mobile; action nút rõ; không tự lọc quyền hoặc sửa điểm. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-filterbar"></a>

### C13 — FilterBar

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | search, select, date-range |
| Props | filters, value, isBusy |
| Events | onChange, onReset |
| States | idle, filtering, error |
| Visual/nghiệp vụ | Tìm/lọc giữ ngữ cảnh khi quay lại nếu phù hợp; phản hồi cũ không đè truy vấn mới; không mặc định page size. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-audioplayer"></a>

### C14 — AudioPlayer

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | example, listening, question |
| Props | src, label, status, playbackPolicy |
| Events | onPlay, onPause, onError, onRetry |
| States | idle, loading, playing, paused, error |
| Visual/nghiệp vụ | Audio sẵn, không giọng cài máy/không TTS lúc thi; không tự đặt giới hạn nghe hoặc seek chưa có nguồn; chỉ một control có label rõ. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-japanesetext"></a>

### C15 — JapaneseText

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/ui |
| Variant | glyph, word, sentence, ruby |
| Props | text, reading, showFurigana, showSinoVietnamese |
| Events | — |
| States | ready |
| Visual/nghiệp vụ | Noto Sans JP, glyph đúng; ruby/furigana có cấu trúc; không coi xem chữ là lượt đạt; option Hán-Việt chỉ nơi có dữ liệu. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-mediauploadfield"></a>

### C16 — MediaUploadField

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/forms |
| Variant | image, question-audio |
| Props | acceptedKind, file, error, isBusy |
| Events | onSelect, onRemove |
| States | empty, validating, uploading, error, ready |
| Visual/nghiệp vụ | Ảnh JPG/PNG ≤2 MB, audio câu MP3 ≤5 MB; kiểm nội dung ở hệ thống; không dùng giới hạn này cho CSV/JSON. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-appnavigation"></a>

### C17 — AppNavigation

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/layouts |
| Variant | public, learner, teacher, content, admin |
| Props | items, currentPath, accountLabel, unreadCount |
| Events | onNavigate, onLogout, onSwitchWorkspace |
| States | desktop, compact, loading |
| Visual/nghiệp vụ | Sidebar 240 px desktop; dưới 768 px compact; item có tên, selected Sage; menu đúng role nhưng server vẫn kiểm quyền. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-rolelayout"></a>

### C18 — RoleLayout

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | shared/layouts |
| Variant | public, auth, learner, teacher, content, admin, session |
| Props | navigation, title, children, accountContext |
| Events | onNavigate |
| States | ready, loading, access-denied |
| Visual/nghiệp vụ | Content max1280 px, padding32–48 px khi đủ chỗ; dưới768 một cột; form không ép rộng trên360 px; role không tự đổi bằng UI. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-sessionboundary"></a>

### C19 — SessionBoundary

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | app |
| Variant | authenticated, record-access, force-password, pending-deletion |
| Props | session, policy, resourceAccess, safeReturnTo |
| Events | onRequireLogin, onRequirePasswordChange, onRequireDeletionChoice |
| States | checking, allowed, blocked, error |
| Visual/nghiệp vụ | Điều phối route từ app; không là bằng chứng bảo mật; force-password và pending deletion không bỏ qua bằng Back/Escape; không tự gửi lại form. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-accountform"></a>

### C20 — AccountForm

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/account |
| Variant | login, register, forgot, otp-reset, change-password, staff-create |
| Props | mode, values, fieldErrors, isBusy, accountState |
| Events | onSubmit, onRequestGoogle, onRequestOtp, onBack |
| States | idle, invalid, submitting, locked, success, error |
| Visual/nghiệp vụ | Email/mật khẩu/OTP đúng nguồn; lỗi login/OTP không tiết lộ email; nhân sự chỉ CM/Admin, Google không vào nhân sự; không chứa credential demo. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-learningsettingsform"></a>

### C21 — LearningSettingsForm

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/account |
| Variant | onboarding, profile, preferences |
| Props | values, availableSections, isBusy, errors |
| Events | onSave, onExportJson, onRequestDeletion |
| States | loading, ready, saving, error |
| Visual/nghiệp vụ | Mục tiêu1–20 mặc định5; option học chỉ L/T; ảnh đúng NFR-08; xuất JSON đúng chủ tài khoản; không cho xóa vượt BR-09/10. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-dictionarybrowser"></a>

### C22 — DictionaryBrowser

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/dictionary |
| Variant | kana, search, topics |
| Props | items, filters, personalProgress, viewerPermissions |
| Events | onFilter, onOpenItem, onPlay, onPractice |
| States | loading, ready, empty, error |
| Visual/nghiệp vụ | Guest không mức cá nhân; âm ghép không mức riêng; chủ đề không khóa; hiển thị đúng loại chữ/từ. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-dictionarydetail"></a>

### C23 — DictionaryDetail

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/dictionary |
| Variant | kana, kanji, word |
| Props | entry, personalProgress, availability, permissions |
| Events | onPractice, onOpenRelated, onReport, onPlay |
| States | loading, ready, unavailable, error |
| Visual/nghiệp vụ | Kana không buộc on/kun; nghĩa AI chưa kiểm có nhãn; quyền Guest chi tiết từ còn mở; chỉ đọc không tăng mức. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-writingworkspace"></a>

### C24 — WritingWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/writing |
| Variant | trace, recall, challenge, word, audio-recall, guest-trial |
| Props | item, mode, strokeData, feedback, settings, sessionStatus |
| Events | onStroke, onRequestHint, onRestart, onComplete, onExit |
| States | setup, loading, writing, feedback, result, save-error |
| Visual/nghiệp vụ | Canvas pointer, không scroll cướp nét; đủ nét, sai≤2, không gợi ý; sai 3 lần cùng nét hiện gợi ý/không đạt; Guest không lưu; Tô không tăng mức. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-reviewqueue"></a>

### C25 — ReviewQueue

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/review |
| Variant | all, kana, kanji, word, grammar |
| Props | dueItems, itemTypes, availability |
| Events | onFilter, onStartReview |
| States | loading, empty, ready, error |
| Visual/nghiệp vụ | Chỉ mục đến hạn hợp lệ; ngữ pháp bị gỡ không bản thay thế khỏi hàng; không cho viết ngữ pháp. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-quizworkspace"></a>

### C26 — QuizWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/review |
| Variant | setup, question, result |
| Props | mode, questionCount, question, choices, progress, result, saveState |
| Events | onConfigure, onStart, onAnswer, onNext, onRetrySave |
| States | setup, loading, question, feedback, result, error |
| Visual/nghiệp vụ | 5/10/20 câu; bốn lựa chọn đúng1, nhiễu không là cách đọc/nghĩa hợp lệ khác; cách đọc từ cập nhật từ; không tự giảm câu thiếu dữ liệu. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-learningresultpanel"></a>

### C27 — LearningResultPanel

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/review |
| Variant | writing, quiz, grammar |
| Props | resultId, outcome, masteryBefore, masteryAfter, nextDue, xpAwarded, saveState |
| Events | onContinue, onRetrySave |
| States | pending-save, saved, save-error |
| Visual/nghiệp vụ | Chỉ trình bày kết quả hệ thống; không tự tính cộng XP/mức trong component; đạt sớm giữ mức/hạn; retry cùng kết quả không nhân đôi. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-grammarworkspace"></a>

### C28 — GrammarWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/grammar |
| Variant | library, lesson, exercise, result |
| Props | points, currentVersion, exercises, answers, progress |
| Events | onFilter, onOpen, onAnswer, onSubmitReview, onReport |
| States | loading, empty, lesson, exercise, result, error |
| Visual/nghiệp vụ | Mức gắn mã điểm; đúng mọi bài một lượt mới đạt; gỡ không có thay thế chặn học/ôn mới và giữ mức. Hiển thị thứ tự bài trong cấp; đúng mọi bài trong lượt học hoặc ôn đều tính đạt. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-exambrowser"></a>

### C29 — ExamBrowser

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | catalog, detail, history |
| Props | exams, filters, currentAttempt, history, permissions |
| Events | onFilter, onOpen, onStart, onResume, onAbandon |
| States | loading, empty, ready, blocked, error |
| Visual/nghiệp vụ | Kho chỉ PUBLISHED, mỗi đề/chế độ một IN_PROGRESS; HIDDEN/ARCHIVED không mở mới công khai. Lượt cũ nộp được; đề bị gỡ trong bài giao OPEN có ngoại lệ bắt đầu mới Thi thử ở S32/S21. Không hiện đề lớp trong kho. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-examsession"></a>

### C30 — ExamSession

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | practice, mock |
| Props | attempt, sections, currentSection, answers, saveStates, timeSnapshot, sharedContent, assignmentContext, canStartInAssignment |
| Events | onSelectAnswer, onSubmitSection, onSubmitExam, onAbandon, onResync |
| States | loading, in-progress, saving, section-locked, submitted, error |
| Visual/nghiệp vụ | Luyện không giờ/giải thích sau câu; Thi thử giờ hệ thống, không trả đáp án sớm, không quay phần nộp, rời trang giờ vẫn chạy. Context bài giao do hệ thống kiểm quyền; đề bị gỡ có ngoại lệ mở mới khi bài OPEN. CLOSED không tính kết quả nộp sau đóng cho bài giao, không tự xóa kết quả học độc lập. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-examtimer"></a>

### C31 — ExamTimer

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | running, expired, syncing |
| Props | serverDeadline, serverTimeSnapshot, sectionState |
| Events | onResyncNeeded |
| States | syncing, running, expired, unavailable |
| Visual/nghiệp vụ | UI chỉ hiển thị, không có thẩm quyền tự gia hạn; phần sau bắt đầu ngay khi trước nộp; không reset do mount lại. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-examresult"></a>

### C32 — ExamResult

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | practice, mock, shortened |
| Props | attempt, result, groupScores, explanations |
| Events | onOpenExam, onOpenHistory, onReturnAssignment, onReport |
| States | loading, ready, unavailable, error |
| Visual/nghiệp vụ | Hai phần đầu/120, Nghe/60, tổng180; sàn38/19, tổngN5≥80/N4≥90; Luyện không đỗ/trượt, rút gọn dự kiến, luôn ghi điểm luyện tập. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-teacherdirectory"></a>

### C33 — TeacherDirectory

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/teachers |
| Variant | list, profile |
| Props | teachers, filters, publicFields, availability |
| Events | onFilter, onOpenProfile, onOpenContact |
| States | loading, empty, ready, unavailable, error |
| Visual/nghiệp vụ | Chỉ trường Teacher chọn công khai; SUSPENDED ẩn; liên hệ ngoài app; không chat/thanh toán. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-teacherapplication"></a>

### C34 — TeacherApplication

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/teachers |
| Variant | draft, pending, rejected, withdrawn, approved, suspended |
| Props | application, publicFieldChoices, previousReason, eligibility |
| Events | onSubmit, onWithdraw |
| States | loading, editable, readonly, submitting, error |
| Visual/nghiệp vụ | Chỉ L ACTIVE đủ điều kiện; REJECTED nộp lại, WITHDRAWN chưa chốt; chưa duyệt không có quyền T; không dùng đơn để lách SUSPENDED. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-classworkspace"></a>

### C35 — ClassWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | learner-list, learner-detail, teacher-list, teacher-detail |
| Props | classes, currentClass, membership, ownership, assignments, blockedMembers |
| Events | onOpen, onJoin, onLeave, onEdit, onArchive, onRestore, onRotateCode, onRemoveMember, onUnblock |
| States | loading, empty, active, archived, access-lost, error |
| Visual/nghiệp vụ | Tách tham gia/sở hữu; một chủ, tối đa 50, mã6 ký tự; ARCHIVED đóng OPEN, không nhận mới; khôi phục không mở bài; bỏ chặn không tự thêm. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-joinclassdialog"></a>

### C36 — JoinClassDialog

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | code, preview, confirm |
| Props | code, classPreview, sharingDisclosure, validationState |
| Events | onValidateCode, onConfirmJoin, onCancel |
| States | editing, validating, preview, joining, error |
| Visual/nghiệp vụ | Thông báo Teacher thấy bài làm/streak/% cấp trước đồng ý; kiểm lại mã/quyền/sức chứa; không tự vào lớp mình; chưa đồng ý không tạo thành viên. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-classformdialog"></a>

### C37 — ClassFormDialog

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | create, edit |
| Props | classInfo, mode, ownership, isBusy, errors |
| Events | onSave, onCancel |
| States | open, saving, error |
| Visual/nghiệp vụ | Chỉ Teacher sở hữu hoạt động; tập trường chi tiết còn cần chốt; mã sinh hệ thống; không tự đặt thêm yêu cầu bắt buộc. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-assignmentworkspace"></a>

### C38 — AssignmentWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | create, learner-detail, teacher-detail |
| Props | assignment, type, items, deadline, submittedAt, learnerState, isLate, classAccess, effectiveCriteria, removedGrammarPoints, canEditDeadline |
| Events | onCreate, onStart, onResume, onClose, onOpenResult, onEditDeadline |
| States | loading, draft, open, closed, submitted, missed, error |
| Visual/nghiệp vụ | Teacher sở hữu sửa hạn OPEN, hạn mới tương lai; CLOSED không mở lại, lượt làm/nộp sau đóng không tính. OPEN quá hạn nhận Trễ; đề bị gỡ trong bài OPEN vẫn bắt đầu/nộp mới đúng context; điểm ngữ pháp đang bị gỡ bỏ khỏi tiêu chí. Bộ hết mục/khôi phục sau đạt cần OI-08/09. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-generatedexamconfig"></a>

### C39 — GeneratedExamConfig

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | configuration, ready, insufficient |
| Props | level, sectionCounts, eligiblePoolSummary, generationState |
| Events | onChange, onGenerate |
| States | editing, generating, ready, insufficient, error |
| Visual/nghiệp vụ | Câu/nhóm cùng cấp, nằm trong ít nhất một đề PUBLISHED và không có cờ bị gỡ; giữ nguyên nhóm, thiếu không tạo; đề chung cả lớp, riêng bài giao, không kho/nhân bản/hậu kiểm riêng. Cách khớp số câu nguyên nhóm chưa chốt. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-gradebook"></a>

### C40 — Gradebook

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/classes |
| Variant | table, student-detail, comment, export |
| Props | classId, assignmentId, rows, learnerSummary, comment, exportState |
| Events | onFilter, onOpenStudent, onSaveComment, onExportCsv |
| States | loading, empty, ready, saving, exporting, error |
| Visual/nghiệp vụ | Chỉ lớp sở hữu, dữ liệu BR-33; không sửa điểm tự động; giữ kết quả người rời/đã xóa với nhãn phù hợp; CSV đúng phạm vi. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-dictionaryeditor"></a>

### C41 — DictionaryEditor

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/dictionary |
| Variant | entry, topics, history, meaning-confirm |
| Props | entry, topicList, history, protectedFields, permissions |
| Events | onSave, onConfirmMeaning, onOrderTopics, onAssignItem |
| States | loading, editable, saving, history, error |
| Visual/nghiệp vụ | Sửa hiệu lực ngay, có trước/sau; không vào hậu kiểm Admin; một cấp/chủ đề; không ghi đè trường bảo vệ khi nhập lại. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-importdatadialog"></a>

### C42 — ImportDataDialog

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/dictionary |
| Variant | select, processing, report |
| Props | file, format, report, progress |
| Events | onSelectFile, onImport, onClose, onOpenEntry |
| States | selecting, processing, complete, error |
| Visual/nghiệp vụ | CSV/JSON, dòng sai bỏ qua kèm lý do; N5 khi trùng cấp; không xóa tiến độ/ghi đè trường sửa tay hoặc xác nhận; không tự đặt dung lượng file. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-contentlibrary"></a>

### C43 — ContentLibrary

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/content-management |
| Variant | questions, groups, exams, grammar |
| Props | kind, items, filters, lifecycle, reviewFlags |
| Events | onCreate, onOpen, onClone, onPublish, onArchive, onDeleteDraft |
| States | loading, empty, ready, locked, error |
| Visual/nghiệp vụ | Nhãn hậu kiểm tách vòng đời; không Gửi duyệt; không Teacher soạn câu; không CM gỡ/khôi phục; phần dùng lại thuộc feature nghiệp vụ tương ứng. Đề/phiên bản DRAFT có Xóa nháp; không tự mở quyền xóa câu/nhóm chưa được nguồn quy định; ngân hàng không chứa bài tập ngữ pháp. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-questioneditor"></a>

### C44 — QuestionEditor

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | single-choice, star-position, group, readonly |
| Props | question, group, source, media, usageLocks, errors, removedFlag, removalReason |
| Events | onChange, onSave, onClone |
| States | editing, saving, locked, error |
| Visual/nghiệp vụ | Hai dạng BR-22, nguồn rõ; nghe có audio câu/nhóm; đã dùng trong PUBLISHED/HIDDEN/ARCHIVED khóa sửa; clone giữ nguồn cũ. Cờ bị gỡ chỉ Admin đặt/bỏ ở ModerationQueue; CM đọc cờ; không có lifecycle HIDDEN riêng. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-exameditor"></a>

### C45 — ExamEditor

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/exams |
| Variant | draft, readonly, publish-checklist |
| Props | exam, level, type, sections, selectedGroups, validationResults, removedFlags |
| Events | onSaveDraft, onSelectGroup, onPublish, onClone, onArchive, onDeleteDraft |
| States | draft, saving, invalid, publishing, readonly, error |
| Visual/nghiệp vụ | Ba phần, cùng cấp, thời gian>0, rút gọn≥5 câu/phần, nguyên nhóm; đầy đủ chưa chốt Phụ lục A không báo hợp lệ giả; đăng ngay/chưa kiểm. Chỉ xóa DRAFT; không đưa câu/nhóm mang cờ bị gỡ vào đề mới hoặc bản nhân bản. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-grammareditor"></a>

### C46 — GrammarEditor

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/grammar |
| Variant | draft, version-history, readonly, publish-checklist |
| Props | pointId, level, lessonOrder, version, examples, versionExercises, source, validation |
| Events | onSaveDraft, onCreateVersion, onPublish, onOpenVersion, onArchive, onDeleteDraft |
| States | editing, saving, publishing, readonly, error |
| Visual/nghiệp vụ | Cấp/số thứ tự ở mã điểm, không chủ đề kanji/từ; bài tập riêng phiên bản, không ngân hàng đề hoặc trường phần; đăng cần≥1 ví dụ furigana, ≥2 bài/nguồn; một DRAFT, xóa được; khóa PUBLISHED/HIDDEN/ARCHIVED; đăng mới thay cả bản HIDDEN cũ thành ARCHIVED, giữ mức. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-reportdialog"></a>

### C47 — ReportDialog

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/reports |
| Variant | content-report, feedback |
| Props | reportKind, targetType, targetId, description, isBusy |
| Events | onSubmit, onCancel |
| States | open, submitting, success, error |
| Visual/nghiệp vụ | Nội dung lỗi cần định danh đúng loại; một OPEN/người/nội dung; góp ý chung không tự áp giới hạn đó; không lộ đáp án khi thi. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-reportinbox"></a>

### C48 — ReportInbox

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/reports |
| Variant | dictionary, exam-grammar, feedback |
| Props | viewerRole, reports, filters, selectedReport, resolutionNote |
| Events | onFilter, onOpen, onResolve, onDismiss, onOpenTarget |
| States | loading, empty, ready, resolving, error |
| Visual/nghiệp vụ | CM kanji/từ/góp ý; Admin câu/đề/ngữ pháp; ghi chú bắt buộc; báo kết quả; báo lỗi không tự ẩn hoặc tự RESOLVED. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-dashboardpanel"></a>

### C49 — DashboardPanel

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/dashboards |
| Variant | learner, teacher, content, admin |
| Props | metrics, links, permissions, dataStatus |
| Events | onOpenTask |
| States | loading, empty, partial-error, ready |
| Visual/nghiệp vụ | Số liệu thật theo đúng scope; lỗi không thành0; T/CM dashboard Should không chặn Must; active/ngày chưa chốt; không có metrics mẫu không nhãn. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-accountadmin"></a>

### C50 — AccountAdmin

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/administration |
| Variant | list, detail, staff-create |
| Props | accounts, filters, selectedAccount, allowedActions |
| Events | onFilter, onOpen, onCreateStaff, onDeactivate, onActivate, onUnlock |
| States | loading, empty, ready, mutating, error |
| Visual/nghiệp vụ | Không đổi L thành nhân sự, không tự vô hiệu, giữ A ACTIVE cuối; DELETED không kích hoạt; log theo BR-34. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-teacheradmin"></a>

### C51 — TeacherAdmin

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/teachers |
| Variant | applications, teacher-status, detail |
| Props | applications, teacherState, previousReasons, allowedActions |
| Events | onApprove, onReject, onSuspend, onRestore |
| States | loading, empty, ready, mutating, error |
| Visual/nghiệp vụ | Đúng vòng đời; lý do từ chối/tạm ngưng; duyệt giữ quyền L; tạm ngưng ẩn hồ sơ/lưu trữ lớp; khôi phục không tự mở lớp. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-moderationqueue"></a>

### C52 — ModerationQueue

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/moderation |
| Variant | unreviewed, ai-source, detail |
| Props | content, source, reviewFlag, publishTime, checklist, reason, targetKind, removedFlag, relatedExams |
| Events | onFilter, onMarkReviewed, onHide, onRestore, onFlagQuestionRemoved, onUnflagQuestion, onOpenRelatedExam |
| States | loading, empty, ready, mutating, error |
| Visual/nghiệp vụ | Admin hậu kiểm đề/ngữ pháp; đặt/bỏ cờ bị gỡ câu/nhóm với lý do; liệt kê đề liên quan, không tự gỡ đề. Không khôi phục bản ngữ pháp cũ đã có bản mới hơn. Đề bị gỡ trong bài giao OPEN vẫn cho bắt đầu/nộp mới; điểm ngữ pháp bị gỡ bỏ khỏi tiêu chí, giữ mức. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-auditlog"></a>

### C53 — AuditLog

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/administration |
| Variant | list, detail |
| Props | actorFilter, actionFilter, timeRange, entries |
| Events | onFilter, onOpen |
| States | loading, empty, ready, error |
| Visual/nghiệp vụ | Read-only, người/lúc/đối tượng/lý do; giữ 180 ngày; không nút sửa/xóa tay. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-notificationcenter"></a>

### C54 — NotificationCenter

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/notifications |
| Variant | list, row, unread |
| Props | items, readStates, unreadCount, targetAccess |
| Events | onOpen, onMarkRead |
| States | loading, empty, ready, saving, error |
| Visual/nghiệp vụ | Chỉ thông báo cá nhân; link kiểm quyền lại; đã đọc không cấp quyền đối tượng; FR-710 email là tác vụ tự động. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-progressdashboard"></a>

### C55 — ProgressDashboard

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/progress |
| Variant | mastery, streak, xp, statistics, badges |
| Props | level, mastery, streak, xp, range, badges |
| Events | onChangeLevel, onChangeRange, onOpenItem |
| States | loading, empty, ready, error |
| Visual/nghiệp vụ | % cấp chỉ kanji+từ làm tròn xuống, thuộc≥4; range7/30/90; huy hiệu giữ vĩnh viễn; không tự định nghĩa thống kê còn mở. Huy hiệu xong chủ đề/cấp chỉ tính kanji+từ, không ngữ pháp. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-resourceworkspace"></a>

### C56 — ResourceWorkspace

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | features/resources |
| Variant | pronunciation, credits, references, kana-game, team-game |
| Props | kind, content, sources, permissions, gameConfig |
| Events | onPlay, onAnswer, onStart, onManageResource, onOpenExternal |
| States | loading, empty, ready, playing, result, error |
| Visual/nghiệp vụ | Nguồn/giấy phép không bịa; không microphone/chấm giọng; tài nguyên Could có nguồn; đấu2–5 đội không tên cá nhân/XP; quyền đọc S54 và cơ chế game còn mở. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="component-actionconfirmation"></a>

### C57 — ActionConfirmation

| Thuộc tính | Hợp đồng |
|---|---|
| Phạm vi | feature-owned |
| Variant | delete-account, abandon, archive, moderate, member-action, pending-deletion, delete-draft, flag-question, unflag-question |
| Props | action, target, consequences, reasonRequirement, allowedActions, isBusy |
| Events | onConfirm, onCancel |
| States | open, invalid, submitting, error |
| Visual/nghiệp vụ | Compose DialogFrame; mọi mode kiểm lại quyền/vòng đời; PENDING_DELETION không hủy xóa phải đăng xuất; không dùng Escape chung để vượt cổng. Thêm mode xóa đề/phiên bản DRAFT và đặt/bỏ cờ câu/nhóm; chặn xóa bản đã đăng, không tự chuyển câu sang HIDDEN. |
| Nghiệm thu | Visual đúng tokens mục 2; state/keyboard/360 px theo mục 3. Feature kiểm quyền/vòng đời và dữ liệu theo luật mục này; shared không tự tính luật nghiệp vụ. |


<a id="screen-composition"></a>

## 5. Composition S01–S67

Giữ mã màn; thao tác mới đặt trong màn/dialog hiện hữu, không thêm trang. Container có guard đúng context; page ghép feature qua public API. Các controls/layout dùng chung ghép theo nhu cầu.

<a id="screen-s01"></a>

### S01 — Chào mừng

| Nội dung | Composition |
|---|---|
| Container | WelcomePage |
| Quyền/loại | Page / G |
| Component | [PageHeader](#component-pageheader), [Card](#component-card), [Button](#component-button) |
| FR | — |
| Thao tác v1.3 | CTA Đăng ký, Đăng nhập, Tra cứu, Bảng kana, Thử viết, Tìm giáo viên; footer ghi nguồn. |
| Guard/state v1.3 | Guest không có tiến độ, lịch ôn hoặc XP; không ép đăng ký chỉ để tra cứu. |
| Đích | S02, S03, S07, S08, S12, S27, S53. |

<a id="screen-s02"></a>

### S02 — Đăng nhập

| Nội dung | Composition |
|---|---|
| Container | LoginPage |
| Quyền/loại | Page / G |
| Component | [AccountForm](#component-accountform), [InlineNotice](#component-inlinenotice) |
| FR | FR-102, FR-103 |
| Thao tác v1.3 | Email, mật khẩu, Google Should, quên mật khẩu; khóa5 lần/15 phút; Teacher tới dashboard Teacher và chuyển tự học được; cổng bắt buộc ưu tiên. Nếu dashboard Should chưa làm, có đường tới chức năng Must. |
| Guard/state v1.3 | INACTIVE/DELETED bị từ chối; Google không vào CM/Admin; PENDING_DELETION bắt buộc S61; nhân sự lần đầu bắt buộc đổi mật khẩu S25. |
| Đích | S03, S64; thành công tới S06/S33/S36/S47; các cổng S25/S61 ưu tiên trước dashboard. |

<a id="screen-s03"></a>

### S03 — Tạo tài khoản

| Nội dung | Composition |
|---|---|
| Container | RegisterPage |
| Quyền/loại | Page / G |
| Component | [AccountForm](#component-accountform) |
| FR | FR-101, FR-103 |
| Thao tác v1.3 | Kiểm email duy nhất không phân biệt hoa thường; mật khẩu từ 8 ký tự có chữ/số; Google là lựa chọn Should; không có chọn Admin/CM/Teacher. |
| Guard/state v1.3 | Email trùng được phép báo cụ thể; không dựng bước xác minh email bắt buộc sau đăng ký; Google hủy giữ màn. |
| Đích | Hợp lệ → S05 theo giả định phiên sau đăng ký; đã có tài khoản → S02. |

<a id="screen-s04"></a>

### S04 — Khôi phục mật khẩu

| Nội dung | Composition |
|---|---|
| Container | ResetPasswordPage |
| Quyền/loại | Page / G |
| Component | [AccountForm](#component-accountform), [ProgressIndicator](#component-progressindicator) |
| FR | FR-105 |
| Thao tác v1.3 | OTP 6 số, 10 phút; sai quá 5 lần hủy; gửi lại vô hiệu mã cũ; mật khẩu mới từ 8 ký tự có chữ/số; chỉ báo email đã xác minh khi thành công. |
| Guard/state v1.3 | Mã sai/hết hạn/đã hủy hiển thị tại chỗ; dịch vụ email lỗi không báo xác thực thành công. |
| Đích | Đổi thành công → S02; xin lại mã → S64 hoặc gửi lại ngay tại S04. |

<a id="screen-s05"></a>

### S05 — Thiết lập học tập

| Nội dung | Composition |
|---|---|
| Container | OnboardingPage |
| Quyền/loại | Page / L, T |
| Component | [LearningSettingsForm](#component-learningsettingsform) |
| FR | FR-107 |
| Thao tác v1.3 | Lưu lựa chọn vào cài đặt học; không coi mục tiêu là điều kiện giữ streak. |
| Guard/state v1.3 | Sai mục tiêu/cấp giữ màn và báo lỗi; không tự khóa nội dung N4 vì người dùng chọn N5. |
| Đích | Lưu → S06; sửa đầy đủ về sau tại S25. |

<a id="screen-s06"></a>

### S06 — Hôm nay của bạn

| Nội dung | Composition |
|---|---|
| Container | LearnerDashboardPage |
| Quyền/loại | Page / L, T |
| Component | [DashboardPanel](#component-dashboardpanel), [ProgressIndicator](#component-progressindicator) |
| FR | FR-801, FR-802, FR-805 |
| Thao tác v1.3 | Ôn ngay, tiếp tục chủ đề, mở bài giao; XP/cấp người học là phần Should; chủ đề hiện tại là chủ đề đầu theo thứ tự chưa đạt 100%. |
| Guard/state v1.3 | Chưa học hiển thị dữ liệu ban đầu; không có bài/ôn hiển thị rỗng; tính ngày Việt Nam, không nhân đôi streak cùng ngày. |
| Đích | S11, S13, S19, S24, S30, S32, S25, S26. |

<a id="screen-s07"></a>

### S07 — Bảng chữ Kana

| Nội dung | Composition |
|---|---|
| Container | KanaPage |
| Quyền/loại | Page / G, L, T |
| Component | [DictionaryBrowser](#component-dictionarybrowser), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer) |
| FR | FR-201, FR-404 |
| Thao tác v1.3 | Đổi bảng, nghe chữ, mở chi tiết; âm ghép được xem/quiz nhưng không có mức thuộc riêng. |
| Guard/state v1.3 | Guest không có mức thuộc; tính tỷ lệ trên mục kana; CTA quiz yêu cầu xác thực. |
| Đích | Chọn chữ → S09; luyện → S12; quiz → S14 khi đã đăng nhập. |

<a id="screen-s08"></a>

### S08 — Tra cứu

| Nội dung | Composition |
|---|---|
| Container | DictionarySearchPage |
| Quyền/loại | Page / G, L, T |
| Component | [DictionaryBrowser](#component-dictionarybrowser), [FilterBar](#component-filterbar) |
| FR | FR-202 |
| Thao tác v1.3 | Ô tìm kiếm, kết quả phân loại chữ/từ; dữ liệu tiến độ chỉ hiển thị cho Learner/Teacher. |
| Guard/state v1.3 | Không kết quả, lỗi tải, truy vấn rỗng; quyền Guest xem chi tiết từ chưa chốt nên không tự cấp quyền. |
| Đích | Kanji → S09; từ → S10 khi đủ quyền; Guest mở từ cần S02 theo quyết định tạm ở mục 10. |

<a id="screen-s09"></a>

### S09 — Chi tiết Kana / Kanji

| Nội dung | Composition |
|---|---|
| Container | CharacterDetailPage |
| Quyền/loại | Page / G, L, T |
| Component | [DictionaryDetail](#component-dictionarydetail), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer) |
| FR | FR-201, FR-203, FR-209 |
| Thao tác v1.3 | Nghe, xem thứ tự nét, luyện viết; Learner thấy mức thuộc và báo lỗi; mẹo nhớ kanji là Could. |
| Guard/state v1.3 | Không tìm thấy; Guest chỉ xem/thử viết, không có tiến độ; không biến xem hoạt ảnh thành lượt đạt. |
| Đích | S12; từ liên quan → S10 theo quyền; báo lỗi → S57 rồi quay lại S09. |

<a id="screen-s10"></a>

### S10 — Chi tiết từ vựng

| Nội dung | Composition |
|---|---|
| Container | WordDetailPage |
| Quyền/loại | Page / L, T |
| Component | [DictionaryDetail](#component-dictionarydetail), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer) |
| FR | FR-204 |
| Thao tác v1.3 | Nghe từ, mở chữ liên quan, luyện viết cả từ (Should), quiz từ, báo lỗi. |
| Guard/state v1.3 | Từ không tồn tại; chỉ Learner/Teacher theo phạm vi đã rõ; cách tính chữ bên trong lượt viết từ còn mở. |
| Đích | S09, S12 ở ngữ cảnh từ, S14, S57. |

<a id="screen-s11"></a>

### S11 — Chặng học theo chủ đề

| Nội dung | Composition |
|---|---|
| Container | TopicLearningPage |
| Quyền/loại | Page / L, T |
| Component | [DictionaryBrowser](#component-dictionarybrowser), [ProgressIndicator](#component-progressindicator) |
| FR | FR-205, FR-404 |
| Thao tác v1.3 | Chọn cấp/chủ đề, xem gợi ý thứ tự; truy cập chủ đề sau dù chưa xong chủ đề trước. |
| Guard/state v1.3 | Không có chủ đề/nội dung; không có biểu tượng khóa học do chưa hoàn tất chủ đề trước. |
| Đích | Chữ → S09; từ → S10; ôn → S13; quiz → S14. |

<a id="screen-s12"></a>

### S12 — Luyện viết

| Nội dung | Composition |
|---|---|
| Container | WritingPage |
| Quyền/loại | Page / G, L, T |
| Component | [WritingWorkspace](#component-writingworkspace), [LearningResultPanel](#component-learningresultpanel), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer) |
| FR | FR-301, FR-302, FR-303, FR-304, FR-305, FR-306, FR-307 |
| Thao tác v1.3 | Tô/Nhớ viết Must; Thử thách/viết từ Should; Nghe rồi viết Could; chấm từng nét, đếm lỗi, gợi ý sau 3 sai cùng nét; kết quả hiện trong cùng màn. |
| Guard/state v1.3 | Guest chỉ thử và không lưu/XP; Tô không tăng mức; viết đạt đủ nét, ≤2 nét sai, không gợi ý, đúng giờ nếu Thử thách; kết quả lặp không ghi trùng. |
| Đích | Mục tiếp theo giữ S12; quay ngữ cảnh S09/S10/S13/S32; xem tiến độ → S24. |

<a id="screen-s13"></a>

### S13 — Ôn tập hôm nay

| Nội dung | Composition |
|---|---|
| Container | ReviewPage |
| Quyền/loại | Page / L, T |
| Component | [ReviewQueue](#component-reviewqueue), [FilterBar](#component-filterbar) |
| FR | FR-403, FR-404 |
| Thao tác v1.3 | Lọc loại, mở phương thức ôn hợp lệ; không cung cấp viết ngữ pháp; từ ôn quiz hoặc viết từ nếu có Should. |
| Guard/state v1.3 | Hàng rỗng; ngữ pháp HIDDEN/ARCHIVED không có bản thay thế ra khỏi hàng, giữ tiến độ; đạt sớm không đổi hạn. |
| Đích | Kana/kanji → S12 hoặc S14; từ → S14/S12; ngữ pháp → S18; xong → S06/S24. |

<a id="screen-s14"></a>

### S14 — Thiết lập Quiz

| Nội dung | Composition |
|---|---|
| Container | QuizSetupPage |
| Quyền/loại | Page / L, T |
| Component | [QuizWorkspace](#component-quizworkspace), [ChoiceGroup](#component-choicegroup) |
| FR | FR-401, FR-402, FR-405 |
| Thao tác v1.3 | Chọn nhóm/kiểu/số câu; ưu tiên mục đến hạn, mức thấp, mới; cách đọc hỏi theo từ có kanji. |
| Guard/state v1.3 | Thiếu dữ liệu/phương án đúng quy tắc: báo chưa thể tạo, không bịa đáp án; không tự chọn chính sách giảm số câu chưa chốt. |
| Đích | Bắt đầu hợp lệ → S15; quay → S07/S10/S11/S13. |

<a id="screen-s15"></a>

### S15 — Phiên Quiz

| Nội dung | Composition |
|---|---|
| Container | QuizSessionPage |
| Quyền/loại | Page / L, T |
| Component | [QuizWorkspace](#component-quizworkspace), [AudioPlayer](#component-audioplayer), [ProgressIndicator](#component-progressindicator) |
| FR | FR-401, FR-402, FR-405 |
| Thao tác v1.3 | Chọn đáp án, phản hồi, tiếp tục; đáp án nhiễu không là một nghĩa/cách đọc hợp lệ khác; ghi đúng mục được hỏi. |
| Guard/state v1.3 | Audio lỗi cho thử lại; câu cách đọc chỉ cập nhật từ, không kanji; lưu kết quả lặp không cộng XP hai lần. |
| Đích | Hoàn tất → S16; báo lỗi chỉ khi nội dung có định danh loại được BR-21 hỗ trợ. |

<a id="screen-s16"></a>

### S16 — Kết quả Quiz

| Nội dung | Composition |
|---|---|
| Container | QuizResultPage |
| Quyền/loại | Page / L, T |
| Component | [QuizWorkspace](#component-quizworkspace), [LearningResultPanel](#component-learningresultpanel) |
| FR | FR-401, FR-402, FR-405 |
| Thao tác v1.3 | Xem đúng/sai, lý do không tăng mức hoặc không còn XP khi đạt giới hạn; ôn tiếp. |
| Guard/state v1.3 | Đạt trước hạn giữ mức/hạn; mục mức 0 trả lời sai vẫn mức 0; mục đã học sai về 1. |
| Đích | S13, S14, S24 hoặc ngữ cảnh vào. |

<a id="screen-s17"></a>

### S17 — Thư viện ngữ pháp

| Nội dung | Composition |
|---|---|
| Container | GrammarLibraryPage |
| Quyền/loại | Page / L, T |
| Component | [GrammarWorkspace](#component-grammarworkspace), [FilterBar](#component-filterbar) |
| FR | FR-503 |
| Thao tác v1.3 | Chọn điểm để học/ôn; không hiển thị phiên bản bị gỡ không có thay thế. |
| Guard/state v1.3 | Danh sách rỗng hoặc điểm vừa bị gỡ: cập nhật danh sách, giữ mức thuộc của mã điểm. |
| Đích | Mở điểm → S18; ôn hỗn hợp → S13. |

<a id="screen-s18"></a>

### S18 — Học và ôn ngữ pháp

| Nội dung | Composition |
|---|---|
| Container | GrammarLearningPage |
| Quyền/loại | Page / L, T |
| Component | [GrammarWorkspace](#component-grammarworkspace), [JapaneseText](#component-japanesetext), [LearningResultPanel](#component-learningresultpanel) |
| FR | FR-503 |
| Thao tác v1.3 | Học hoặc ôn với bài tập riêng phiên bản; đúng mọi bài trong một lượt học/ôn mới đạt; không dùng ngân hàng câu hỏi đề thi. |
| Guard/state v1.3 | Sai một bài: lượt không đạt; mức gắn mã điểm qua phiên bản; HIDDEN chưa có bản mới không cho bắt đầu học/ôn mới. |
| Đích | Về S17/S13 hoặc bài giao S32; báo lỗi → S57. |

<a id="screen-s19"></a>

### S19 — Kho đề JLPT

| Nội dung | Composition |
|---|---|
| Container | ExamCatalogPage |
| Quyền/loại | Page / L, T |
| Component | [ExamBrowser](#component-exambrowser), [FilterBar](#component-filterbar) |
| FR | FR-607, FR-608 |
| Thao tác v1.3 | Chọn đề PUBLISHED; không liệt kê đề lớp sinh riêng vào kho. |
| Guard/state v1.3 | Kho chung chỉ đề PUBLISHED; HIDDEN/ARCHIVED không mở mới từ kho. Đề bị gỡ trong bài giao OPEN có ngoại lệ riêng tại S32/S21, không tự hiện lại trong kho. |
| Đích | Chọn đề → S20; lịch sử → S23. |

<a id="screen-s20"></a>

### S20 — Thông tin đề thi

| Nội dung | Composition |
|---|---|
| Container | ExamDetailPage |
| Quyền/loại | Page / L, T |
| Component | [ExamBrowser](#component-exambrowser), [ChoiceGroup](#component-choicegroup), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-607, FR-608 |
| Thao tác v1.3 | Chọn Luyện/Thi thử; bắt đầu, tiếp tục hoặc bỏ lượt bằng S61; mỗi đề tối đa một IN_PROGRESS ở mỗi chế độ. |
| Guard/state v1.3 | Một IN_PROGRESS/đề/chế độ; HIDDEN/ARCHIVED chặn mở mới trong kho, cho lượt cũ nộp; ngoại lệ đề bị gỡ trong bài giao OPEN đúng học viên cho mở lượt mới Thi thử qua S32. |
| Đích | Bắt đầu/tiếp tục → S21; bỏ → S61 rồi S20; lịch sử → S23. |

<a id="screen-s21"></a>

### S21 — Làm đề JLPT

| Nội dung | Composition |
|---|---|
| Container | ExamSessionPage |
| Quyền/loại | Page / L, T |
| Component | [ExamSession](#component-examsession), [ExamTimer](#component-examtimer), [AudioPlayer](#component-audioplayer), [JapaneseText](#component-japanesetext), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-607, FR-608 |
| Thao tác v1.3 | Luyện không giờ, giải thích sau câu; Thi thử 3 phần lần lượt, lưu đáp án ngay, đồng hồ theo thời gian hệ thống, nộp phần/tự nộp; bỏ lượt qua S61. |
| Guard/state v1.3 | Thi thử không lộ đáp án sớm, không quay phần đã nộp, giờ chạy ngoài trang. Đề bị gỡ: lượt cũ nộp được; học viên bài giao OPEN được bắt đầu mới trong context bài giao. Lượt làm/nộp sau CLOSED không tính cho bài giao. |
| Đích | Nộp cả đề → S22; bỏ → S20 hoặc S32 theo ngữ cảnh; mở lại giữ lượt tại S21. |

<a id="screen-s22"></a>

### S22 — Điểm và đáp án

| Nội dung | Composition |
|---|---|
| Container | ExamResultPage |
| Quyền/loại | Page / L, T |
| Component | [ExamResult](#component-examresult), [JapaneseText](#component-japanesetext) |
| FR | FR-608 |
| Thao tác v1.3 | Thi thử báo đỗ khi đủ tổng và điểm sàn; rút gọn ghi dự kiến; luôn ghi điểm luyện tập; Luyện không có kết luận đỗ/trượt. |
| Guard/state v1.3 | N5 tổng ≥80/N4 ≥90, hai phần đầu ≥38, nghe ≥19; không tạo kết quả cho ABANDONED; không xem lượt của người khác. |
| Đích | S23, S20; từ bài giao quay S32. |

<a id="screen-s23"></a>

### S23 — Lịch sử làm đề

| Nội dung | Composition |
|---|---|
| Container | ExamHistoryPage |
| Quyền/loại | Page / L, T |
| Component | [ExamBrowser](#component-exambrowser), [DataTable](#component-datatable) |
| FR | FR-608, FR-609 |
| Thao tác v1.3 | Chọn lượt đã nộp xem kết quả; lượt đang làm có CTA tiếp tục; lượt bỏ hiển thị không có điểm. |
| Guard/state v1.3 | Chưa có lượt; không tính lượt bỏ là điểm 0; cách gộp điểm cao nhất giữa chế độ còn mở. |
| Đích | SUBMITTED → S22; IN_PROGRESS → S21; đề → S20. |

<a id="screen-s24"></a>

### S24 — Tiến độ học tập

| Nội dung | Composition |
|---|---|
| Container | LearningProgressPage |
| Quyền/loại | Page / L, T |
| Component | [ProgressDashboard](#component-progressdashboard), [ProgressIndicator](#component-progressindicator) |
| FR | FR-404, FR-801, FR-802, FR-803, FR-804, FR-805 |
| Thao tác v1.3 | Chọn cấp, xem bảng/kho mục; chọn 7/30/90 ngày nếu có thống kê; xem huy hiệu đã nhận. |
| Guard/state v1.3 | % cấp/chủ đề chỉ kanji+từ, làm tròn xuống; bảng kana chỉ mục kana; thuộc≥4. Huy hiệu hoàn thành chủ đề/cấp không xét ngữ pháp và không thu hồi khi mức tụt. |
| Đích | S11, S13, S06. |

<a id="screen-s25"></a>

### S25 — Hồ sơ và cài đặt

| Nội dung | Composition |
|---|---|
| Container | SettingsPage |
| Quyền/loại | Page / L, T, CM, A |
| Component | [LearningSettingsForm](#component-learningsettingsform), [AccountForm](#component-accountform), [ActionConfirmation](#component-actionconfirmation), [MediaUploadField](#component-mediauploadfield) |
| FR | FR-104, FR-106, FR-107, FR-108, FR-109 |
| Thao tác v1.3 | Đổi mật khẩu; Learner/Teacher sửa tên/ảnh/cấp/mục tiêu/tùy chọn học; xuất JSON Could; yêu cầu xóa Should qua S61; Đăng xuất kết thúc phiên. |
| Guard/state v1.3 | CM/Admin không có tab học và JSON học; Teacher còn lớp ACTIVE bị chặn xóa; Admin cuối không xóa; chế độ force-password chặn mọi điều hướng nghiệp vụ trước khi đổi. |
| Đích | Xóa → S61; đăng xuất → S01/S02; bắt buộc đổi mật khẩu lần đầu xong → dashboard đúng role. |

<a id="screen-s26"></a>

### S26 — Thông báo

| Nội dung | Composition |
|---|---|
| Container | NotificationsPage |
| Quyền/loại | Page / L, T, CM, A |
| Component | [NotificationCenter](#component-notificationcenter) |
| FR | FR-809 |
| Thao tác v1.3 | Mở thông báo, đánh dấu đã đọc; đối tượng đích phải kiểm quyền lại. |
| Guard/state v1.3 | Không truy cập lại lớp đã bị xóa; đối tượng mất quyền/không còn khả dụng giữ thông báo nhưng chặn đích; không xem thông báo người khác. |
| Đích | Bài mới/hạn → S32; đơn → S29; nội dung → S42/S44; đề lớp bị gỡ → S67; bị xóa lớp → S30 với thông báo mất quyền. |

<a id="screen-s27"></a>

### S27 — Bảng giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherDirectoryPage |
| Quyền/loại | Page / G, L, T |
| Component | [TeacherDirectory](#component-teacherdirectory), [FilterBar](#component-filterbar) |
| FR | FR-703 |
| Thao tác v1.3 | Tìm/lọc và mở hồ sơ; không có thanh toán hoặc chat nội bộ. |
| Guard/state v1.3 | Không có kết quả; SUSPENDED bị ẩn. |
| Đích | Chọn giáo viên → S28. |

<a id="screen-s28"></a>

### S28 — Hồ sơ giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherProfilePage |
| Quyền/loại | Page / G, L, T |
| Component | [TeacherDirectory](#component-teacherdirectory) |
| FR | FR-703 |
| Thao tác v1.3 | Mở kênh liên hệ do giáo viên khai; quay danh sách. |
| Guard/state v1.3 | Hồ sơ bị tạm ngưng/không khả dụng: không hiển thị dữ liệu đã ẩn; không tự lộ email/số điện thoại riêng. |
| Đích | S27; kênh ngoài ứng dụng theo thông tin công khai. |

<a id="screen-s29"></a>

### S29 — Đăng ký giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherApplicationPage |
| Quyền/loại | Page / L |
| Component | [TeacherApplication](#component-teacherapplication), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-701 |
| Thao tác v1.3 | Nhập kinh nghiệm/chứng chỉ/chuyên môn/khu vực/liên hệ; nộp, xem kết quả, rút PENDING qua S61; REJECTED được nộp lại. |
| Guard/state v1.3 | Chỉ Learner ACTIVE nộp; PENDING/APPROVED/SUSPENDED không có nút nộp mới; sau WITHDRAWN cần chốt; thông tin công khai được lựa chọn, không tự bổ sung màn sửa Teacher chưa chốt. |
| Đích | Nộp/rút giữ S29; khi có Teacher hoạt động mở S33. |

<a id="screen-s30"></a>

### S30 — Lớp đang tham gia

| Nội dung | Composition |
|---|---|
| Container | JoinedClassesPage |
| Quyền/loại | Page / L, T |
| Component | [ClassWorkspace](#component-classworkspace), [JoinClassDialog](#component-joinclassdialog) |
| FR | FR-705, FR-708 |
| Thao tác v1.3 | Nhập mã qua S59, mở lớp; Teacher dùng quyền Learner cũng thấy lớp người khác mình đã tham gia. |
| Guard/state v1.3 | Không có lớp; lớp đã rời/bị xóa không còn hiện; lớp ARCHIVED vẫn cho xem kết quả cũ trong phạm vi còn là thành viên. |
| Đích | S59, S31. |

<a id="screen-s31"></a>

### S31 — Lớp học của học viên

| Nội dung | Composition |
|---|---|
| Container | LearnerClassPage |
| Quyền/loại | Page / L, T |
| Component | [ClassWorkspace](#component-classworkspace), [AssignmentWorkspace](#component-assignmentworkspace), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-705, FR-708 |
| Thao tác v1.3 | Mở bài, xem kết quả cũ; rời lớp qua S61. |
| Guard/state v1.3 | ARCHIVED chỉ xem dữ liệu cũ và không tham gia mới; bị xóa/rời chặn vào bằng URL, không chỉ ẩn khỏi danh sách. |
| Đích | Bài → S32; rời → S61 rồi S30. |

<a id="screen-s32"></a>

### S32 — Chi tiết bài giao

| Nội dung | Composition |
|---|---|
| Container | LearnerAssignmentPage |
| Quyền/loại | Page / L, T |
| Component | [AssignmentWorkspace](#component-assignmentworkspace), [ProgressIndicator](#component-progressindicator) |
| FR | FR-708 |
| Thao tác v1.3 | Bắt đầu/tiếp tục theo loại; đề chỉ Thi thử; bộ chữ/ngữ pháp tự nộp khi đủ tiêu chí; không có nút nộp tay để vượt điều kiện. |
| Guard/state v1.3 | OPEN quá hạn nhận Trễ; CLOSED chưa nộp→MISSED, lượt làm/nộp sau đóng không tính. Đề bị gỡ trong bài OPEN vẫn bắt đầu/nộp mới được. Bỏ điểm ngữ pháp đang bị gỡ khỏi tiêu chí; bộ hết mục hoặc khôi phục sau khi đạt cần OI-08/09. |
| Đích | Đề → S21; chữ → S12; ngữ pháp → S18; xem điểm đề → S22; quay S31. |

<a id="screen-s33"></a>

### S33 — Bảng điều khiển giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherDashboardPage |
| Quyền/loại | Page / T |
| Component | [DashboardPanel](#component-dashboardpanel) |
| FR | FR-806 |
| Thao tác v1.3 | Mở lớp và bảng theo dõi; chuyển không gian học sang S06. |
| Guard/state v1.3 | Dashboard Teacher Should; chức năng lớp Must vẫn truy cập qua menu S65 nếu chưa làm dashboard; SUSPENDED không vào giảng dạy nhưng giữ quyền Learner hợp lệ. |
| Đích | S65, S66, S67, S35; chuyển học → S06. |

<a id="screen-s34"></a>

### S34 — Tạo bài giao

| Nội dung | Composition |
|---|---|
| Container | CreateAssignmentPage |
| Quyền/loại | Page / T |
| Component | [AssignmentWorkspace](#component-assignmentworkspace), [GeneratedExamConfig](#component-generatedexamconfig), [FormField](#component-formfield) |
| FR | FR-706, FR-707 |
| Thao tác v1.3 | Chọn lớp sở hữu ACTIVE, nội dung, hạn tương lai; sinh đề chỉ câu/nhóm cùng cấp nằm trong ít nhất một đề PUBLISHED và không có cờ bị gỡ, nguyên nhóm. Báo thiếu không tạo. |
| Guard/state v1.3 | Không giao lớp ARCHIVED; sinh đề chỉ câu/nhóm trong đề PUBLISHED cùng cấp, nguyên nhóm; không đủ thì không tạo; email lỗi không hủy bài. |
| Đích | Tạo xong → S67; hủy → S66. |

<a id="screen-s35"></a>

### S35 — Bảng điểm lớp

| Nội dung | Composition |
|---|---|
| Container | GradebookPage |
| Quyền/loại | Page / T |
| Component | [Gradebook](#component-gradebook), [DataTable](#component-datatable), [DrawerPanel](#component-drawerpanel) |
| FR | FR-709 |
| Thao tác v1.3 | Lọc lớp/bài, mở chi tiết, nhập nhận xét, xuất CSV; chỉ dữ liệu lớp sở hữu. |
| Guard/state v1.3 | Đã rời lớp vẫn giữ kết quả với nhãn; không sửa điểm tự động; không truy cập lớp khác; không thêm dữ liệu riêng tư ngoài BR-33. |
| Đích | S66, S67; chi tiết học viên là drawer trong S35. |

<a id="screen-s36"></a>

### S36 — Bảng điều khiển nội dung

| Nội dung | Composition |
|---|---|
| Container | ContentDashboardPage |
| Quyền/loại | Page / CM |
| Component | [DashboardPanel](#component-dashboardpanel) |
| FR | FR-807 |
| Thao tác v1.3 | Mở nhóm công việc; không cấp quyền Admin từ dashboard. |
| Guard/state v1.3 | Should; các danh sách/biên tập Must vẫn vào được qua menu khi chưa có dashboard; Admin mới xử lý lỗi đề/ngữ pháp. |
| Đích | S37, S39, S40, S42, S44, S46. |

<a id="screen-s37"></a>

### S37 — Dữ liệu từ điển

| Nội dung | Composition |
|---|---|
| Container | DictionaryManagementPage |
| Quyền/loại | Page / CM |
| Component | [DictionaryBrowser](#component-dictionarybrowser), [DictionaryEditor](#component-dictionaryeditor), [ImportDataDialog](#component-importdatadialog), [FilterBar](#component-filterbar) |
| FR | FR-206, FR-207, FR-209 |
| Thao tác v1.3 | Tìm mục, sửa, xác nhận nghĩa và mở nhập file; mẹo nhớ Could. |
| Guard/state v1.3 | Sửa hiệu lực ngay và có lịch sử; không chờ Admin duyệt; nhập lại không ghi đè trường bảo vệ. |
| Đích | Biên tập → S38; nhập → S62; chủ đề → S39. |

<a id="screen-s38"></a>

### S38 — Biên tập mục từ

| Nội dung | Composition |
|---|---|
| Container | DictionaryEditorPage |
| Quyền/loại | Page / CM |
| Component | [DictionaryEditor](#component-dictionaryeditor), [JapaneseText](#component-japanesetext) |
| FR | FR-207, FR-209 |
| Thao tác v1.3 | Lưu sửa, xác nhận nghĩa chưa kiểm, xem ai/lúc/trước/sau; mẹo nhớ Could. |
| Guard/state v1.3 | Mỗi mục đúng một cấp/chủ đề; chưa xác nhận nghĩa AI giữ nhãn; thay đổi có hiệu lực ngay, không xóa tiến độ. |
| Đích | Lưu/quay → S37; khi đến từ báo lỗi có thể quay S46. |

<a id="screen-s39"></a>

### S39 — Quản lý chủ đề

| Nội dung | Composition |
|---|---|
| Container | TopicManagementPage |
| Quyền/loại | Page / CM |
| Component | [DictionaryEditor](#component-dictionaryeditor), [DataTable](#component-datatable), [DrawerPanel](#component-drawerpanel) |
| FR | FR-210 |
| Thao tác v1.3 | Tạo/sửa chủ đề, sắp thứ tự, gán nội dung; form tại chỗ hoặc drawer, không cần mã trang mới. |
| Guard/state v1.3 | Không gán sai cấp hoặc tạo mục nhiều chủ đề; không bổ sung chức năng xóa chủ đề chưa có nguồn. |
| Đích | S37/S38; cập nhật lộ trình tại S11. |

<a id="screen-s40"></a>

### S40 — Ngân hàng câu hỏi

| Nội dung | Composition |
|---|---|
| Container | QuestionBankPage |
| Quyền/loại | Page / CM |
| Component | [ContentLibrary](#component-contentlibrary), [FilterBar](#component-filterbar) |
| FR | FR-601, FR-602, FR-605 |
| Thao tác v1.3 | Tạo câu/nhóm, mở xem/sửa bản chưa khóa; nhân bản đối tượng đã khóa. |
| Guard/state v1.3 | Câu/nhóm trong PUBLISHED/HIDDEN/ARCHIVED khóa sửa; cờ bị gỡ do Admin đặt/bỏ, CM không có quyền này; không lấy câu/nhóm bị gỡ vào đề mới/nhân bản/tự sinh. |
| Đích | S41; ghép vào đề → S43. |

<a id="screen-s41"></a>

### S41 — Biên tập câu / nhóm

| Nội dung | Composition |
|---|---|
| Container | QuestionEditorPage |
| Quyền/loại | Page / CM |
| Component | [QuestionEditor](#component-questioneditor), [MediaUploadField](#component-mediauploadfield), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer) |
| FR | FR-601, FR-602, FR-605 |
| Thao tác v1.3 | Chọn một đáp án 4 lựa chọn hoặc sắp xếp vị trí ★; nghe bắt buộc audio ở câu/nhóm; lưu hoặc nhân bản. |
| Guard/state v1.3 | Nguồn rõ, audio MP3≤5 MB; bản khóa chỉ đọc/nhân bản đúng luật; cờ bị gỡ chỉ Admin ở S50, không là HIDDEN của câu. Bài tập ngữ pháp được soạn tại S45, tách ngân hàng này. |
| Đích | Lưu → S40 hoặc quay S43 nếu chọn trong ngữ cảnh đề. |

<a id="screen-s42"></a>

### S42 — Quản lý đề thi

| Nội dung | Composition |
|---|---|
| Container | ExamManagementPage |
| Quyền/loại | Page / CM |
| Component | [ContentLibrary](#component-contentlibrary), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-603, FR-604, FR-605, FR-606 |
| Thao tác v1.3 | Tạo, mở, nhân bản, đăng ngay đủ điều kiện, lưu trữ PUBLISHED; thêm Xóa bản nháp DRAFT qua S61. Không Gửi duyệt hoặc xóa nội dung đã đăng. |
| Guard/state v1.3 | CM không có Gỡ/Khôi phục HIDDEN; ARCHIVED không tự đăng lại trái vòng đời; đề sinh lớp không vào danh sách này. |
| Đích | S43; nội dung bị gỡ dẫn tới nhân bản mới, không tự khôi phục. |

<a id="screen-s43"></a>

### S43 — Biên tập đề thi

| Nội dung | Composition |
|---|---|
| Container | ExamEditorPage |
| Quyền/loại | Page / CM |
| Component | [ExamEditor](#component-exameditor), [QuestionEditor](#component-questioneditor), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-603, FR-604, FR-605, FR-606 |
| Thao tác v1.3 | Lưu DRAFT, chọn nguyên nhóm cùng cấp không bị gỡ; đăng ngay đủ điều kiện; nhân bản để sửa; xóa DRAFT qua S61 rồi S42. |
| Guard/state v1.3 | Ba phần, thời gian>0, rút gọn≥5 câu/phần; không câu/nhóm bị gỡ; đầy đủ cần Phụ lục A chốt. PUBLISHED/HIDDEN/ARCHIVED chỉ đọc, không xóa như nháp; bản sao không chứa đối tượng bị gỡ. |
| Đích | Đăng/lưu → S42; mở câu → S41; lưu trữ → S61. |

<a id="screen-s44"></a>

### S44 — Quản lý ngữ pháp

| Nội dung | Composition |
|---|---|
| Container | GrammarManagementPage |
| Quyền/loại | Page / CM |
| Component | [ContentLibrary](#component-contentlibrary), [GrammarEditor](#component-grammareditor), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-501, FR-502, FR-505, FR-604, FR-606 |
| Thao tác v1.3 | Tạo điểm, tạo bản mới, xem bản cũ, lưu trữ PUBLISHED hoặc xóa DRAFT qua S61; một DRAFT/điểm. |
| Guard/state v1.3 | Khóa PUBLISHED/HIDDEN/ARCHIVED; đăng bản mới thay PUBLISHED hoặc HIDDEN cũ thành ARCHIVED, giữ mức theo mã điểm; CM không gỡ/khôi phục. |
| Đích | S45; lưu trữ → S61 rồi S44. |

<a id="screen-s45"></a>

### S45 — Biên tập phiên bản ngữ pháp

| Nội dung | Composition |
|---|---|
| Container | GrammarVersionEditorPage |
| Quyền/loại | Page / CM |
| Component | [GrammarEditor](#component-grammareditor), [JapaneseText](#component-japanesetext) |
| FR | FR-501, FR-502, FR-505, FR-604 |
| Thao tác v1.3 | Soạn hai dạng bài riêng phiên bản, không chọn câu từ ngân hàng đề; lưu nháp, đăng ngay, xem lịch sử, xóa DRAFT qua S61. |
| Guard/state v1.3 | Đăng cần≥1 ví dụ furigana/≥2 bài/nguồn; điểm có cấp/số thứ tự. Khóa PUBLISHED/HIDDEN/ARCHIVED; bản mới thay cả bản HIDDEN cũ, không reset mức. Xóa chỉ DRAFT. |
| Đích | Lưu/đăng → S44. |

<a id="screen-s46"></a>

### S46 — Báo lỗi và góp ý

| Nội dung | Composition |
|---|---|
| Container | ReportsPage |
| Quyền/loại | Page / CM, A |
| Component | [ReportInbox](#component-reportinbox), [DrawerPanel](#component-drawerpanel), [FormField](#component-formfield) |
| FR | FR-112, FR-208 |
| Thao tác v1.3 | CM chỉ lỗi kanji/từ+góp ý; Admin chỉ lỗi câu/đề/ngữ pháp; ghi chú bắt buộc, giải quyết hoặc bác bỏ. |
| Guard/state v1.3 | Mỗi người tối đa một OPEN/nội dung; báo lỗi không tự ẩn; chưa sửa/gỡ xong không tự RESOLVED; gửi thông báo kết quả. |
| Đích | Lỗi từ điển→S38; lỗi câu/nhóm/đề/ngữ pháp→S50 đúng loại và API gỡ của BF-04; xử lý→S46. |

<a id="screen-s47"></a>

### S47 — Tổng quan quản trị

| Nội dung | Composition |
|---|---|
| Container | AdminDashboardPage |
| Quyền/loại | Page / A |
| Component | [DashboardPanel](#component-dashboardpanel) |
| FR | FR-808 |
| Thao tác v1.3 | Mở các danh sách quản trị. |
| Guard/state v1.3 | Admin không mặc định được biên tập từ điển/đề như CM; số liệu ngày theo Việt Nam, định nghĩa active còn cần chốt. |
| Đích | S48, S49, S50, S46, S51. |

<a id="screen-s48"></a>

### S48 — Quản lý tài khoản

| Nội dung | Composition |
|---|---|
| Container | AccountManagementPage |
| Quyền/loại | Page / A |
| Component | [AccountAdmin](#component-accountadmin), [DataTable](#component-datatable), [DrawerPanel](#component-drawerpanel), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-110 |
| Thao tác v1.3 | Tạo nhân sự S63; vô hiệu hóa/kích hoạt/mở khóa qua S61; không có đổi Learner thành nhân sự. |
| Guard/state v1.3 | Không tự vô hiệu mình; bảo toàn Admin ACTIVE cuối; DELETED không kích hoạt lại; thao tác thành công ghi log. |
| Đích | S63, S61, S51. |

<a id="screen-s49"></a>

### S49 — Đơn và trạng thái giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherManagementPage |
| Quyền/loại | Page / A |
| Component | [TeacherAdmin](#component-teacheradmin), [DrawerPanel](#component-drawerpanel), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-702 |
| Thao tác v1.3 | Duyệt PENDING; từ chối/tạm ngưng có lý do; khôi phục SUSPENDED; thao tác xác nhận dùng S61. |
| Guard/state v1.3 | Duyệt cấp thêm Teacher, không bỏ Learner; SUSPENDED ẩn hồ sơ/lưu trữ lớp/đóng bài; khôi phục không tự mở lớp. |
| Đích | Chi tiết drawer ở S49; xác nhận → S61 rồi S49; log → S51. |

<a id="screen-s50"></a>

### S50 — Hàng chờ hậu kiểm

| Nội dung | Composition |
|---|---|
| Container | ModerationPage |
| Quyền/loại | Page / A |
| Component | [ModerationQueue](#component-moderationqueue), [DrawerPanel](#component-drawerpanel), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-610 |
| Thao tác v1.3 | AI ưu tiên rồi thời gian; đánh dấu đã kiểm, gỡ/khôi phục đề/ngữ pháp đúng vòng đời; đặt/bỏ cờ bị gỡ câu hoặc nhóm qua S61, xem đề liên quan và quyết định gỡ đề. |
| Guard/state v1.3 | Chỉ Admin; câu/nhóm không có vòng đời HIDDEN riêng. Gỡ câu không tự gỡ đề. Không khôi phục phiên bản ngữ pháp cũ đã có bản mới hơn. Đề bài giao OPEN vẫn bắt đầu/nộp được; điểm ngữ pháp bị gỡ bỏ khỏi tiêu chí bài và hàng ôn, giữ mức. |
| Đích | S61 rồi S50; từ báo lỗi quay S46. |

<a id="screen-s51"></a>

### S51 — Nhật ký quản trị

| Nội dung | Composition |
|---|---|
| Container | AuditLogPage |
| Quyền/loại | Page / A |
| Component | [AuditLog](#component-auditlog), [FilterBar](#component-filterbar), [DataTable](#component-datatable) |
| FR | FR-111 |
| Thao tác v1.3 | Lọc người/loại/thời gian, xem bản ghi. |
| Guard/state v1.3 | Giữ 180 ngày; không có nút sửa/xóa; hết thời gian giữ do hệ thống xử lý, không phải quyền Admin xóa tay. |
| Đích | Quay S47 hoặc màn quản trị nguồn. |

<a id="screen-s52"></a>

### S52 — Phát âm tiếng Nhật

| Nội dung | Composition |
|---|---|
| Container | PronunciationPage |
| Quyền/loại | Page / L, T |
| Component | [ResourceWorkspace](#component-resourceworkspace), [JapaneseText](#component-japanesetext), [AudioPlayer](#component-audioplayer), [ChoiceGroup](#component-choicegroup) |
| FR | FR-901, FR-902 |
| Thao tác v1.3 | Nghe ví dụ, chọn đáp án bài nghe; kết quả tại chỗ. |
| Guard/state v1.3 | Không có microphone/chấm phát âm; audio lỗi cho thử lại; chưa gán XP/tiến độ mới cho bài nghe khi nguồn chưa rõ. |
| Đích | Quay S06; chuyển ôn → S13. |

<a id="screen-s53"></a>

### S53 — Nguồn dữ liệu và giấy phép

| Nội dung | Composition |
|---|---|
| Container | CreditsPage |
| Quyền/loại | Page / G, L, T, CM, A |
| Component | [ResourceWorkspace](#component-resourceworkspace) |
| FR | FR-905 |
| Thao tác v1.3 | Đọc nguồn, giấy phép, liên kết tham khảo; bổ sung mã còn thiếu trong bộ metadata prototype. |
| Guard/state v1.3 | Must theo FR-905/NFR-09; đề xuất công khai để đáp ứng ghi nguồn, nhưng mức Guest còn cần xác nhận như OI-01. |
| Đích | Footer mọi màn → S53; quay màn trước. |

<a id="screen-s54"></a>

### S54 — Tài nguyên tham khảo

| Nội dung | Composition |
|---|---|
| Container | ResourcesPage |
| Quyền/loại | Page / L, T, CM |
| Component | [ResourceWorkspace](#component-resourceworkspace), [FilterBar](#component-filterbar) |
| FR | FR-903 |
| Thao tác v1.3 | CM tạo/sửa/gỡ, nhập nguồn; gỡ khi chủ sở hữu yêu cầu; chế độ Learner xem là đề xuất UI chưa có UC đọc riêng. |
| Guard/state v1.3 | Could; không tải video mạng xã hội; không có mục nguồn rỗng; quyền đọc Learner cần chốt nếu triển khai. |
| Đích | Menu tài nguyên → S54; liên kết tham khảo mở ngoài. |

<a id="screen-s55"></a>

### S55 — Trò chơi Kana

| Nội dung | Composition |
|---|---|
| Container | KanaGamePage |
| Quyền/loại | Page / L, T |
| Component | [ResourceWorkspace](#component-resourceworkspace), [JapaneseText](#component-japanesetext), [ChoiceGroup](#component-choicegroup) |
| FR | FR-904 |
| Thao tác v1.3 | Bắt đầu, chơi, xem kết quả trong màn; kết quả tính như quiz. |
| Guard/state v1.3 | Could; 4 phương án/đáp án theo BR-15 nếu dùng quiz; XP bị giới hạn, không thêm thưởng chưa có nguồn. |
| Đích | Quay S06/S07; xem tiến độ S24. |

<a id="screen-s56"></a>

### S56 — Đấu nhóm

| Nội dung | Composition |
|---|---|
| Container | TeamGamePage |
| Quyền/loại | Page / T |
| Component | [ResourceWorkspace](#component-resourceworkspace), [ChoiceGroup](#component-choicegroup), [ProgressIndicator](#component-progressindicator) |
| FR | FR-711 |
| Thao tác v1.3 | Chọn kana/kanji, 2–5 đội, bắt đầu, hiển thị kết quả phiên. |
| Guard/state v1.3 | Could; không lưu tên cá nhân; không tự gán XP/streak cá nhân; cơ chế điểm/điều khiển cần chốt. |
| Đích | Quay S33/S65. |

<a id="screen-s57"></a>

### S57 — Báo lỗi nội dung

| Nội dung | Composition |
|---|---|
| Container | ContentReportDialog |
| Quyền/loại | Modal / L, T |
| Component | [ReportDialog](#component-reportdialog), [DialogFrame](#component-dialogframe), [FormField](#component-formfield) |
| FR | FR-208 |
| Thao tác v1.3 | Nhập mô tả, gửi; kiểm giới hạn OPEN; hiển thị người tiếp nhận theo loại. |
| Guard/state v1.3 | Learner/Teacher; tối đa một OPEN/nội dung; không tự gỡ; khi thi vẫn không lộ đáp án để báo lỗi. |
| Đích | Gửi/hủy → màn nguồn S09/S10/S18/S21/S22 theo quyền xem. |

<a id="screen-s58"></a>

### S58 — Gửi góp ý

| Nội dung | Composition |
|---|---|
| Container | FeedbackDialog |
| Quyền/loại | Modal / L, T, CM, A |
| Component | [ReportDialog](#component-reportdialog), [DialogFrame](#component-dialogframe), [FormField](#component-formfield) |
| FR | FR-112 |
| Thao tác v1.3 | Nhập và gửi góp ý OPEN cho CM; hủy đóng modal. |
| Guard/state v1.3 | Could; người đã đăng nhập; lưu lỗi giữ nội dung nhập, không báo gửi thành công giả. |
| Đích | Đóng → màn mở, thường S25. |

<a id="screen-s59"></a>

### S59 — Tham gia lớp

| Nội dung | Composition |
|---|---|
| Container | JoinClassDialog |
| Quyền/loại | Dialog / L, T |
| Component | [JoinClassDialog](#component-joinclassdialog), [DialogFrame](#component-dialogframe), [FormField](#component-formfield) |
| FR | FR-705 |
| Thao tác v1.3 | Nhập mã 6 ký tự; xác thực lớp; thông báo Teacher thấy bài làm/streak/% thuộc; đồng ý tham gia. |
| Guard/state v1.3 | Lớp ACTIVE, <50 người, không bị chặn, không là chủ lớp; mã cũ/sai/đầy/bị xóa chưa bỏ chặn thì từ chối; chưa đồng ý không tạo thành viên. |
| Đích | Thành công → S31; hủy → S30. |

<a id="screen-s60"></a>

### S60 — Tạo / sửa lớp

| Nội dung | Composition |
|---|---|
| Container | ClassFormDialog |
| Quyền/loại | Modal / T |
| Component | [ClassFormDialog](#component-classformdialog), [DialogFrame](#component-dialogframe), [FormField](#component-formfield) |
| FR | FR-704 |
| Thao tác v1.3 | Nhập thông tin lớp; lưu; tạo mới sinh mã 6 ký tự; xem mã ở chi tiết lớp. |
| Guard/state v1.3 | Không sửa lớp người khác; Teacher tạm ngưng không dùng chức năng; không tự thêm trường bắt buộc nghiệp vụ chưa được đặc tả. |
| Đích | Tạo/sửa thành công → S66; hủy → S65/S66. |

<a id="screen-s61"></a>

### S61 — Xác nhận thao tác

| Nội dung | Composition |
|---|---|
| Container | ActionConfirmationDialog |
| Quyền/loại | Dialog / L, T, CM, A |
| Component | [ActionConfirmation](#component-actionconfirmation), [DialogFrame](#component-dialogframe) |
| FR | FR-108, FR-606, FR-607, FR-701, FR-702, FR-704, FR-705, FR-706, FR-501, FR-603, FR-610 |
| Thao tác v1.3 | Hành động/đối tượng/hậu quả rõ; lý do bắt buộc gỡ/từ chối/tạm ngưng. Thêm mode xóa đề/phiên bản DRAFT, đặt/bỏ cờ bị gỡ câu/nhóm và sửa hạn OPEN khi cần xác nhận; quyền và state kiểm lại, không mở lại CLOSED. |
| Guard/state v1.3 | Không dùng nút hủy chung để vượt cổng xóa; không có chuyển trạng thái ngoài vòng đời; không coi dialog là quyền Admin cho mọi actor. |
| Đích | Xác nhận → màn nguồn cập nhật; hủy → màn nguồn; mode PENDING_DELETION không hủy xóa thì kết thúc phiên. |

<a id="screen-s62"></a>

### S62 — Nhập dữ liệu và báo cáo

| Nội dung | Composition |
|---|---|
| Container | ImportDataDialog |
| Quyền/loại | Modal / CM |
| Component | [ImportDataDialog](#component-importdatadialog), [DialogFrame](#component-dialogframe), [DataTable](#component-datatable) |
| FR | FR-206 |
| Thao tác v1.3 | Chọn tệp, thực hiện nhập; hiển thị số thành công/cập nhật/bỏ qua và lý do; dòng sai không chặn dòng hợp lệ. |
| Guard/state v1.3 | Không ghi đè trường sửa tay/xác nhận; trùng danh sách chọn N5; không xóa tiến độ; lịch sử ghi cho thay đổi nhập. |
| Đích | Đóng → S37 làm mới; sửa mục → S38. |

<a id="screen-s63"></a>

### S63 — Tạo tài khoản nội bộ

| Nội dung | Composition |
|---|---|
| Container | CreateStaffAccountDialog |
| Quyền/loại | Modal / A |
| Component | [AccountForm](#component-accountform), [DialogFrame](#component-dialogframe) |
| FR | FR-110 |
| Thao tác v1.3 | Họ tên/email/thông tin mật khẩu theo thiết kế; chọn đúng hai role nhân sự; lưu và thông báo yêu cầu đổi lần đầu. |
| Guard/state v1.3 | Email duy nhất; không biến Learner hiện có thành nhân sự; mật khẩu hợp lệ; chưa có quy định gửi mật khẩu qua email nên không tự thêm. |
| Đích | Thành công/hủy → S48. |

<a id="screen-s64"></a>

### S64 — Quên mật khẩu

| Nội dung | Composition |
|---|---|
| Container | ForgotPasswordPage |
| Quyền/loại | Page / G |
| Component | [AccountForm](#component-accountform) |
| FR | FR-105 |
| Thao tác v1.3 | Nhập email, gửi yêu cầu; luôn phản hồi chung không tiết lộ tồn tại. |
| Guard/state v1.3 | Email không tồn tại vẫn cùng cách phản hồi; email lỗi không xác nhận đã đổi mật khẩu; không dựng bước xác minh email riêng lúc đăng ký. |
| Đích | Tiếp tục → S04; quay S02. |

<a id="screen-s65"></a>

### S65 — Lớp đang giảng dạy

| Nội dung | Composition |
|---|---|
| Container | TeachingClassesPage |
| Quyền/loại | Page / T |
| Component | [ClassWorkspace](#component-classworkspace), [ClassFormDialog](#component-classformdialog), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-704 |
| Thao tác v1.3 | Tạo lớp, mở lớp, khôi phục/lưu trữ theo quyền; truy cập trực tiếp qua menu dù dashboard S33 chưa triển khai. |
| Guard/state v1.3 | Teacher được khôi phục vẫn thấy lớp ARCHIVED; không tự mở lại; Teacher không sở hữu không thấy lớp. |
| Đích | Tạo → S60; chi tiết → S66; xác nhận → S61. |

<a id="screen-s66"></a>

### S66 — Quản lý lớp giảng dạy

| Nội dung | Composition |
|---|---|
| Container | TeacherClassPage |
| Quyền/loại | Page / T |
| Component | [ClassWorkspace](#component-classworkspace), [AssignmentWorkspace](#component-assignmentworkspace), [Gradebook](#component-gradebook), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-704, FR-705, FR-706, FR-709 |
| Thao tác v1.3 | Đổi mã, sửa/lưu trữ/khôi phục; xóa/bỏ chặn học viên; tạo bài; mở bảng điểm; hành động ảnh hưởng dùng S61. |
| Guard/state v1.3 | ARCHIVED không nhận bài/thành viên; lưu trữ tự đóng bài OPEN; bỏ chặn không tự thêm lại; kết quả cũ có nhãn rời lớp. |
| Đích | S60, S61, S34, S67, S35. |

<a id="screen-s67"></a>

### S67 — Chi tiết bài giao của giáo viên

| Nội dung | Composition |
|---|---|
| Container | TeacherAssignmentPage |
| Quyền/loại | Page / T |
| Component | [AssignmentWorkspace](#component-assignmentworkspace), [Gradebook](#component-gradebook), [ActionConfirmation](#component-actionconfirmation) |
| FR | FR-706, FR-709 |
| Thao tác v1.3 | Theo dõi, nhận xét/xuất CSV; sửa hạn khi OPEN bằng form tại chỗ, hạn mới tương lai; đóng qua S61; đề bị gỡ chỉ cảnh báo để Teacher quyết định đóng. |
| Guard/state v1.3 | Quá hạn không tự CLOSED; CLOSED không mở lại, muốn giao tiếp tạo bài mới. Lượt làm/nộp sau CLOSED không tính; đề bị gỡ bài OPEN vẫn mở/nộp mới; điểm ngữ pháp đang bị gỡ không tính tiêu chí. |
| Đích | S61, S35, S66. |

<a id="architecture"></a>

## 6. Kiến trúc, phụ thuộc và quyền sở hữu

| Tầng | Trách nhiệm |
|---|---|
| app/ | Router/providers/composition cấp app; SessionBoundary và chọn shell |
| shared/components/ui, forms, feedback | Primitive tổng quát, không biết role/nghiệp vụ cụ thể |
| shared/layouts/ | Khung nhận navigation/context từ chủ sở hữu, không tự cấp quyền |
| features/<feature>/pages/ | Container màn điều phối state, API và event |
| features/<feature>/components/ | Component nghiệp vụ như WritingWorkspace/ExamSession |
| features/<feature>/hooks, api, model | Logic React, transport, model theo nhu cầu; không tách nhiều lớp chỉ chuyển tiếp |
| features/<feature>/index.js hoặc .ts | Public API có chủ đích |
| styles/ | Token/global styles theo DESIGN.md khi triển khai sau |
| tests/ | Integration/E2E xuyên feature; unit/component colocate |

app → features/shared; features → shared; không shared → features/app hoặc features → app. Hạn chế feature → feature, đi qua public API khi cần; không deep import/circular dependency. Tên scope shared/ui trong catalog là viết ngắn cho shared/components/ui, không bắt tạo một cây thứ hai. Test/style/types riêng colocate. Không chốt framework/thư viện mới.

ContentLibrary là nhóm mẫu danh sách, các adapter câu/đề thuộc exams và ngữ pháp thuộc grammar; nếu tổ chức content-management thì chỉ điều phối qua public API, không dời toàn bộ nghiệp vụ vào một generic component. DashboardPanel, ResourceWorkspace, AssignmentWorkspace cũng là nhóm hợp đồng, có thể tách theo role/tác vụ để giữ SRP. Không ép enum mode thành component khổng lồ.

LearningResultPanel hiện mô tả thuộc review nhưng được writing/grammar sử dụng: dùng public API nếu review sở hữu hợp đồng kết quả; hoặc tách phần trình bày tổng quát sang shared/feedback khi không chứa luật nghiệp vụ. Việc tính mức/XP/hạn vẫn ở feature/hệ thống. Không tạo phụ thuộc vòng writing → review → writing.

Các sự kiện cần phối hợp feature như S32 mở S21/S12/S18 do page/router điều phối, giữ assignment context; không để child component import app/router. API endpoints phải thiết kế OpenAPI theo chuẩn nguồn trước code. Không secret trong frontend, không import code V1, build output hoặc dependencies nội bộ.

### 6.1. Chủ sở hữu theo D-10

BF-01:xác thực/quyền/thông báo/nhật ký và duyệt đơn; BF-02:chấm nét/Leitner/quiz/XP/streak; BF-03:dữ liệu từ điển/chủ đề/viết từ/báo lỗi; BF-04:ngữ pháp/đề/hậu kiểm/gỡ, bao gồm cờ câu/nhóm; BF-05:lớp/bài giao/tạm ngưng Teacher. Các feature frontend không được tự viết lại API chung hoặc thay quyền actor.

### 6.2. S61 không là nơi gom mọi nghiệp vụ

DialogFrame xử lý focus/khung, ActionConfirmation trình bày action/target/hậu quả/lý do. Handler ở feature chủ kiểm quyền và chuyển trạng thái. Payload công khai đề xuất gồm actionKind, targetRef, consequences, reasonRequirement, closePolicy; không dùng URL query làm quyền. Khi context đổi hoặc target không còn hợp lệ, đóng/hủy thao tác hoặc resync an toàn thay vì xác nhận đối tượng cũ.

<a id="validation"></a>

## 7. Nghiệm thu và điểm còn mở

### 7.1. Kiểm tra thư viện khi triển khai

- [ ] Màu, font, radius, spacing, motion lấy từ tokens mục 2; không copy CSS/component V1.
- [ ] Không giả số liệu loading/error thành0; disabled và busy có ngữ nghĩa; success sau xác nhận.
- [ ] Keyboard/focus/labels/dialog restore focus; pending-deletion không vượt cổng bằng Escape.
- [ ] Tại360 px đọc được CTA, lỗi, đáp án, đồng hồ và canvas; bảng không làm tràn toàn trang.
- [ ] Glyph Nhật/ruby, chuột/tay/bút, audio sẵn và reduced-motion đúng hợp đồng.
- [ ] Quyền theo bản ghi vẫn đúng qua URL trực tiếp, notification và CSV/JSON export.
- [ ] Retry/double click không nhân đôi lượt/nộp/XP/thành viên; mất mạng không hiện đã lưu giả.
- [ ] Tô/Guest/quiz cách đọc/đạt trước hạn/ngữ pháp đúng mọi bài giữ đúng phạm vi mức thuộc.
- [ ] Thi thử không đáp án sớm, không reset giờ/đổi phần ngoài luật; Luyện không đỗ/trượt.
- [ ] OPEN quá hạn ≠ CLOSED; Trễ là flag; đề bị gỡ không tự đóng bài giao.
- [ ] Đăng ngay/chưa hậu kiểm, không duyệt trước; nguồn AI ưu tiên; khóa nội dung/clone đúng vòng đời.
- [ ] Admin cuối, force-password, SUSPENDED, khôi phục Teacher/lớp và giữ kết quả tuân nguồn.
- [ ] Import giữ trường bảo vệ/tiến độ, báo lỗi dòng; upload kiểm nội dung/giới hạn đúng loại.
- [ ] Feature boundaries/public API không vòng lặp; shared không chứa quyền/nghiệp vụ feature.

Checklist là tiêu chí tương lai, chưa phải test sản phẩm đã chạy. Tác vụ này chỉ kiểm cấu trúc tài liệu, truy vết, liên kết và tính nguyên vẹn nguồn.

### 7.2. Điểm chưa chốt kế thừa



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



Quyền đọc S54, phiên sau đăng ký, tokens chưa có và các chi tiết API/router vẫn cần rà theo [ui_ux_readiness_review.md](ui_ux_readiness_review.md). Không tự đặt giá trị thiết kế ngoài DESIGN.md.

### 7.3. Cách dùng catalog

Chọn màn ở mục 5 → mở các hợp đồng component ở mục 4 → áp tokens mục 2 → kiểm guard/điều hướng theo source → triển khai phần Must trước theo từng FR. Khi nghiệp vụ thay đổi, cập nhật specification/flow có thẩm quyền trước, sau đó đồng bộ catalog; không tự nâng đề xuất UI thành yêu cầu đã duyệt.

<a id="sources"></a>

## 8. Hồ sơ nguồn và lịch sử

Nguồn nghiệp vụ: Đặc tả requirement - Ứng dụng học tiếng Nhật JLPT N5-N4 (SWP391-G6).md v1.3. Visual duy nhất: UI_UX/DESIGN.md; skill UI_UX/.agents/skills/design-md/SKILL.md dùng cách mô tả, không lấy thiết kế mẫu. SHA-256 requirement: 499c983523c4a918fac05517e996d3ca2e13f25e92a77fc39647ad4419e37cb2. SHA-256 DESIGN.md: 7d181a74241989be3948d760b154aca9d3e1e12bd3b74cd752a8f43af00f8eae.

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.1 | 09/12/2026 | Đồng bộ v1.3; 57 nhóm component,67 màn, cờ gỡ/xóa nháp/sửa hạn/ngữ pháp mới; không sinh implementation. |

