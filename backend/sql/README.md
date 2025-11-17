# SQL 스크립트 파일

이 디렉토리에는 데이터베이스 초기화 및 관리용 SQL 스크립트가 포함되어 있습니다.

## 파일 설명

### init.sql
- 테이블 생성 스크립트
- `todos` 및 `settings` 테이블 생성
- 인덱스 생성
- 기존 테이블이 있으면 건너뜀 (IF NOT EXISTS)

### drop.sql
- 테이블 삭제 스크립트
- **주의**: 모든 데이터가 삭제됩니다!
- 인덱스와 테이블을 모두 삭제

### reset.sql
- 데이터베이스 초기화 스크립트
- 기존 테이블을 삭제하고 새로 생성
- **주의**: 모든 데이터가 삭제됩니다!

## 사용 방법

### 1. MariaDB CLI에서 실행

```bash
# MariaDB에 접속
mysql -u root -p1234 -P 3406 todo

# SQL 파일 실행
source sql/init.sql;
```

### 2. 명령줄에서 직접 실행

```bash
# init.sql 실행
mysql -u root -p1234 -P 3406 todo < sql/init.sql

# reset.sql 실행 (주의: 데이터 삭제됨)
mysql -u root -p1234 -P 3406 todo < sql/reset.sql
```

### 3. Node.js 스크립트 사용

```bash
npm run init-db
```

## 데이터베이스 정보

- **데이터베이스명**: `todo`
- **사용자**: `root`
- **비밀번호**: `1234`
- **포트**: `3406`
- **호스트**: `localhost`

## 테이블 구조

### todos 테이블
```sql
CREATE TABLE todos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    text VARCHAR(500) NOT NULL,
    completed TINYINT(1) DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    due_date DATE NULL
);
```

### settings 테이블
```sql
CREATE TABLE settings (
    `key` VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL
);
```

## 인덱스

성능 향상을 위해 다음 인덱스가 생성됩니다:

- `idx_todos_completed` - completed 컬럼 인덱스
- `idx_todos_due_date` - due_date 컬럼 인덱스
- `idx_todos_created_at` - created_at 컬럼 인덱스

