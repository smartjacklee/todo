// DOM 요소
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModal = document.getElementById('closeModal');
const appNameInput = document.getElementById('appNameInput');
const saveAppName = document.getElementById('saveAppName');
const logoContainer = document.querySelector('.logo-container');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const batchDeleteBtn = document.getElementById('batchDeleteBtn');
const gameBtn = document.getElementById('gameBtn');
const editModal = document.getElementById('editModal');
const closeEditModal = document.getElementById('closeEditModal');
const editTodoInput = document.getElementById('editTodoInput');
const saveEditBtn = document.getElementById('saveEditBtn');
const gameModal = document.getElementById('gameModal');
const closeGameModal = document.getElementById('closeGameModal');
const emailBtn = document.getElementById('emailBtn');
const emailModal = document.getElementById('emailModal');
const closeEmailModal = document.getElementById('closeEmailModal');
const emailInput = document.getElementById('emailInput');
const sendEmailBtn = document.getElementById('sendEmailBtn');
const excelBtn = document.getElementById('excelBtn');
const todoDate = document.getElementById('todoDate');
const editTodoDate = document.getElementById('editTodoDate');
const themeSelect = document.getElementById('themeSelect');
const saveTheme = document.getElementById('saveTheme');
const senderEmailInput = document.getElementById('senderEmailInput');
const emailSubjectInput = document.getElementById('emailSubjectInput');
const emailStatus = document.getElementById('emailStatus');
const emailjsServiceId = document.getElementById('emailjsServiceId');
const emailjsTemplateId = document.getElementById('emailjsTemplateId');
const emailjsPublicKey = document.getElementById('emailjsPublicKey');
const saveEmailjsConfig = document.getElementById('saveEmailjsConfig');

// 데이터 저장 키
const STORAGE_KEY_DB = 'lala_sqlite_db';
const STORAGE_KEY_APP_NAME = 'lala_app_name';
const STORAGE_KEY_THEME = 'lala_theme';

// 초기화
let db = null;
let SQL = null; // SQL.js 객체
let todos = [];
let filteredTodos = []; // 검색 필터링된 할 일 목록
let selectedTodoIds = new Set(); // 선택된 할 일 ID들
let editingTodoId = null; // 수정 중인 할 일 ID
let appName = 'LALA';

// SQL.js 초기화
async function initSQLite() {
    try {
        // initSqlJs가 전역에 있는지 확인
        if (typeof initSqlJs === 'undefined') {
            throw new Error('SQL.js 라이브러리가 로드되지 않았습니다.');
        }
        
        SQL = await initSqlJs({
            locateFile: file => `https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/${file}`
        });
        
        // 저장된 데이터베이스 로드 시도
        const savedDb = localStorage.getItem(STORAGE_KEY_DB);
        
        if (savedDb) {
            const uint8Array = new Uint8Array(JSON.parse(savedDb));
            db = new SQL.Database(uint8Array);
        } else {
            db = new SQL.Database();
        }
        
        // 테이블 생성
        createTables();
        
        // 기존 데이터 로드
        loadData();
        
        console.log('SQLite 데이터베이스 초기화 완료');
    } catch (error) {
        console.error('SQLite 초기화 오류:', error);
        alert('데이터베이스 초기화에 실패했습니다. 페이지를 새로고침해주세요.\n오류: ' + error.message);
    }
}

// 테이블 생성
function createTables() {
    // todos 테이블 생성
    db.run(`
        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            due_date DATE
        )
    `);
    
    // 기존 테이블에 due_date 컬럼이 없으면 추가 (마이그레이션)
    try {
        db.run(`ALTER TABLE todos ADD COLUMN due_date DATE`);
    } catch (error) {
        // 컬럼이 이미 존재하는 경우 무시
        if (!error.message.includes('duplicate column name')) {
            console.log('due_date 컬럼 추가 시도 (이미 존재할 수 있음)');
        }
    }
    
    // settings 테이블 생성
    db.run(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    `);
    
    saveDatabase();
}

// 데이터베이스 저장 (localStorage에 저장)
function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Array.from(data);
        localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(buffer));
    }
}

// 기존 localStorage 데이터를 SQLite로 마이그레이션
function migrateFromLocalStorage() {
    if (!db) return;
    
    try {
        // 기존 todos가 있는지 확인
        const existingTodos = db.exec("SELECT COUNT(*) as count FROM todos");
        const hasExistingTodos = existingTodos.length > 0 && existingTodos[0].values[0][0] > 0;
        
        // 기존 localStorage 데이터가 있고 SQLite에 데이터가 없으면 마이그레이션
        const oldTodos = localStorage.getItem('lala_todos');
        if (oldTodos && !hasExistingTodos) {
            const parsedTodos = JSON.parse(oldTodos);
            const stmt = db.prepare("INSERT INTO todos (id, text, completed) VALUES (?, ?, ?)");
            
            parsedTodos.forEach(todo => {
                stmt.run([todo.id, todo.text, todo.completed ? 1 : 0]);
            });
            
            stmt.free();
            saveDatabase();
            console.log('기존 localStorage 데이터를 SQLite로 마이그레이션 완료');
        }
        
        // 기존 앱 이름 마이그레이션
        const oldAppName = localStorage.getItem(STORAGE_KEY_APP_NAME);
        if (oldAppName) {
            const settingsCheck = db.exec("SELECT COUNT(*) as count FROM settings WHERE key = 'app_name'");
            const hasAppName = settingsCheck.length > 0 && settingsCheck[0].values[0][0] > 0;
            
            if (!hasAppName) {
                const stmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
                stmt.run(['app_name', oldAppName]);
                stmt.free();
                saveDatabase();
            }
        }
    } catch (error) {
        console.error('마이그레이션 오류:', error);
    }
}

// SQLite에서 데이터 로드
function loadData() {
    if (!db) return;
    
    try {
        // 먼저 마이그레이션 시도
        migrateFromLocalStorage();
        
        // todos 로드
        const todosResult = db.exec("SELECT id, text, completed, due_date FROM todos ORDER BY id DESC");
        todos = [];
        
        if (todosResult.length > 0) {
            const rows = todosResult[0].values;
            todos = rows.map(row => ({
                id: row[0],
                text: row[1],
                completed: row[2] === 1,
                dueDate: row[3] || null
            }));
        }
        
        // 앱 이름 로드
        const settingsResult = db.exec("SELECT value FROM settings WHERE key = 'app_name'");
        if (settingsResult.length > 0 && settingsResult[0].values.length > 0) {
            appName = settingsResult[0].values[0][0];
            updateAppName();
        }
        
        // 테마 로드
        const themeResult = db.exec("SELECT value FROM settings WHERE key = 'theme'");
        if (themeResult.length > 0 && themeResult[0].values.length > 0) {
            const savedTheme = themeResult[0].values[0][0];
            applyTheme(savedTheme);
        } else {
            // 기본 테마는 봄
            applyTheme('spring');
        }
        
        filteredTodos = [...todos];
        renderTodos();
    } catch (error) {
        console.error('데이터 로드 오류:', error);
    }
}

// 데이터 저장 (더 이상 사용하지 않음, 각 함수에서 직접 저장)

// 앱 이름 업데이트
function updateAppName() {
    document.title = `${appName} - TODO 앱`;
    const logo = document.querySelector('.logo');
    if (logo) {
        logo.innerHTML = '';
        for (let i = 0; i < appName.length; i++) {
            const span = document.createElement('span');
            span.textContent = appName[i];
            span.className = `logo-char-${i}`;
            if (i % 2 === 1) {
                span.style.color = '#ffd700';
            }
            span.style.animationDelay = `${i * 0.1}s`;
            logo.appendChild(span);
        }
    }
}

// 할 일 추가
function addTodo() {
    if (!db) {
        alert('데이터베이스가 초기화되지 않았습니다.');
        return;
    }
    
    const text = todoInput.value.trim();
    const dueDate = todoDate.value || null;
    
    if (text === '') {
        alert('할 일을 입력해주세요!');
        return;
    }
    
    try {
        // SQLite에 삽입
        const stmt = db.prepare("INSERT INTO todos (text, completed, due_date) VALUES (?, ?, ?)");
        stmt.run([text, 0, dueDate]);
        stmt.free();
        
        saveDatabase();
        loadData(); // 데이터 다시 로드
        todoInput.value = '';
        todoDate.value = '';
        todoInput.focus();
    } catch (error) {
        console.error('할 일 추가 오류:', error);
        alert('할 일 추가에 실패했습니다.');
    }
}

// 검색 필터링
function filterTodos() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (searchTerm === '') {
        filteredTodos = [];
    } else {
        filteredTodos = todos.filter(todo => 
            todo.text.toLowerCase().includes(searchTerm)
        );
    }
    
    renderTodos();
}

// 할 일 렌더링
function renderTodos() {
    todoList.innerHTML = '';
    
    // 검색어가 있으면 필터링된 목록, 없으면 전체 목록 사용
    const hasSearchTerm = searchInput.value.trim() !== '';
    const todosToRender = hasSearchTerm ? filteredTodos : todos;
    
    if (todosToRender.length === 0) {
        const message = searchInput.value.trim() 
            ? '검색 결과가 없습니다.' 
            : '할 일이 없습니다. 새로운 할 일을 추가해보세요! ✨';
        todoList.innerHTML = `<div class="empty-message">${message}</div>`;
        updateBatchDeleteButton();
        return;
    }
    
    todosToRender.forEach(todo => {
        const todoItem = document.createElement('div');
        todoItem.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        
        // 일괄 삭제용 체크박스
        const selectCheckbox = document.createElement('input');
        selectCheckbox.type = 'checkbox';
        selectCheckbox.className = 'select-checkbox';
        selectCheckbox.checked = selectedTodoIds.has(todo.id);
        selectCheckbox.addEventListener('change', () => toggleSelectTodo(todo.id));
        
        // 완료 체크박스
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'todo-checkbox';
        checkbox.checked = todo.completed;
        checkbox.addEventListener('change', () => toggleTodo(todo.id));
        
        const todoTextContainer = document.createElement('div');
        todoTextContainer.className = 'todo-text-container';
        
        const todoText = document.createElement('span');
        todoText.className = 'todo-text';
        todoText.textContent = todo.text;
        todoTextContainer.appendChild(todoText);
        
        // 날짜 표시
        if (todo.dueDate) {
            const todoDateDisplay = document.createElement('span');
            todoDateDisplay.className = 'todo-date';
            const dateObj = new Date(todo.dueDate + 'T00:00:00');
            const formattedDate = `${dateObj.getFullYear()}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${String(dateObj.getDate()).padStart(2, '0')}`;
            todoDateDisplay.textContent = `📅 ${formattedDate}`;
            
            // 오늘 날짜와 비교하여 스타일 적용
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dueDateObj = new Date(todo.dueDate + 'T00:00:00');
            
            if (dueDateObj < today && !todo.completed) {
                todoDateDisplay.classList.add('overdue');
            } else if (dueDateObj.getTime() === today.getTime()) {
                todoDateDisplay.classList.add('today');
            }
            
            todoTextContainer.appendChild(todoDateDisplay);
        }
        
        const editBtn = document.createElement('button');
        editBtn.className = 'edit-btn';
        editBtn.textContent = '수정';
        editBtn.addEventListener('click', () => openEditModal(todo.id, todo.text, todo.dueDate));
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = '삭제';
        deleteBtn.addEventListener('click', () => deleteTodo(todo.id));
        
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'button-group';
        buttonGroup.appendChild(editBtn);
        buttonGroup.appendChild(deleteBtn);
        
        todoItem.appendChild(selectCheckbox);
        todoItem.appendChild(checkbox);
        todoItem.appendChild(todoTextContainer);
        todoItem.appendChild(buttonGroup);
        
        todoList.appendChild(todoItem);
    });
    
    updateSelectAllCheckbox();
    updateBatchDeleteButton();
}

// 할 일 선택 토글
function toggleSelectTodo(id) {
    if (selectedTodoIds.has(id)) {
        selectedTodoIds.delete(id);
    } else {
        selectedTodoIds.add(id);
    }
    updateSelectAllCheckbox();
    updateBatchDeleteButton();
}

// 전체 선택 체크박스 업데이트
function updateSelectAllCheckbox() {
    const hasSearchTerm = searchInput.value.trim() !== '';
    const todosToRender = hasSearchTerm ? filteredTodos : todos;
    if (todosToRender.length === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
        return;
    }
    
    const selectedCount = todosToRender.filter(todo => selectedTodoIds.has(todo.id)).length;
    
    if (selectedCount === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (selectedCount === todosToRender.length) {
        selectAllCheckbox.checked = true;
        selectAllCheckbox.indeterminate = false;
    } else {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = true;
    }
}

// 일괄 삭제 버튼 업데이트
function updateBatchDeleteButton() {
    const count = selectedTodoIds.size;
    if (count > 0) {
        batchDeleteBtn.disabled = false;
        batchDeleteBtn.textContent = `선택 항목 삭제 (${count})`;
    } else {
        batchDeleteBtn.disabled = true;
        batchDeleteBtn.textContent = '선택 항목 삭제';
    }
}

// 전체 선택/해제
function toggleSelectAll() {
    const hasSearchTerm = searchInput.value.trim() !== '';
    const todosToRender = hasSearchTerm ? filteredTodos : todos;
    const allSelected = todosToRender.every(todo => selectedTodoIds.has(todo.id));
    
    if (allSelected) {
        // 모두 선택되어 있으면 모두 해제
        todosToRender.forEach(todo => selectedTodoIds.delete(todo.id));
    } else {
        // 하나라도 선택 안 되어 있으면 모두 선택
        todosToRender.forEach(todo => selectedTodoIds.add(todo.id));
    }
    
    renderTodos();
}

// 일괄 삭제
function batchDelete() {
    if (selectedTodoIds.size === 0) {
        alert('삭제할 항목을 선택해주세요.');
        return;
    }
    
    if (!confirm(`선택한 ${selectedTodoIds.size}개의 항목을 삭제하시겠습니까?`)) {
        return;
    }
    
    if (!db) return;
    
    try {
        const ids = Array.from(selectedTodoIds);
        const placeholders = ids.map(() => '?').join(',');
        const stmt = db.prepare(`DELETE FROM todos WHERE id IN (${placeholders})`);
        stmt.run(ids);
        stmt.free();
        
        saveDatabase();
        selectedTodoIds.clear();
        loadData();
    } catch (error) {
        console.error('일괄 삭제 오류:', error);
        alert('삭제에 실패했습니다.');
    }
}

// 할 일 토글 (완료/미완료)
function toggleTodo(id) {
    if (!db) return;
    
    try {
        const todo = todos.find(t => t.id === id);
        if (todo) {
            const newCompleted = todo.completed ? 0 : 1;
            const stmt = db.prepare("UPDATE todos SET completed = ? WHERE id = ?");
            stmt.run([newCompleted, id]);
            stmt.free();
            
            saveDatabase();
            loadData(); // 데이터 다시 로드
        }
    } catch (error) {
        console.error('할 일 토글 오류:', error);
        alert('상태 변경에 실패했습니다.');
    }
}

// 할 일 삭제
function deleteTodo(id) {
    if (!db) return;
    
    if (confirm('정말 삭제하시겠습니까?')) {
        try {
            const stmt = db.prepare("DELETE FROM todos WHERE id = ?");
            stmt.run([id]);
            stmt.free();
            
            // 선택 상태에서도 제거
            selectedTodoIds.delete(id);
            
            saveDatabase();
            loadData(); // 데이터 다시 로드
        } catch (error) {
            console.error('할 일 삭제 오류:', error);
            alert('삭제에 실패했습니다.');
        }
    }
}

// 환경설정 모달 열기
function openSettings() {
    appNameInput.value = appName;
    
    // 현재 테마 로드
    const themeResult = db.exec("SELECT value FROM settings WHERE key = 'theme'");
    if (themeResult.length > 0 && themeResult[0].values.length > 0) {
        themeSelect.value = themeResult[0].values[0][0];
    } else {
        themeSelect.value = 'spring';
    }
    
    // EmailJS 설정 로드
    if (db) {
        const emailjsConfig = getEmailjsConfig();
        if (emailjsServiceId) emailjsServiceId.value = emailjsConfig.serviceId;
        if (emailjsTemplateId) emailjsTemplateId.value = emailjsConfig.templateId;
        if (emailjsPublicKey) emailjsPublicKey.value = emailjsConfig.publicKey;
    }
    
    settingsModal.classList.add('show');
}

// 환경설정 모달 닫기
function closeSettings() {
    settingsModal.classList.remove('show');
}

// 앱 이름 저장
function saveAppNameHandler() {
    if (!db) {
        alert('데이터베이스가 초기화되지 않았습니다.');
        return;
    }
    
    const newName = appNameInput.value.trim();
    
    if (newName === '') {
        alert('앱 이름을 입력해주세요!');
        return;
    }
    
    if (newName.length > 20) {
        alert('앱 이름은 20자 이하여야 합니다.');
        return;
    }
    
    try {
        // SQLite에 저장 (INSERT OR REPLACE 사용)
        const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
        stmt.run(['app_name', newName]);
        stmt.free();
        
        saveDatabase();
        appName = newName;
        updateAppName();
        closeSettings();
        alert('앱 이름이 변경되었습니다!');
    } catch (error) {
        console.error('앱 이름 저장 오류:', error);
        alert('앱 이름 저장에 실패했습니다.');
    }
}

// 테마 적용 함수
function applyTheme(theme) {
    const root = document.documentElement;
    
    const themes = {
        spring: {
            '--primary-gradient': 'linear-gradient(135deg, #a8e6cf 0%, #ffd3b6 100%)',
            '--primary-color': '#a8e6cf',
            '--secondary-color': '#ffd3b6',
            '--accent-color': '#ffaaa5',
            '--header-gradient': 'linear-gradient(135deg, #a8e6cf 0%, #ffd3b6 100%)',
            '--button-gradient': 'linear-gradient(135deg, #a8e6cf 0%, #ffd3b6 100%)',
            '--game-btn-gradient': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            '--email-btn-gradient': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            '--excel-btn-gradient': 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
            '--game-btn-shadow': 'rgba(245, 87, 108, 0.3)',
            '--email-btn-shadow': 'rgba(79, 172, 254, 0.3)',
            '--excel-btn-shadow': 'rgba(40, 167, 69, 0.3)',
            '--text-color': '#2d5016',
            '--bg-color': '#f0f8f4',
            '--card-bg': '#ffffff',
            '--border-color': '#a8e6cf'
        },
        summer: {
            '--primary-gradient': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            '--primary-color': '#4facfe',
            '--secondary-color': '#00f2fe',
            '--accent-color': '#43e97b',
            '--header-gradient': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            '--button-gradient': 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            '--game-btn-gradient': 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            '--email-btn-gradient': 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',
            '--excel-btn-gradient': 'linear-gradient(135deg, #0ba360 0%, #3cba92 100%)',
            '--game-btn-shadow': 'rgba(250, 112, 154, 0.3)',
            '--email-btn-shadow': 'rgba(48, 207, 208, 0.3)',
            '--excel-btn-shadow': 'rgba(11, 163, 96, 0.3)',
            '--text-color': '#0a3d62',
            '--bg-color': '#e8f4f8',
            '--card-bg': '#ffffff',
            '--border-color': '#4facfe'
        },
        autumn: {
            '--primary-gradient': 'linear-gradient(135deg, #ff9a56 0%, #ff6a88 100%)',
            '--primary-color': '#ff9a56',
            '--secondary-color': '#ff6a88',
            '--accent-color': '#ffd89b',
            '--header-gradient': 'linear-gradient(135deg, #ff9a56 0%, #ff6a88 100%)',
            '--button-gradient': 'linear-gradient(135deg, #ff9a56 0%, #ff6a88 100%)',
            '--game-btn-gradient': 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
            '--email-btn-gradient': 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            '--excel-btn-gradient': 'linear-gradient(135deg, #fad961 0%, #f76b1c 100%)',
            '--game-btn-shadow': 'rgba(255, 107, 107, 0.3)',
            '--email-btn-shadow': 'rgba(240, 147, 251, 0.3)',
            '--excel-btn-shadow': 'rgba(247, 107, 28, 0.3)',
            '--text-color': '#8b4513',
            '--bg-color': '#fff5e6',
            '--card-bg': '#ffffff',
            '--border-color': '#ff9a56'
        },
        winter: {
            '--primary-gradient': 'linear-gradient(135deg, #e0e0e0 0%, #b0b0b0 100%)',
            '--primary-color': '#e0e0e0',
            '--secondary-color': '#b0b0b0',
            '--accent-color': '#a8c8ec',
            '--header-gradient': 'linear-gradient(135deg, #e0e0e0 0%, #b0b0b0 100%)',
            '--button-gradient': 'linear-gradient(135deg, #e0e0e0 0%, #b0b0b0 100%)',
            '--game-btn-gradient': 'linear-gradient(135deg, #a8c8ec 0%, #5f72bd 100%)',
            '--email-btn-gradient': 'linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)',
            '--excel-btn-gradient': 'linear-gradient(135deg, #636e72 0%, #2d3436 100%)',
            '--game-btn-shadow': 'rgba(168, 200, 236, 0.3)',
            '--email-btn-shadow': 'rgba(116, 185, 255, 0.3)',
            '--excel-btn-shadow': 'rgba(99, 110, 114, 0.3)',
            '--text-color': '#2c3e50',
            '--bg-color': '#f5f5f5',
            '--card-bg': '#ffffff',
            '--border-color': '#e0e0e0'
        }
    };
    
    const themeColors = themes[theme] || themes.spring;
    
    Object.keys(themeColors).forEach(key => {
        root.style.setProperty(key, themeColors[key]);
    });
    
    // body에 테마 클래스 추가
    document.body.className = document.body.className.replace(/theme-\w+/g, '');
    document.body.classList.add(`theme-${theme}`);
}

// 테마 저장
function saveThemeHandler() {
    if (!db) {
        alert('데이터베이스가 초기화되지 않았습니다.');
        return;
    }
    
    const selectedTheme = themeSelect.value;
    
    try {
        const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
        stmt.run(['theme', selectedTheme]);
        stmt.free();
        
        saveDatabase();
        applyTheme(selectedTheme);
        alert('테마가 변경되었습니다!');
    } catch (error) {
        console.error('테마 저장 오류:', error);
        alert('테마 저장에 실패했습니다.');
    }
}

// TODO 수정 모달 열기
function openEditModal(id, text, dueDate) {
    editingTodoId = id;
    editTodoInput.value = text;
    editTodoDate.value = dueDate || '';
    editModal.classList.add('show');
    editTodoInput.focus();
}

// TODO 수정 모달 닫기
function closeEditModalHandler() {
    editModal.classList.remove('show');
    editingTodoId = null;
    editTodoInput.value = '';
    editTodoDate.value = '';
}

// TODO 수정 저장
function saveEdit() {
    if (!db || !editingTodoId) return;
    
    const newText = editTodoInput.value.trim();
    const newDueDate = editTodoDate.value || null;
    
    if (newText === '') {
        alert('할 일을 입력해주세요!');
        return;
    }
    
    try {
        const stmt = db.prepare("UPDATE todos SET text = ?, due_date = ? WHERE id = ?");
        stmt.run([newText, newDueDate, editingTodoId]);
        stmt.free();
        
        saveDatabase();
        loadData();
        closeEditModalHandler();
    } catch (error) {
        console.error('할 일 수정 오류:', error);
        alert('수정에 실패했습니다.');
    }
}

// 게임 모달 열기
function openGameModal() {
    gameModal.classList.add('show');
    // 테트리스 게임 초기화
    if (typeof initTetris === 'function') {
        setTimeout(() => {
            initTetris();
        }, 100);
    }
}

// 게임 모달 닫기
function closeGameModalHandler() {
    gameModal.classList.remove('show');
    // 테트리스 게임 정리
    if (typeof stopTetris === 'function') {
        stopTetris();
    }
}

// 이메일 모달 열기
function openEmailModal() {
    emailModal.classList.add('show');
    emailInput.value = '';
    senderEmailInput.value = '';
    emailSubjectInput.value = 'TODO 리스트';
    emailStatus.style.display = 'none';
    
    // 저장된 보내는 사람 이메일 로드
    if (db) {
        try {
            const senderResult = db.exec("SELECT value FROM settings WHERE key = 'sender_email'");
            if (senderResult.length > 0 && senderResult[0].values.length > 0) {
                senderEmailInput.value = senderResult[0].values[0][0];
            }
        } catch (error) {
            console.error('보내는 사람 이메일 로드 오류:', error);
        }
    }
    
    emailInput.focus();
}

// 이메일 모달 닫기
function closeEmailModalHandler() {
    emailModal.classList.remove('show');
    emailInput.value = '';
    senderEmailInput.value = '';
    emailSubjectInput.value = 'TODO 리스트';
    emailStatus.style.display = 'none';
    
    // 보내는 사람 이메일 저장
    if (senderEmailInput.value.trim() && db) {
        try {
            const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
            stmt.run(['sender_email', senderEmailInput.value.trim()]);
            stmt.free();
            saveDatabase();
        } catch (error) {
            console.error('보내는 사람 이메일 저장 오류:', error);
        }
    }
}

// Excel 파일을 Base64로 변환
function generateExcelBase64() {
    if (!db) {
        throw new Error('데이터베이스가 초기화되지 않았습니다.');
    }
    
    // SQLite에서 모든 TODO 데이터 가져오기
    const todosResult = db.exec("SELECT id, text, completed, created_at, due_date FROM todos ORDER BY id DESC");
    let todosData = [];
    
    if (todosResult.length > 0) {
        const rows = todosResult[0].values;
        todosData = rows.map(row => {
            const dueDate = row[4] ? new Date(row[4] + 'T00:00:00').toLocaleDateString('ko-KR') : '';
            return {
                '번호': row[0],
                '할 일': row[1],
                '완료 여부': row[2] === 1 ? '완료' : '미완료',
                '생성일시': row[3] || '',
                '마감일': dueDate
            };
        });
    }
    
    if (todosData.length === 0) {
        throw new Error('보낼 할 일이 없습니다.');
    }
    
    // Excel 워크북 생성
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(todosData);
    
    // 컬럼 너비 설정
    const colWidths = [
        { wch: 10 }, // 번호
        { wch: 40 }, // 할 일
        { wch: 12 }, // 완료 여부
        { wch: 20 }, // 생성일시
        { wch: 15 }  // 마감일
    ];
    ws['!cols'] = colWidths;
    
    // 워크시트를 워크북에 추가
    XLSX.utils.book_append_sheet(wb, ws, 'TODO 리스트');
    
    // Excel 파일을 Base64로 변환
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
    return wbout;
}

// Excel 파일 다운로드
function downloadExcelFile() {
    if (!db) {
        alert('데이터베이스가 초기화되지 않았습니다.');
        return;
    }
    
    try {
        // SQLite에서 모든 TODO 데이터 가져오기
        const todosResult = db.exec("SELECT id, text, completed, created_at, due_date FROM todos ORDER BY id DESC");
        let todosData = [];
        
        if (todosResult.length > 0) {
            const rows = todosResult[0].values;
            todosData = rows.map(row => {
                const dueDate = row[4] ? new Date(row[4] + 'T00:00:00').toLocaleDateString('ko-KR') : '';
                return {
                    '번호': row[0],
                    '할 일': row[1],
                    '완료 여부': row[2] === 1 ? '완료' : '미완료',
                    '생성일시': row[3] || '',
                    '마감일': dueDate
                };
            });
        }
        
        if (todosData.length === 0) {
            alert('저장할 할 일이 없습니다.');
            return;
        }
        
        // Excel 워크북 생성
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(todosData);
        
        // 컬럼 너비 설정
        const colWidths = [
            { wch: 10 }, // 번호
            { wch: 40 }, // 할 일
            { wch: 12 }, // 완료 여부
            { wch: 20 }, // 생성일시
            { wch: 15 }  // 마감일
        ];
        ws['!cols'] = colWidths;
        
        // 워크시트를 워크북에 추가
        XLSX.utils.book_append_sheet(wb, ws, 'TODO 리스트');
        
        // 파일명 생성 (현재 날짜 포함)
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const fileName = `TODO_리스트_${dateStr}.xlsx`;
        
        // Excel 파일 다운로드
        XLSX.writeFile(wb, fileName);
        
        alert(`Excel 파일이 다운로드되었습니다: ${fileName}`);
    } catch (error) {
        console.error('Excel 파일 생성 오류:', error);
        alert('Excel 파일 생성에 실패했습니다.');
    }
}

// 이메일 직접 전송
async function sendEmailDirectly() {
    const recipientEmail = emailInput.value.trim();
    const senderEmail = senderEmailInput.value.trim();
    const subject = emailSubjectInput.value.trim() || 'TODO 리스트';
    
    // 입력 검증
    if (recipientEmail === '') {
        showEmailStatus('받는 사람 이메일을 입력해주세요.', 'error');
        emailInput.focus();
        return;
    }
    
    if (senderEmail === '') {
        showEmailStatus('보내는 사람 이메일을 입력해주세요.', 'error');
        senderEmailInput.focus();
        return;
    }
    
    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
        showEmailStatus('올바른 받는 사람 이메일 주소를 입력해주세요.', 'error');
        emailInput.focus();
        return;
    }
    
    if (!emailRegex.test(senderEmail)) {
        showEmailStatus('올바른 보내는 사람 이메일 주소를 입력해주세요.', 'error');
        senderEmailInput.focus();
        return;
    }
    
    // EmailJS 설정 확인
    const emailjsConfig = getEmailjsConfig();
    if (!emailjsConfig.serviceId || !emailjsConfig.templateId || !emailjsConfig.publicKey) {
        showEmailStatus('EmailJS 설정이 필요합니다. 환경설정에서 설정해주세요.', 'error');
        setTimeout(() => {
            closeEmailModalHandler();
            openSettings();
        }, 2000);
        return;
    }
    
    try {
        showEmailStatus('이메일 전송 중...', 'loading');
        sendEmailBtn.disabled = true;
        
        // Excel 파일 생성 및 Base64 변환
        const excelBase64 = generateExcelBase64();
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const fileName = `TODO_리스트_${dateStr}.xlsx`;
        
        // TODO 리스트를 텍스트로 변환
        const todosResult = db.exec("SELECT id, text, completed, created_at, due_date FROM todos ORDER BY id DESC");
        let todosText = 'TODO 리스트\n\n';
        
        if (todosResult.length > 0) {
            const rows = todosResult[0].values;
            rows.forEach(row => {
                const completed = row[2] === 1 ? '완료' : '미완료';
                const dueDate = row[4] ? ` (마감일: ${row[4]})` : '';
                todosText += `${row[0]}. ${row[1]} - ${completed}${dueDate}\n`;
            });
        }
        
        // EmailJS 초기화 및 전송
        if (typeof emailjs !== 'undefined') {
            emailjs.init(emailjsConfig.publicKey);
            
            // 이메일 전송
            // 참고: EmailJS는 파일 첨부를 직접 지원하지 않으므로, 
            // 이메일 본문에 TODO 리스트를 포함하고 Excel 데이터를 Base64로 전송합니다.
            // EmailJS 템플릿에서 이 데이터를 사용하여 처리할 수 있습니다.
            const templateParams = {
                to_email: recipientEmail,
                from_email: senderEmail,
                reply_to: senderEmail,
                subject: subject,
                message: todosText,
                excel_file_name: fileName,
                excel_file_data: excelBase64
            };
            
            await emailjs.send(
                emailjsConfig.serviceId,
                emailjsConfig.templateId,
                templateParams
            );
            
            showEmailStatus('✅ 이메일이 성공적으로 전송되었습니다!', 'success');
            setTimeout(() => {
                closeEmailModalHandler();
            }, 2000);
        } else {
            throw new Error('EmailJS 라이브러리가 로드되지 않았습니다.');
        }
    } catch (error) {
        console.error('이메일 전송 오류:', error);
        showEmailStatus(`❌ 이메일 전송 실패: ${error.message || error.text || '알 수 없는 오류'}`, 'error');
    } finally {
        sendEmailBtn.disabled = false;
    }
}

// EmailJS 설정 가져오기
function getEmailjsConfig() {
    if (!db) return { serviceId: '', templateId: '', publicKey: '' };
    
    try {
        const serviceResult = db.exec("SELECT value FROM settings WHERE key = 'emailjs_service_id'");
        const templateResult = db.exec("SELECT value FROM settings WHERE key = 'emailjs_template_id'");
        const publicKeyResult = db.exec("SELECT value FROM settings WHERE key = 'emailjs_public_key'");
        
        return {
            serviceId: serviceResult.length > 0 && serviceResult[0].values.length > 0 ? serviceResult[0].values[0][0] : '',
            templateId: templateResult.length > 0 && templateResult[0].values.length > 0 ? templateResult[0].values[0][0] : '',
            publicKey: publicKeyResult.length > 0 && publicKeyResult[0].values.length > 0 ? publicKeyResult[0].values[0][0] : ''
        };
    } catch (error) {
        console.error('EmailJS 설정 로드 오류:', error);
        return { serviceId: '', templateId: '', publicKey: '' };
    }
}

// EmailJS 설정 저장
function saveEmailjsConfigHandler() {
    if (!db) {
        alert('데이터베이스가 초기화되지 않았습니다.');
        return;
    }
    
    const serviceId = emailjsServiceId.value.trim();
    const templateId = emailjsTemplateId.value.trim();
    const publicKey = emailjsPublicKey.value.trim();
    
    try {
        const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
        stmt.run(['emailjs_service_id', serviceId]);
        stmt.run(['emailjs_template_id', templateId]);
        stmt.run(['emailjs_public_key', publicKey]);
        stmt.free();
        
        saveDatabase();
        alert('EmailJS 설정이 저장되었습니다!');
    } catch (error) {
        console.error('EmailJS 설정 저장 오류:', error);
        alert('설정 저장에 실패했습니다.');
    }
}

// 이메일 상태 표시
function showEmailStatus(message, type) {
    if (emailStatus) {
        emailStatus.style.display = 'block';
        emailStatus.textContent = message;
        emailStatus.className = `email-status ${type}`;
    }
}

// 이벤트 리스너
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

// 검색 기능
searchInput.addEventListener('input', filterTodos);
clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    filterTodos();
});

// 일괄 삭제 기능
selectAllCheckbox.addEventListener('change', toggleSelectAll);
batchDeleteBtn.addEventListener('click', batchDelete);

// TODO 수정 기능
closeEditModal.addEventListener('click', closeEditModalHandler);
saveEditBtn.addEventListener('click', saveEdit);
editTodoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        saveEdit();
    }
});

// 게임 기능
gameBtn.addEventListener('click', openGameModal);
closeGameModal.addEventListener('click', closeGameModalHandler);

// 이메일 기능
emailBtn.addEventListener('click', openEmailModal);
closeEmailModal.addEventListener('click', closeEmailModalHandler);
sendEmailBtn.addEventListener('click', sendEmailDirectly);
emailInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendEmailDirectly();
    }
});
if (saveEmailjsConfig) {
    saveEmailjsConfig.addEventListener('click', saveEmailjsConfigHandler);
}

// Excel 저장 기능
if (excelBtn) {
    excelBtn.addEventListener('click', downloadExcelFile);
}

settingsBtn.addEventListener('click', openSettings);
closeModal.addEventListener('click', closeSettings);
saveAppName.addEventListener('click', saveAppNameHandler);
saveTheme.addEventListener('click', saveThemeHandler);

// 모달 외부 클릭 시 닫기
settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) {
        closeSettings();
    }
});

editModal.addEventListener('click', (e) => {
    if (e.target === editModal) {
        closeEditModalHandler();
    }
});

gameModal.addEventListener('click', (e) => {
    if (e.target === gameModal) {
        closeGameModalHandler();
    }
});

emailModal.addEventListener('click', (e) => {
    if (e.target === emailModal) {
        closeEmailModalHandler();
    }
});

// 초기화 실행
initSQLite();

