const { pool } = require('../config/database');

// 모든 Todo 조회
async function getAllTodos() {
  let conn;
  try {
    conn = await pool.getConnection();
    const rows = await conn.query(
      'SELECT id, text, completed, created_at, due_date, completed_at FROM todos ORDER BY id DESC'
    );
    return rows;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// Todo ID로 조회
async function getTodoById(id) {
  let conn;
  try {
    conn = await pool.getConnection();
    const rows = await conn.query(
      'SELECT id, text, completed, created_at, due_date, completed_at FROM todos WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// Todo 생성
async function createTodo(text, dueDate = null) {
  let conn;
  try {
    conn = await pool.getConnection();
    const result = await conn.query(
      'INSERT INTO todos (text, completed, due_date) VALUES (?, 0, ?)',
      [text, dueDate]
    );
    return result.insertId;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// Todo 수정
async function updateTodo(id, text, dueDate = null) {
  let conn;
  try {
    conn = await pool.getConnection();
    const result = await conn.query(
      'UPDATE todos SET text = ?, due_date = ? WHERE id = ?',
      [text, dueDate, id]
    );
    return result.affectedRows > 0;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// Todo 완료 상태 토글
async function toggleTodo(id) {
  let conn;
  try {
    conn = await pool.getConnection();
    // 현재 상태를 가져와서 반전
    const todo = await getTodoById(id);
    if (!todo) return false;
    
    const newCompleted = todo.completed ? 0 : 1;
    // 완료 시 completed_at 설정, 미완료 시 NULL
    const completedAt = newCompleted === 1 ? new Date().toISOString().slice(0, 19).replace('T', ' ') : null;
    
    const result = await conn.query(
      'UPDATE todos SET completed = ?, completed_at = ? WHERE id = ?',
      [newCompleted, completedAt, id]
    );
    return result.affectedRows > 0;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// Todo 삭제
async function deleteTodo(id) {
  let conn;
  try {
    conn = await pool.getConnection();
    const result = await conn.query('DELETE FROM todos WHERE id = ?', [id]);
    return result.affectedRows > 0;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

// 여러 Todo 일괄 삭제
async function deleteTodos(ids) {
  let conn;
  try {
    conn = await pool.getConnection();
    const placeholders = ids.map(() => '?').join(',');
    const result = await conn.query(
      `DELETE FROM todos WHERE id IN (${placeholders})`,
      ids
    );
    return result.affectedRows;
  } catch (err) {
    throw err;
  } finally {
    if (conn) conn.release();
  }
}

module.exports = {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  toggleTodo,
  deleteTodo,
  deleteTodos
};

