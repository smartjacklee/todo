const mariadb = require('mariadb');
const fs = require('fs');
const path = require('path');

// 데이터베이스 설정
const dbConfig = {
  host: 'localhost',
  port: 3406,
  user: 'root',
  password: '1234',
  database: 'todo'
};

// SQL 파일 읽기 함수
function readSQLFile(filename) {
  const filePath = path.join(__dirname, '..', 'sql', filename);
  return fs.readFileSync(filePath, 'utf8');
}

// 데이터베이스 초기화
async function initializeDatabase() {
  let conn;
  
  try {
    console.log('📦 데이터베이스에 연결 중...');
    conn = await mariadb.createConnection(dbConfig);
    console.log('✅ 데이터베이스 연결 성공');
    
    // SQL 파일 읽기
    console.log('📄 SQL 파일 읽는 중...');
    const sql = readSQLFile('init.sql');
    
    // SQL 문을 세미콜론으로 분리
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    // 각 SQL 문 실행
    console.log('🔧 테이블 생성 중...');
    for (const statement of statements) {
      if (statement.trim()) {
        await conn.query(statement);
      }
    }
    
    console.log('✅ 데이터베이스 초기화 완료!');
    console.log('📋 생성된 테이블:');
    console.log('   - todos');
    console.log('   - settings');
    
  } catch (error) {
    console.error('❌ 오류 발생:', error.message);
    process.exit(1);
  } finally {
    if (conn) {
      await conn.end();
      console.log('🔌 데이터베이스 연결 종료');
    }
  }
}

// 실행
initializeDatabase();

