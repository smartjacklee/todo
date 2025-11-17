-- 테이블 삭제 스크립트 (주의: 모든 데이터가 삭제됩니다)

-- 인덱스 삭제
DROP INDEX IF EXISTS idx_todos_completed ON todos;
DROP INDEX IF EXISTS idx_todos_due_date ON todos;
DROP INDEX IF EXISTS idx_todos_created_at ON todos;

-- 테이블 삭제
DROP TABLE IF EXISTS settings;
DROP TABLE IF EXISTS todos;

