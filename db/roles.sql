-- =====================================================================
-- roles.sql — tài khoản ứng dụng quyền hẹp.
-- Chạy MỘT LẦN bằng tài khoản quản trị server, SAU khi migration đã tạo bảng.
-- Đặt mật khẩu bằng lệnh psql:  \password jlpt_app   (không ghi mật khẩu vào file).
--
-- Spring Boot dùng 2 tài khoản:
--   spring.flyway.user      = tài khoản quản trị (chạy migration, có quyền DDL)
--   spring.datasource.user  = jlpt_app (chỉ đọc ghi dữ liệu)
-- =====================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'jlpt_app') THEN
        CREATE ROLE jlpt_app LOGIN;
    END IF;
    EXECUTE format('GRANT CONNECT ON DATABASE %I TO jlpt_app', current_database());
END $$;

GRANT USAGE ON SCHEMA public TO jlpt_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO jlpt_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO jlpt_app;

-- BR-34, BR-20: ứng dụng chỉ thêm và đọc lịch sử, không sửa hay xóa.
-- Việc xóa nhật ký quá 180 ngày (NFR-08) do job chạy bằng tài khoản quản trị.
REVOKE UPDATE, DELETE ON audit_log, item_change FROM jlpt_app;

-- Bảng do các migration sau tạo (bởi tài khoản quản trị) cũng cấp quyền cho jlpt_app.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO jlpt_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO jlpt_app;
