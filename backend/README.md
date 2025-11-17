# TODO 앱 백엔드

Node.js와 Express를 사용한 TODO 앱 백엔드 서버입니다.

## 기술 스택

- **Node.js**: JavaScript 런타임
- **Express**: 웹 프레임워크
- **MariaDB**: 데이터베이스

## 설치 방법

1. 의존성 설치
```bash
npm install
```

2. MariaDB 설정 확인
   - 데이터베이스: `todo`
   - 사용자: `root`
   - 비밀번호: `1234`
   - 포트: `3406`

3. 데이터베이스 초기화 (선택사항)
   - 서버를 처음 실행하면 자동으로 테이블이 생성됩니다.
   - 수동으로 초기화하려면:
   ```bash
   npm run init-db
   ```
   - 또는 MariaDB 클라이언트에서 `sql/init.sql` 파일을 실행하세요.

4. 서버 실행
```bash
npm start
```

개발 모드 (nodemon 사용):
```bash
npm run dev
```

## API 엔드포인트

### 헬스 체크
- `GET /health` - 서버 상태 확인

### Todo API
- `GET /api/todos` - 모든 Todo 조회
- `GET /api/todos/:id` - 특정 Todo 조회
- `POST /api/todos` - Todo 생성
  ```json
  {
    "text": "할 일 내용",
    "dueDate": "2024-12-31" // 선택사항
  }
  ```
- `PUT /api/todos/:id` - Todo 수정
  ```json
  {
    "text": "수정된 할 일 내용",
    "dueDate": "2024-12-31" // 선택사항
  }
  ```
- `PATCH /api/todos/:id/toggle` - Todo 완료 상태 토글
- `DELETE /api/todos/:id` - Todo 삭제
- `DELETE /api/todos/batch/delete` - 여러 Todo 일괄 삭제
  ```json
  {
    "ids": [1, 2, 3]
  }
  ```

## 데이터베이스 스키마

### todos 테이블
- `id`: INT (Primary Key, Auto Increment)
- `text`: VARCHAR(500) - 할 일 내용
- `completed`: TINYINT(1) - 완료 여부 (0: 미완료, 1: 완료)
- `created_at`: DATETIME - 생성 일시
- `due_date`: DATE - 마감일 (선택사항)

### settings 테이블
- `key`: VARCHAR(100) (Primary Key)
- `value`: TEXT - 설정 값

## SQL 파일

프로젝트에는 다음 SQL 파일들이 포함되어 있습니다:

- `sql/init.sql` - 테이블 생성 및 초기화 스크립트
- `sql/drop.sql` - 테이블 삭제 스크립트
- `sql/reset.sql` - 데이터베이스 초기화 스크립트 (삭제 후 재생성)

### SQL 파일 직접 실행 방법

MariaDB 클라이언트에서:
```bash
mysql -u root -p1234 -P 3406 todo < sql/init.sql
```

또는 MariaDB CLI에서:
```sql
source sql/init.sql;
```

## 포트

기본 포트: `3000`

환경 변수 `PORT`로 변경 가능합니다.

