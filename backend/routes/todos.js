const express = require('express');
const router = express.Router();
const todoController = require('../controllers/todoController');

// 모든 Todo 조회
router.get('/', todoController.getAllTodos);

// Todo ID로 조회
router.get('/:id', todoController.getTodoById);

// Todo 생성
router.post('/', todoController.createTodo);

// Todo 수정
router.put('/:id', todoController.updateTodo);

// Todo 완료 상태 토글
router.patch('/:id/toggle', todoController.toggleTodo);

// Todo 삭제
router.delete('/:id', todoController.deleteTodo);

// 여러 Todo 일괄 삭제
router.delete('/batch/delete', todoController.deleteTodos);

module.exports = router;

