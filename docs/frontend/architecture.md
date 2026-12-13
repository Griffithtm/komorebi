# Kiến trúc frontend — feature-based

**Phiên bản:** 1.0.0 · **Ngày:** 10/12/2026 · Áp cho mọi code trong `frontend/`. Luật gốc: ARCH-08, ARCH-09, ARCH-10, ENG-06 trong hiến pháp.

Frontend viết JavaScript (ENG-06): đuôi `.jsx` cho file có JSX, `.js` cho file còn lại.

## 1. Vì sao feature-based

Code xếp theo **tính năng** (từ điển, đề thi, lớp học…), không xếp theo loại file (tất cả component một chỗ, tất cả API một chỗ). Mỗi người làm trong thư mục tính năng của luồng mình, nên 5 người ít đụng file của nhau khi merge, và agent chỉ cần đọc một thư mục để hiểu một tính năng.

## 2. Cây thư mục

```
frontend/
├── src/
│   ├── app/                     ghép ứng dụng: chỉ nơi này biết mọi tính năng
│   │   ├── main.jsx             điểm vào
│   │   ├── router.jsx           bảng route, gắn trang của từng tính năng
│   │   ├── providers.jsx        auth, query client, …
│   │   └── layouts/             layout theo vai trò (Guest, Learner, Teacher, Content, Admin)
│   ├── features/
│   │   └── <feature>/           ví dụ: dictionary
│   │       ├── api/             gọi backend cho tính năng này, map dữ liệu API sang dữ liệu màn hình
│   │       ├── components/      component chỉ tính năng này dùng
│   │       ├── pages/           mỗi route một trang (một màn hình)
│   │       ├── model/           hook, state, logic thuần (kiểm form, tính toán, định dạng)
│   │       └── index.js         cửa công khai: chỉ export thứ tính năng khác hoặc app được dùng
│   ├── shared/                  dùng chung, KHÔNG biết tính năng nào tồn tại
│   │   ├── ui/                  Button, TextField, Select, Dialog, Table, Badge, EmptyState, ErrorState, …
│   │   ├── api/                 httpClient: base URL, gắn token, đổi lỗi thành {error_code, message, request_id}
│   │   ├── lib/                 tiện ích thuần: formatDate (giờ Việt Nam), …
│   │   └── hooks/               hook dùng chung không gắn nghiệp vụ
│   └── styles/
│       ├── tokens.css           giá trị thiết kế (DESIGN.md mục 8), nơi duy nhất có mã màu
│       └── globals.css          reset, font, focus
├── tests/                       test tích hợp nhiều tính năng (test đơn lẻ đặt cạnh file)
└── tools/check-architecture.js  kiểm ranh giới import (mục 4)
```

Không tạo thư mục rỗng "để dành". Tính năng chưa cần `model/` thì không có `model/`.

## 3. Danh sách tính năng (đề xuất)

Chủ luồng chỉnh khi viết spec luồng mình. Mỗi tính năng có đúng một chủ.

| Luồng | Tính năng (`features/<tên>`) |
|---|---|
| BF-01 | `auth` (đăng ký, đăng nhập, quên mật khẩu), `account` (hồ sơ, đổi mật khẩu, xóa tài khoản), `notifications`, `admin-accounts` (quản lý tài khoản, duyệt đơn giáo viên), `audit-log`, `feedback` |
| BF-02 | `kana`, `writing` (luyện viết, chấm nét), `review` (hàng ôn), `quiz`, `progress` (mức thuộc, XP, streak, dashboard học viên), `pronunciation` |
| BF-03 | `dictionary` (tra cứu, chi tiết kanji và từ), `topics`, `content-import`, `content-reports` (báo lỗi, xử lý báo lỗi), `credits` |
| BF-04 | `grammar`, `question-bank`, `exams`, `moderation` (gỡ, khôi phục, hậu kiểm) |
| BF-05 | `teacher-application`, `classes`, `assignments`, `gradebook` |
| Khung | `app/`, `shared/`, `styles/` (người dựng khung frontend giữ) |

Hộp thoại báo lỗi nội dung (S57) thuộc `content-reports`; tính năng khác mở nó qua `features/content-reports/index.js` (ARCH-06).

## 4. Luật import (máy kiểm)

```
app  ──►  features/<x>/index  ──►  shared
                │
                └── bên trong một tính năng: pages → components → model → api → shared/api
```

1. `shared/` KHÔNG import `features/` hay `app/`.
2. `features/<x>/` KHÔNG import `app/`.
3. Tính năng A chỉ import tính năng B qua `features/B/index.js`. Cấm import sâu `features/B/components/...`.
4. Chỉ `features/<x>/api/` được import `shared/api/`. Trang và component KHÔNG gọi `fetch`, `axios` hay `httpClient` trực tiếp.
5. `features/<x>/api/` chỉ được chính tính năng `<x>` dùng (tính năng khác cần dữ liệu thì gọi qua `index.js` của `<x>`).
6. Không import file ngoài `src/` trừ thư viện trong `package.json`.

Công cụ: `tools/check-architecture.js`, chạy trong CI. Lấy lại từ bản cũ `docs/reference/old-frontend/checkArchitecture.js` (đã kiểm luật 1–5), giữ cả phần cấm file TypeScript (ENG-06). Thêm luật nào thì thêm cả ca kiểm.

## 5. Quy ước trong một tính năng

**Tách bố cục, CSS và JavaScript cho từng luồng.** `frontend/index.html` là điểm vào của Vite. Bố cục React của màn hình nằm trong `pages/*.jsx` hoặc `components/*.jsx`, giao diện dùng `*.module.css` riêng, còn trạng thái, xử lý thao tác và chuyển bước nằm trong `model/*.js`. JSX gắn sự kiện với hàm xử lý từ model. Giao tiếp backend đi qua `api/*.js`.

Khi lần một thao tác, đi từ route trong `app/router.jsx` đến màn hình, rồi đến hàm xử lý trong `model/` và module `api/` nếu thao tác có gọi server.

| Loại | Quy ước | Ví dụ |
|---|---|---|
| Component, trang | PascalCase, một component một file | `KanjiDetailPage.jsx`, `ReportDialog.jsx` |
| Hook | `useXxx`, camelCase | `useDictionarySearch.js` |
| Module API | `<feature>Api.js`, mỗi hàm một endpoint OpenAPI | `dictionaryApi.js` → `searchEntries()`, `getKanji(id)` |
| CSS | CSS Modules cạnh component, chỉ dùng token | `ReportDialog.module.css` |
| Test | cạnh file, đuôi `.test.jsx` | `ReportDialog.test.jsx` |

- Tên hàm API, tham số, kiểu dữ liệu theo đúng OpenAPI. Đổi `snake_case` sang `camelCase` (nếu cần) ở **một chỗ** trong `api/`, không rải trong component.
- ID luôn là chuỗi (ENG-04). Không `Number(id)`.
- Ngày giờ: API trả UTC; hiển thị qua `shared/lib/formatDate` theo giờ Việt Nam (ARCH-02).
- Phân quyền ở giao diện chỉ để ẩn nút; backend vẫn kiểm (SEC-03).
- Dữ liệu mẫu cho phát triển nằm trong `features/<x>/api/` dưới dạng phản hồi giả **theo schema OpenAPI**, bật bằng biến môi trường; không có store mock dùng chung cả 5 luồng (ARCH-09).

## 6. Thứ tự dựng

1. **Khung** (một người, trước khi các luồng bắt đầu): Vite, `tokens.css`, `globals.css`, `shared/ui` cơ bản, `shared/api/httpClient`, `app/router` + layout 5 vai trò, `tools/check-architecture.js`, job frontend trong CI. Có trang mẫu dùng thử mọi thành phần `shared/ui`.
2. **Mỗi luồng** (song song, mỗi người trong thư mục của mình): theo spec màn hình của luồng (`docs/process/workflow.md` mục 4).
3. Thêm thành phần vào `shared/ui` cần PR riêng, người giữ khung duyệt.
