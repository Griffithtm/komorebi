# Đối chiếu 67 đơn vị UI

60 Page có component riêng; 7 dialog mở trong ngữ cảnh, không tạo route giả. RTL dựng từng Page độc lập và kiểm tra các cổng route; đây không phải nghiệm thu thị giác hay E2E trình duyệt. UI/mock đã triển khai; production integration chưa triển khai; người dùng chưa duyệt.

| ID | Nguồn | Vai trò nguồn | Route / ngữ cảnh | Source thật | Kiểm chứng |
|---|---|---|---|---|---|
| S01 | Chào mừng | G | / | src/features/account/pages/WelcomePage.jsx | RTL render / flow tests theo phạm vi |
| S02 | Đăng nhập | G | /login | src/features/account/pages/LoginPage.jsx | RTL render / flow tests theo phạm vi |
| S03 | Tạo tài khoản | G | /register | src/features/account/pages/RegisterPage.jsx | RTL render / flow tests theo phạm vi |
| S04 | Khôi phục mật khẩu | G | /reset-password | src/features/account/pages/ResetPasswordPage.jsx | RTL render / flow tests theo phạm vi |
| S05 | Thiết lập học tập | L, T | /onboarding | src/features/account/pages/OnboardingPage.jsx | RTL render / flow tests theo phạm vi |
| S06 | Hôm nay của bạn | L, T | /dashboard | src/features/dashboard/pages/LearnerDashboardPage.jsx | RTL render / flow tests theo phạm vi |
| S07 | Bảng chữ Kana | G, L, T | /kana | src/features/dictionary/pages/KanaPage.jsx | RTL render / flow tests theo phạm vi |
| S08 | Tra cứu | G, L, T | /dictionary | src/features/dictionary/pages/DictionarySearchPage.jsx | RTL render / flow tests theo phạm vi |
| S09 | Chi tiết Kana / Kanji | G, L, T | /characters/:id | src/features/dictionary/pages/CharacterDetailPage.jsx | RTL render / flow tests theo phạm vi |
| S10 | Chi tiết từ vựng | L, T | /words/:id | src/features/dictionary/pages/WordDetailPage.jsx | RTL render / flow tests theo phạm vi |
| S11 | Chặng học theo chủ đề | L, T | /topics | src/features/dictionary/pages/TopicLearningPage.jsx | RTL render / flow tests theo phạm vi |
| S12 | Luyện viết | G, L, T | /writing/:id | src/features/writing/pages/WritingPage.jsx | RTL render / flow tests theo phạm vi |
| S13 | Ôn tập hôm nay | L, T | /review | src/features/review/pages/ReviewPage.jsx | RTL render / flow tests theo phạm vi |
| S14 | Thiết lập Quiz | L, T | /quiz | src/features/review/pages/QuizSetupPage.jsx | RTL render / flow tests theo phạm vi |
| S15 | Phiên Quiz | L, T | /quiz/session | src/features/review/pages/QuizSessionPage.jsx | RTL render / flow tests theo phạm vi |
| S16 | Kết quả Quiz | L, T | /quiz/result | src/features/review/pages/QuizResultPage.jsx | RTL render / flow tests theo phạm vi |
| S17 | Thư viện ngữ pháp | L, T | /grammar | src/features/grammar/pages/GrammarLibraryPage.jsx | RTL render / flow tests theo phạm vi |
| S18 | Học và ôn ngữ pháp | L, T | /grammar/:id | src/features/grammar/pages/GrammarLearningPage.jsx | RTL render / flow tests theo phạm vi |
| S19 | Kho đề JLPT | L, T | /exams | src/features/exams/pages/ExamCatalogPage.jsx | RTL render / flow tests theo phạm vi |
| S20 | Thông tin đề thi | L, T | /exams/:id | src/features/exams/pages/ExamDetailPage.jsx | RTL render / flow tests theo phạm vi |
| S21 | Làm đề JLPT | L, T | /exam/session | src/features/exams/pages/ExamSessionPage.jsx | RTL render / flow tests theo phạm vi |
| S22 | Điểm và đáp án | L, T | /exam/result | src/features/exams/pages/ExamResultPage.jsx | RTL render / flow tests theo phạm vi |
| S23 | Lịch sử làm đề | L, T | /exam/history | src/features/exams/pages/ExamHistoryPage.jsx | RTL render / flow tests theo phạm vi |
| S24 | Tiến độ học tập | L, T | /progress | src/features/progress/pages/LearningProgressPage.jsx | RTL render / flow tests theo phạm vi |
| S25 | Hồ sơ và cài đặt | L, T, CM, A | /settings | src/features/account/pages/SettingsPage.jsx | RTL render / flow tests theo phạm vi |
| S26 | Thông báo | L, T, CM, A | /notifications | src/features/notifications/pages/NotificationsPage.jsx | RTL render / flow tests theo phạm vi |
| S27 | Bảng giáo viên | G, L, T | /teachers | src/features/teachers/pages/TeacherDirectoryPage.jsx | RTL render / flow tests theo phạm vi |
| S28 | Hồ sơ giáo viên | G, L, T | /teachers/:id | src/features/teachers/pages/TeacherProfilePage.jsx | RTL render / flow tests theo phạm vi |
| S29 | Đăng ký giáo viên | L | /teacher-application | src/features/teachers/pages/TeacherApplicationPage.jsx | RTL render / flow tests theo phạm vi |
| S30 | Lớp đang tham gia | L, T | /classes | src/features/classes/pages/JoinedClassesPage.jsx | RTL render / flow tests theo phạm vi |
| S31 | Lớp học của học viên | L, T | /classes/:id | src/features/classes/pages/LearnerClassPage.jsx | RTL render / flow tests theo phạm vi |
| S32 | Chi tiết bài giao | L, T | /assignments/:id | src/features/classes/pages/LearnerAssignmentPage.jsx | RTL render / flow tests theo phạm vi |
| S33 | Bảng điều khiển giáo viên | T | /teacher | src/features/dashboard/pages/TeacherDashboardPage.jsx | RTL render / flow tests theo phạm vi |
| S34 | Tạo bài giao | T | /teacher/assignments/new | src/features/classes/pages/CreateAssignmentPage.jsx | RTL render / flow tests theo phạm vi |
| S35 | Bảng điểm lớp | T | /teacher/gradebook | src/features/classes/pages/GradebookPage.jsx | RTL render / flow tests theo phạm vi |
| S36 | Bảng điều khiển nội dung | CM | /content | src/features/dashboard/pages/ContentDashboardPage.jsx | RTL render / flow tests theo phạm vi |
| S37 | Dữ liệu từ điển | CM | /content/dictionary | src/features/content-management/pages/DictionaryManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S38 | Biên tập mục từ | CM | /content/dictionary/:id | src/features/content-management/pages/DictionaryEditorPage.jsx | RTL render / flow tests theo phạm vi |
| S39 | Quản lý chủ đề | CM | /content/topics | src/features/content-management/pages/TopicManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S40 | Ngân hàng câu hỏi | CM | /content/questions | src/features/content-management/pages/QuestionBankPage.jsx | RTL render / flow tests theo phạm vi |
| S41 | Biên tập câu / nhóm | CM | /content/questions/:id | src/features/content-management/pages/QuestionEditorPage.jsx | RTL render / flow tests theo phạm vi |
| S42 | Quản lý đề thi | CM | /content/exams | src/features/content-management/pages/ExamManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S43 | Biên tập đề thi | CM | /content/exams/:id | src/features/content-management/pages/ExamEditorPage.jsx | RTL render / flow tests theo phạm vi |
| S44 | Quản lý ngữ pháp | CM | /content/grammar | src/features/content-management/pages/GrammarManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S45 | Biên tập phiên bản ngữ pháp | CM | /content/grammar/:id | src/features/content-management/pages/GrammarVersionEditorPage.jsx | RTL render / flow tests theo phạm vi |
| S46 | Báo lỗi và góp ý | CM, A | /reports | src/features/reports/pages/ReportsPage.jsx | RTL render / flow tests theo phạm vi |
| S47 | Tổng quan quản trị | A | /admin | src/features/dashboard/pages/AdminDashboardPage.jsx | RTL render / flow tests theo phạm vi |
| S48 | Quản lý tài khoản | A | /admin/accounts | src/features/administration/pages/AccountManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S49 | Đơn và trạng thái giáo viên | A | /admin/teachers | src/features/teachers/pages/TeacherManagementPage.jsx | RTL render / flow tests theo phạm vi |
| S50 | Hàng chờ hậu kiểm | A | /admin/moderation | src/features/moderation/pages/ModerationPage.jsx | RTL render / flow tests theo phạm vi |
| S51 | Nhật ký quản trị | A | /admin/audit | src/features/administration/pages/AuditLogPage.jsx | RTL render / flow tests theo phạm vi |
| S52 | Phát âm tiếng Nhật | L, T | /pronunciation | src/features/resources/pages/PronunciationPage.jsx | RTL render / flow tests theo phạm vi |
| S53 | Nguồn dữ liệu và giấy phép | G, L, T, CM, A | /credits | src/features/resources/pages/CreditsPage.jsx | RTL render / flow tests theo phạm vi |
| S54 | Tài nguyên tham khảo | L, T, CM | /resources | src/features/resources/pages/ResourcesPage.jsx | RTL render / flow tests theo phạm vi |
| S55 | Trò chơi Kana | L, T | /kana-game | src/features/resources/pages/KanaGamePage.jsx | RTL render / flow tests theo phạm vi |
| S56 | Đấu nhóm | T | /teacher/team-game | src/features/classes/pages/TeamGamePage.jsx | RTL render / flow tests theo phạm vi |
| S57 | Báo lỗi nội dung | L, T | Dialog theo trang chủ quản | src/features/reports/components/ReportDialog.jsx | RTL render / flow tests theo phạm vi |
| S58 | Gửi góp ý | L, T, CM, A | Dialog theo trang chủ quản | src/features/reports/components/ReportDialog.jsx | RTL render / flow tests theo phạm vi |
| S59 | Tham gia lớp | L, T | Dialog theo trang chủ quản | src/features/classes/components/JoinClassDialog.jsx | RTL render / flow tests theo phạm vi |
| S60 | Tạo / sửa lớp | T | Dialog theo trang chủ quản | src/features/classes/components/ClassFormDialog.jsx | RTL render / flow tests theo phạm vi |
| S61 | Xác nhận thao tác | L, T, CM, A | Dialog theo trang chủ quản | src/features/review-actions/components/ActionConfirmationDialog.jsx | RTL render / flow tests theo phạm vi |
| S62 | Nhập dữ liệu và báo cáo | CM | Dialog theo trang chủ quản | src/features/content-management/components/ImportDataDialog.jsx | RTL render / flow tests theo phạm vi |
| S63 | Tạo tài khoản nội bộ | A | Dialog theo trang chủ quản | src/features/administration/components/CreateStaffAccountDialog.jsx | RTL render / flow tests theo phạm vi |
| S64 | Quên mật khẩu | G | /forgot-password | src/features/account/pages/ForgotPasswordPage.jsx | RTL render / flow tests theo phạm vi |
| S65 | Lớp đang giảng dạy | T | /teacher/classes | src/features/classes/pages/TeachingClassesPage.jsx | RTL render / flow tests theo phạm vi |
| S66 | Quản lý lớp giảng dạy | T | /teacher/classes/:id | src/features/classes/pages/TeacherClassPage.jsx | RTL render / flow tests theo phạm vi |
| S67 | Chi tiết bài giao của giáo viên | T | /teacher/assignments/:id | src/features/classes/pages/TeacherAssignmentPage.jsx | RTL render / flow tests theo phạm vi |

Không suy ra đủ 73 FR/81 UC chỉ từ số Page. Các bước thay thế, dịch vụ ngoài, chấm nét, audio và kiểm tra trình duyệt có giới hạn riêng trong functionality-gap-review.md.
