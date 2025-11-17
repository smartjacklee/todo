const mariadb = require('mariadb');

// MariaDB 연결 풀 생성
const pool = mariadb.createPool({
  host: 'localhost',
  port: 3406,
  user: 'root',
  password: '1234',
  database: 'todo',
  connectionLimit: 5,
  acquireTimeout: 30000,
  timeout: 30000
});

// 데이터베이스 연결 테스트
async function testConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    console.log('✅ MariaDB 연결 성공');
    return true;
  } catch (err) {
    console.error('❌ MariaDB 연결 실패:', err);
    return false;
  } finally {
    if (conn) conn.release();
  }
}

// 테이블 초기화
async function initializeTables() {
  let conn;
  try {
    conn = await pool.getConnection();
    
    // todos 테이블 생성
        await conn.query(`
            CREATE TABLE IF NOT EXISTS todos (
                id INT AUTO_INCREMENT PRIMARY KEY,
                text VARCHAR(500) NOT NULL,
                completed TINYINT(1) DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                due_date DATE NULL,
                completed_at DATETIME NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `);
    
    // settings 테이블 생성
    await conn.query(`
      CREATE TABLE IF NOT EXISTS settings (
        \`key\` VARCHAR(100) PRIMARY KEY,
        value TEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    
    console.log('✅ 데이터베이스 테이블 초기화 완료');
  } catch (err) {
    console.error('❌ 테이블 초기화 실패:', err);
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

module.exports = {
  pool,
  testConnection,
  initializeTables
};

