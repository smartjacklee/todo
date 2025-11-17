-- completed_at 컬럼 추가
ALTER TABLE todos 
ADD COLUMN IF NOT EXISTS completed_at DATETIME NULL;

-- completed_at 인덱스 추가
CREATE INDEX IF NOT EXISTS idx_todos_completed_at ON todos(completed_at);


