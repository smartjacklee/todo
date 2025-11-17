const todoModel = require('../models/todoModel');

// 모든 Todo 조회
async function getAllTodos(req, res) {
  try {
    const todos = await todoModel.getAllTodos();
    res.json({
      success: true,
      data: todos
    });
  } catch (error) {
    console.error('Todo 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 조회에 실패했습니다.',
      error: error.message
    });
  }
}

// Todo ID로 조회
async function getTodoById(req, res) {
  try {
    const { id } = req.params;
    const todo = await todoModel.getTodoById(parseInt(id));
    
    if (!todo) {
      return res.status(404).json({
        success: false,
        message: 'Todo를 찾을 수 없습니다.'
      });
    }
    
    res.json({
      success: true,
      data: todo
    });
  } catch (error) {
    console.error('Todo 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 조회에 실패했습니다.',
      error: error.message
    });
  }
}

// Todo 생성
async function createTodo(req, res) {
  try {
    const { text, dueDate } = req.body;
    
    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: '할 일 내용을 입력해주세요.'
      });
    }
    
    const id = await todoModel.createTodo(text.trim(), dueDate || null);
    const todo = await todoModel.getTodoById(id);
    
    res.status(201).json({
      success: true,
      message: 'Todo가 생성되었습니다.',
      data: todo
    });
  } catch (error) {
    console.error('Todo 생성 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 생성에 실패했습니다.',
      error: error.message
    });
  }
}

// Todo 수정
async function updateTodo(req, res) {
  try {
    const { id } = req.params;
    const { text, dueDate } = req.body;
    
    if (!text || text.trim() === '') {
      return res.status(400).json({
        success: false,
        message: '할 일 내용을 입력해주세요.'
      });
    }
    
    const updated = await todoModel.updateTodo(parseInt(id), text.trim(), dueDate || null);
    
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Todo를 찾을 수 없습니다.'
      });
    }
    
    const todo = await todoModel.getTodoById(parseInt(id));
    
    res.json({
      success: true,
      message: 'Todo가 수정되었습니다.',
      data: todo
    });
  } catch (error) {
    console.error('Todo 수정 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 수정에 실패했습니다.',
      error: error.message
    });
  }
}

// Todo 완료 상태 토글
async function toggleTodo(req, res) {
  try {
    const { id } = req.params;
    const updated = await todoModel.toggleTodo(parseInt(id));
    
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Todo를 찾을 수 없습니다.'
      });
    }
    
    const todo = await todoModel.getTodoById(parseInt(id));
    
    res.json({
      success: true,
      message: 'Todo 상태가 변경되었습니다.',
      data: todo
    });
  } catch (error) {
    console.error('Todo 토글 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 상태 변경에 실패했습니다.',
      error: error.message
    });
  }
}

// Todo 삭제
async function deleteTodo(req, res) {
  try {
    const { id } = req.params;
    const deleted = await todoModel.deleteTodo(parseInt(id));
    
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Todo를 찾을 수 없습니다.'
      });
    }
    
    res.json({
      success: true,
      message: 'Todo가 삭제되었습니다.'
    });
  } catch (error) {
    console.error('Todo 삭제 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 삭제에 실패했습니다.',
      error: error.message
    });
  }
}

// 여러 Todo 일괄 삭제
async function deleteTodos(req, res) {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '삭제할 Todo ID 배열을 제공해주세요.'
      });
    }
    
    const deletedCount = await todoModel.deleteTodos(ids.map(id => parseInt(id)));
    
    res.json({
      success: true,
      message: `${deletedCount}개의 Todo가 삭제되었습니다.`,
      deletedCount
    });
  } catch (error) {
    console.error('Todo 일괄 삭제 오류:', error);
    res.status(500).json({
      success: false,
      message: 'Todo 일괄 삭제에 실패했습니다.',
      error: error.message
    });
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

