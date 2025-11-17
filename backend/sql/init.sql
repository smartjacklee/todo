-- TODO 앱 데이터베이스 초기화 스크립트
-- 데이터베이스: todo
-- 사용자: root
-- 비밀번호: 1234
-- 포트: 3406

-- todos 테이블 생성
CREATE TABLE IF NOT EXISTS todos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    text VARCHAR(500) NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- settings 테이블 생성
CREATE TABLE IF NOT EXISTS settings (
    `key` VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 인덱스 생성 (성능 향상)
CREATE INDEX idx_todos_completed ON todos(completed);
CREATE INDEX idx_todos_due_date ON todos(due_date);
CREATE INDEX idx_todos_created_at ON todos(created_at);

-- 샘플 데이터 삽입 (선택사항)
-- INSERT INTO todos (text, completed, due_date) VALUES
-- ('샘플 할 일 1', 0, '2024-12-31'),
-- ('샘플 할 일 2', 1, NULL),
-- ('샘플 할 일 3', 0, '2024-12-25');

