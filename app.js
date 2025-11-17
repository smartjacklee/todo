// DOM 요소
const todoInput = document.getElementById('todoInput');
const addBtn = document.getElementById('addBtn');
const todoList = document.getElementById('todoList');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeModal = document.getElementById('closeModal');
const settingsBackBtn = document.getElementById('settingsBackBtn');
const settingsTitle = document.getElementById('settingsTitle');
const settingsCategoryView = document.getElementById('settingsCategoryView');
const settingsGeneralView = document.getElementById('settingsGeneralView');
const settingsEmailView = document.getElementById('settingsEmailView');
const appNameInput = document.getElementById('appNameInput');
const saveAppName = document.getElementById('saveAppName');
const logoContainer = document.querySelector('.logo-container');
const searchInput = document.getElementById('searchInput');
const clearSearch = document.getElementById('clearSearch');
const statusFilter = document.getElementById('statusFilter');
const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const batchDeleteBtn = document.getElementById('batchDeleteBtn');
const gameBtn = document.getElementById('gameBtn');
const editModal = document.getElementById('editModal');
const closeEditModal = document.getElementById('closeEditModal');
const editTodoInput = document.getElementById('editTodoInput');
const editTodoCompleted = document.getElementById('editTodoCompleted');
const saveEditBtn = document.getElementById('saveEditBtn');
const gameModal = document.getElementById('gameModal');
const closeGameModal = document.getElementById('closeGameModal');
const emailBtn = document.getElementById('emailBtn');
const emailModal = document.getElementById('emailModal');
const closeEmailModal = document.getElementById('closeEmailModal');
const emailInput = document.getElementById('emailInput');
const sendEmailBtn = document.getElementById('sendEmailBtn');
const excelBtn = document.getElementById('excelBtn');
const statsBtn = document.getElementById('statsBtn');
const statsModal = document.getElementById('statsModal');
const closeStatsModal = document.getElementById('closeStatsModal');
const statsChart = document.getElementById('statsChart');
const prevDateBtn = document.getElementById('prevDateBtn');
const nextDateBtn = document.getElementById('nextDateBtn');
const statsDateRange = document.getElementById('statsDateRange');
const statsDatePicker = document.getElementById('statsDatePicker');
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

// 백엔드 API 설정
const API_BASE_URL = 'http://localhost:3000/api';

// 초기화
let db = null;
let SQL = null; // SQL.js 객체 (설정 저장용으로만 사용)
let todos = [];
let filteredTodos = []; // 검색 및 상태 필터링된 할 일 목록
let selectedTodoIds = new Set(); // 선택된 할 일 ID들
let editingTodoId = null; // 수정 중인 할 일 ID
let appName = 'LALA';
let currentPage = 1; // 현재 페이지
const itemsPerPage = 5; // 페이지당 항목 수
let statusFilterValue = 'all'; // 상태 필터 값 (all, completed, incomplete)
let statsSelectedDate = null; // 통계에서 선택한 날짜 (YYYY-MM-DD 형식)

// API 호출 함수들
async function apiRequest(url, options = {}) {
    const fullUrl = `${API_BASE_URL}${url}`;
    
    try {
        console.log(`[API 요청] ${options.method || 'GET'} ${fullUrl}`, options.body ? JSON.parse(options.body) : '');
        
        const response = await fetch(fullUrl, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        console.log(`[API 응답] ${response.status} ${response.statusText}`);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.message || `HTTP error! status: ${response.status}`;
            console.error('[API 오류]', errorMessage, errorData);
            throw new Error(errorMessage);
        }
        
        const data = await response.json();
        console.log('[API 성공]', data);
        return data;
    } catch (error) {
        // 네트워크 오류인지 확인
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            console.error('[네트워크 오류]', error);
            throw new Error(`백엔드 서버에 연결할 수 없습니다. 서버가 실행 중인지 확인해주세요.\nURL: ${fullUrl}\n오류: ${error.message}`);
        }
        
        console.error('[API 요청 오류]', {
            url: fullUrl,
            method: options.method || 'GET',
            error: error.message,
            stack: error.stack
        });
        throw error;
    }
}

// 서버 연결 확인
async function checkServerConnection() {
    try {
        const response = await fetch(`${API_BASE_URL.replace('/api', '')}/health`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log('✅ 서버 연결 확인:', data);
            return true;
        } else {
            console.warn('⚠️ 서버 응답 오류:', response.status);
            return false;
        }
    } catch (error) {
        console.error('❌ 서버 연결 실패:', error);
        return false;
    }
}

// 초기화
async function initApp() {
    try {
        // 설정은 localStorage에서 로드 (SQL.js는 설정 저장용으로만 사용)
        const savedAppName = localStorage.getItem(STORAGE_KEY_APP_NAME);
        if (savedAppName) {
            appName = savedAppName;
            updateAppName();
        }
        
        // 테마 로드
        const savedTheme = localStorage.getItem(STORAGE_KEY_THEME);
        if (savedTheme) {
            applyTheme(savedTheme);
        } else {
            applyTheme('spring');
        }
        
        // 서버 연결 확인
        console.log('🔍 백엔드 서버 연결 확인 중...');
        const serverConnected = await checkServerConnection();
        
        if (!serverConnected) {
            console.warn('⚠️ 백엔드 서버에 연결할 수 없습니다.');
            console.warn('💡 다음을 확인해주세요:');
            console.warn('   1. 백엔드 서버가 실행 중인지 확인 (npm start)');
            console.warn('   2. 서버 URL이 올바른지 확인:', API_BASE_URL);
            console.warn('   3. CORS 설정이 올바른지 확인');
            
            // 사용자에게 경고 표시 (앱은 계속 실행되지만 데이터 로드는 실패)
            const shouldContinue = confirm(
                '백엔드 서버에 연결할 수 없습니다.\n\n' +
                '서버가 실행 중인지 확인해주세요:\n' +
                '1. backend 폴더로 이동\n' +
                '2. npm start 실행\n\n' +
                '계속하시겠습니까? (데이터는 로드되지 않습니다)'
            );
            
            if (!shouldContinue) {
                return;
            }
        }
        
        // 기존 데이터 로드 (백엔드에서)
        await loadData();
        
        console.log('✅ 앱 초기화 완료');
    } catch (error) {
        console.error('❌ 앱 초기화 오류:', error);
        alert('앱 초기화에 실패했습니다.\n\n오류: ' + error.message + '\n\n백엔드 서버가 실행 중인지 확인해주세요.');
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

// 날짜 형식 정규화 함수
function normalizeDate(dateValue) {
    if (!dateValue) return null;
    
    // 이미 문자열 형식인 경우 (YYYY-MM-DD)
    if (typeof dateValue === 'string') {
        // Date 객체로 변환된 경우 (ISO 문자열)
        if (dateValue.includes('T')) {
            return dateValue.split('T')[0];
        }
        // 이미 YYYY-MM-DD 형식인 경우
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
            return dateValue;
        }
    }
    
    // Date 객체인 경우
    if (dateValue instanceof Date) {
        const year = dateValue.getFullYear();
        const month = String(dateValue.getMonth() + 1).padStart(2, '0');
        const day = String(dateValue.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }
    
    return null;
}

// 날짜 포맷팅 함수 (화면 표시용)
function formatDateForDisplay(dateString) {
    if (!dateString) return '';
    
    try {
        // YYYY-MM-DD 형식의 문자열을 Date 객체로 변환
        const dateObj = new Date(dateString + 'T00:00:00');
        
        // 유효한 날짜인지 확인
        if (isNaN(dateObj.getTime())) {
            console.warn('유효하지 않은 날짜:', dateString);
            return '';
        }
        
        const year = dateObj.getFullYear();
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const day = String(dateObj.getDate()).padStart(2, '0');
        
        return `${year}.${month}.${day}`;
    } catch (error) {
        console.error('날짜 포맷팅 오류:', error, dateString);
        return '';
    }
}

// 날짜시간 포맷팅 함수 (등록날짜/처리날짜용)
function formatDateTimeForDisplay(dateTimeString) {
    if (!dateTimeString) return '';
    
    try {
        // DATETIME 형식: YYYY-MM-DD HH:MM:SS 또는 ISO 형식
        let dateTime;
        if (dateTimeString.includes('T')) {
            // ISO 형식: YYYY-MM-DDTHH:MM:SS
            dateTime = new Date(dateTimeString);
        } else {
            // DATETIME 형식: YYYY-MM-DD HH:MM:SS
            dateTime = new Date(dateTimeString.replace(' ', 'T'));
        }
        
        if (isNaN(dateTime.getTime())) {
            return '';
        }
        
        const year = dateTime.getFullYear();
        const month = String(dateTime.getMonth() + 1).padStart(2, '0');
        const day = String(dateTime.getDate()).padStart(2, '0');
        const hours = String(dateTime.getHours()).padStart(2, '0');
        const minutes = String(dateTime.getMinutes()).padStart(2, '0');
        
        return `${year}.${month}.${day} ${hours}:${minutes}`;
    } catch (error) {
        console.error('날짜시간 포맷팅 오류:', error, dateTimeString);
        return '';
    }
}

// 백엔드 API에서 데이터 로드
async function loadData() {
    try {
        console.log('📥 데이터 로드 시작...');
        const response = await apiRequest('/todos');
        
        if (response.success && response.data) {
            todos = response.data.map(todo => ({
                id: todo.id,
                text: todo.text,
                completed: todo.completed === 1 || todo.completed === true,
                dueDate: normalizeDate(todo.due_date),
                created_at: todo.created_at || null,
                completed_at: todo.completed_at || null
            }));
            console.log(`✅ ${todos.length}개의 할 일을 로드했습니다.`);
        } else {
            todos = [];
            console.log('ℹ️ 할 일이 없습니다.');
        }
        
        filteredTodos = [...todos];
        renderTodos();
    } catch (error) {
        console.error('❌ 데이터 로드 오류:', error);
        todos = [];
        filteredTodos = [];
        
        // 빈 상태 메시지 표시
        todoList.innerHTML = '<div class="empty-message">⚠️ 서버에 연결할 수 없습니다.<br>백엔드 서버가 실행 중인지 확인해주세요.</div>';
        
        // 에러를 다시 throw하지 않고 빈 배열로 처리
        // 사용자가 수동으로 다시 시도할 수 있도록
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
async function addTodo() {
    const text = todoInput.value.trim();
    // 날짜 입력값을 그대로 사용 (YYYY-MM-DD 형식, 타임존 문제 방지)
    // todoDate.value는 이미 YYYY-MM-DD 형식의 문자열이므로 Date 객체로 변환하지 않고 그대로 사용
    let dueDate = todoDate.value || null;
    
    // 날짜가 있으면 YYYY-MM-DD 형식인지 확인하고 그대로 사용 (타임존 문제 방지)
    if (dueDate) {
        // YYYY-MM-DD 형식 검증
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
            // 형식이 맞지 않으면 정규화 시도
            dueDate = normalizeDate(dueDate);
        }
        // 형식이 맞으면 그대로 사용 (Date 객체로 변환하지 않음)
    }
    
    if (text === '') {
        alert('할 일을 입력해주세요!');
        return;
    }
    
    try {
        console.log('할 일 추가 - 마감일:', dueDate);
        await apiRequest('/todos', {
            method: 'POST',
            body: JSON.stringify({
                text: text,
                dueDate: dueDate
            })
        });
        
        // 데이터 다시 로드
        await loadData();
        // 새 항목 추가 후 첫 페이지로 이동
        currentPage = 1;
        todoInput.value = '';
        todoDate.value = '';
        todoInput.focus();
    } catch (error) {
        console.error('할 일 추가 오류:', error);
        alert('할 일 추가에 실패했습니다: ' + error.message);
    }
}

// 검색 및 상태 필터링
function filterTodos() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const statusFilter = statusFilterValue; // all, completed, incomplete
    
    // 먼저 상태 필터 적용
    let statusFiltered = todos;
    if (statusFilter === 'completed') {
        statusFiltered = todos.filter(todo => todo.completed);
    } else if (statusFilter === 'incomplete') {
        statusFiltered = todos.filter(todo => !todo.completed);
    }
    
    // 검색어 필터 적용
    if (searchTerm === '') {
        filteredTodos = statusFiltered;
    } else {
        filteredTodos = statusFiltered.filter(todo => 
            todo.text.toLowerCase().includes(searchTerm)
        );
    }
    
    // 필터 변경 시 첫 페이지로 이동
    currentPage = 1;
    renderTodos();
}

// 상태 필터 변경
function onStatusFilterChange() {
    statusFilterValue = statusFilter.value;
    filterTodos();
}

// 페이지네이션 계산
function getPaginationInfo() {
    // 필터링된 목록 사용 (검색어 또는 상태 필터가 적용된 경우)
    const hasFilter = searchInput.value.trim() !== '' || statusFilterValue !== 'all';
    const todosToRender = hasFilter ? filteredTodos : todos;
    const totalItems = todosToRender.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentPageItems = todosToRender.slice(startIndex, endIndex);
    
    return {
        totalItems,
        totalPages,
        currentPageItems,
        todosToRender
    };
}

// 페이지 변경
function changePage(page) {
    const { totalPages } = getPaginationInfo();
    
    if (page < 1 || page > totalPages) {
        return;
    }
    
    currentPage = page;
    renderTodos();
}

// 페이지네이션 UI 렌더링
function renderPagination() {
    const paginationContainer = document.getElementById('pagination');
    if (!paginationContainer) return;
    
    const { totalItems, totalPages } = getPaginationInfo();
    
    // 항목이 5개 이하면 페이지네이션 숨김
    if (totalItems <= itemsPerPage) {
        paginationContainer.innerHTML = '';
        return;
    }
    
    let paginationHTML = '<div class="pagination-controls">';
    
    // 이전 페이지 버튼
    paginationHTML += `<button class="pagination-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="changePage(${currentPage - 1})">◀ 이전</button>`;
    
    // 페이지 번호 버튼들
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
        paginationHTML += `<button class="pagination-btn" onclick="changePage(1)">1</button>`;
        if (startPage > 2) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            paginationHTML += `<span class="pagination-ellipsis">...</span>`;
        }
        paginationHTML += `<button class="pagination-btn" onclick="changePage(${totalPages})">${totalPages}</button>`;
    }
    
    // 다음 페이지 버튼
    paginationHTML += `<button class="pagination-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="changePage(${currentPage + 1})">다음 ▶</button>`;
    
    paginationHTML += '</div>';
    
    // 페이지 정보 표시
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);
    paginationHTML += `<div class="pagination-info">${startItem}-${endItem} / 총 ${totalItems}개</div>`;
    
    // 페이지 직접 이동 입력 필드
    paginationHTML += '<div class="pagination-jump">';
    paginationHTML += '<label for="pageJumpInput">페이지 이동:</label>';
    paginationHTML += `<input type="number" id="pageJumpInput" class="page-jump-input" min="1" max="${totalPages}" value="${currentPage}">`;
    paginationHTML += `<button class="page-jump-btn" onclick="jumpToPage()">이동</button>`;
    paginationHTML += '</div>';
    
    paginationContainer.innerHTML = paginationHTML;
    
    // Enter 키로 이동할 수 있도록 이벤트 리스너 추가
    const pageJumpInput = document.getElementById('pageJumpInput');
    if (pageJumpInput) {
        pageJumpInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                jumpToPage();
            }
        });
    }
}

// 페이지 직접 이동 함수
function jumpToPage() {
    const pageJumpInput = document.getElementById('pageJumpInput');
    if (!pageJumpInput) return;
    
    const targetPage = parseInt(pageJumpInput.value);
    const { totalPages } = getPaginationInfo();
    
    if (isNaN(targetPage) || targetPage < 1 || targetPage > totalPages) {
        alert(`1부터 ${totalPages} 사이의 숫자를 입력해주세요.`);
        pageJumpInput.value = currentPage;
        return;
    }
    
    changePage(targetPage);
}

// 할 일 렌더링
function renderTodos() {
    todoList.innerHTML = '';
    
    const { totalItems, currentPageItems, todosToRender } = getPaginationInfo();
    
    if (totalItems === 0) {
        let message = '할 일이 없습니다. 새로운 할 일을 추가해보세요! ✨';
        const hasSearchTerm = searchInput.value.trim() !== '';
        const hasStatusFilter = statusFilterValue !== 'all';
        
        if (hasSearchTerm && hasStatusFilter) {
            message = '검색 및 필터 조건에 맞는 할 일이 없습니다.';
        } else if (hasSearchTerm) {
            message = '검색 결과가 없습니다.';
        } else if (hasStatusFilter) {
            message = statusFilterValue === 'completed' 
                ? '완료된 할 일이 없습니다.' 
                : '미완료된 할 일이 없습니다.';
        }
        
        todoList.innerHTML = `<div class="empty-message">${message}</div>`;
        updateBatchDeleteButton();
        renderPagination();
        return;
    }
    
    // 현재 페이지의 항목만 렌더링
    currentPageItems.forEach(todo => {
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
        
        // 날짜 정보 컨테이너
        const dateInfoContainer = document.createElement('div');
        dateInfoContainer.className = 'todo-date-info';
        
        // 등록날짜 표시
        if (todo.created_at) {
            const createdDate = formatDateTimeForDisplay(todo.created_at);
            if (createdDate) {
                const createdDateDisplay = document.createElement('span');
                createdDateDisplay.className = 'todo-created-date';
                createdDateDisplay.textContent = `📝 등록: ${createdDate}`;
                dateInfoContainer.appendChild(createdDateDisplay);
            }
        }
        
        // 처리날짜 표시 (완료된 경우만)
        if (todo.completed && todo.completed_at) {
            const completedDate = formatDateTimeForDisplay(todo.completed_at);
            if (completedDate) {
                const completedDateDisplay = document.createElement('span');
                completedDateDisplay.className = 'todo-completed-date';
                completedDateDisplay.textContent = `✅ 처리: ${completedDate}`;
                dateInfoContainer.appendChild(completedDateDisplay);
            }
        }
        
        // 마감일 표시
        if (todo.dueDate) {
            const formattedDate = formatDateForDisplay(todo.dueDate);
            
            if (formattedDate) {
                const todoDateDisplay = document.createElement('span');
                todoDateDisplay.className = 'todo-date';
                todoDateDisplay.textContent = `📅 마감: ${formattedDate}`;
                
                // 오늘 날짜와 비교하여 스타일 적용
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                
                try {
                    const dueDateObj = new Date(todo.dueDate + 'T00:00:00');
                    
                    if (!isNaN(dueDateObj.getTime())) {
                        if (dueDateObj < today && !todo.completed) {
                            todoDateDisplay.classList.add('overdue');
                        } else if (dueDateObj.getTime() === today.getTime()) {
                            todoDateDisplay.classList.add('today');
                        }
                    }
                } catch (error) {
                    console.warn('날짜 비교 오류:', error, todo.dueDate);
                }
                
                dateInfoContainer.appendChild(todoDateDisplay);
            }
        }
        
        if (dateInfoContainer.children.length > 0) {
            todoTextContainer.appendChild(dateInfoContainer);
        }
        
        const editBtn = document.createElement('button');
        editBtn.className = 'edit-btn';
        editBtn.textContent = '수정';
        editBtn.addEventListener('click', () => openEditModal(todo.id, todo.text, todo.dueDate, todo.completed));
        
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
    renderPagination();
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
    const { currentPageItems } = getPaginationInfo();
    
    if (currentPageItems.length === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
        return;
    }
    
    // 현재 페이지의 항목 중 선택된 개수
    const selectedCount = currentPageItems.filter(todo => selectedTodoIds.has(todo.id)).length;
    
    if (selectedCount === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.indeterminate = false;
    } else if (selectedCount === currentPageItems.length) {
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

// 전체 선택/해제 (현재 페이지만)
function toggleSelectAll() {
    const { currentPageItems } = getPaginationInfo();
    const allSelected = currentPageItems.every(todo => selectedTodoIds.has(todo.id));
    
    if (allSelected) {
        // 현재 페이지의 모든 항목 해제
        currentPageItems.forEach(todo => selectedTodoIds.delete(todo.id));
    } else {
        // 현재 페이지의 모든 항목 선택
        currentPageItems.forEach(todo => selectedTodoIds.add(todo.id));
    }
    
    renderTodos();
}

// 일괄 삭제
async function batchDelete() {
    if (selectedTodoIds.size === 0) {
        alert('삭제할 항목을 선택해주세요.');
        return;
    }
    
    if (!confirm(`선택한 ${selectedTodoIds.size}개의 항목을 삭제하시겠습니까?`)) {
        return;
    }
    
    try {
        const ids = Array.from(selectedTodoIds);
        await apiRequest('/todos/batch/delete', {
            method: 'DELETE',
            body: JSON.stringify({ ids: ids })
        });
        
        selectedTodoIds.clear();
        await loadData();
        
        // 삭제 후 현재 페이지에 항목이 없으면 이전 페이지로 이동
        const { totalPages, totalItems } = getPaginationInfo();
        if (currentPage > totalPages && totalPages > 0) {
            currentPage = totalPages;
            renderTodos();
        }
    } catch (error) {
        console.error('일괄 삭제 오류:', error);
        alert('삭제에 실패했습니다: ' + error.message);
    }
}

// 할 일 토글 (완료/미완료)
async function toggleTodo(id) {
    try {
        await apiRequest(`/todos/${id}/toggle`, {
            method: 'PATCH'
        });
        
        // 데이터 다시 로드
        await loadData();
    } catch (error) {
        console.error('할 일 토글 오류:', error);
        alert('상태 변경에 실패했습니다: ' + error.message);
    }
}

// 할 일 삭제
async function deleteTodo(id) {
    if (confirm('정말 삭제하시겠습니까?')) {
        try {
            await apiRequest(`/todos/${id}`, {
                method: 'DELETE'
            });
            
            // 선택 상태에서도 제거
            selectedTodoIds.delete(id);
            
            // 데이터 다시 로드
            await loadData();
            
            // 삭제 후 현재 페이지에 항목이 없으면 이전 페이지로 이동
            const { totalPages } = getPaginationInfo();
            if (currentPage > totalPages && totalPages > 0) {
                currentPage = totalPages;
                renderTodos();
            }
        } catch (error) {
            console.error('할 일 삭제 오류:', error);
            alert('삭제에 실패했습니다: ' + error.message);
        }
    }
}

// 환경설정 모달 열기
function openSettings() {
    // 카테고리 화면으로 초기화
    showSettingsCategory();
    
    // 설정 값 미리 로드
    if (appNameInput) appNameInput.value = appName;
    
    // 현재 테마 로드
    const savedTheme = localStorage.getItem(STORAGE_KEY_THEME);
    if (themeSelect) {
        if (savedTheme) {
            themeSelect.value = savedTheme;
        } else {
            themeSelect.value = 'spring';
        }
    }
    
    // EmailJS 설정 로드
    const emailjsConfig = getEmailjsConfig();
    if (emailjsServiceId) emailjsServiceId.value = emailjsConfig.serviceId;
    if (emailjsTemplateId) emailjsTemplateId.value = emailjsConfig.templateId;
    if (emailjsPublicKey) emailjsPublicKey.value = emailjsConfig.publicKey;
    
    settingsModal.classList.add('show');
}

// 환경설정 모달 닫기
function closeSettings() {
    // 카테고리 화면으로 돌아가기
    showSettingsCategory();
    settingsModal.classList.remove('show');
}

// 카테고리 화면 표시
function showSettingsCategory() {
    if (settingsCategoryView) settingsCategoryView.style.display = 'block';
    if (settingsGeneralView) settingsGeneralView.style.display = 'none';
    if (settingsEmailView) settingsEmailView.style.display = 'none';
    if (settingsBackBtn) settingsBackBtn.style.display = 'none';
    if (settingsTitle) settingsTitle.textContent = '환경설정';
}

// 일반 설정 화면 표시
function showSettingsGeneral() {
    if (settingsCategoryView) settingsCategoryView.style.display = 'none';
    if (settingsGeneralView) settingsGeneralView.style.display = 'block';
    if (settingsEmailView) settingsEmailView.style.display = 'none';
    if (settingsBackBtn) settingsBackBtn.style.display = 'block';
    if (settingsTitle) settingsTitle.textContent = '일반 설정';
}

// 이메일 설정 화면 표시
function showSettingsEmail() {
    if (settingsCategoryView) settingsCategoryView.style.display = 'none';
    if (settingsGeneralView) settingsGeneralView.style.display = 'none';
    if (settingsEmailView) settingsEmailView.style.display = 'block';
    if (settingsBackBtn) settingsBackBtn.style.display = 'block';
    if (settingsTitle) settingsTitle.textContent = '이메일 설정';
}

// 앱 이름 저장
function saveAppNameHandler() {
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
        // localStorage에 저장
        localStorage.setItem(STORAGE_KEY_APP_NAME, newName);
        appName = newName;
        updateAppName();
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
    const selectedTheme = themeSelect.value;
    
    try {
        // localStorage에 저장
        localStorage.setItem(STORAGE_KEY_THEME, selectedTheme);
        applyTheme(selectedTheme);
        alert('테마가 변경되었습니다!');
    } catch (error) {
        console.error('테마 저장 오류:', error);
        alert('테마 저장에 실패했습니다.');
    }
}

// TODO 수정 모달 열기
function openEditModal(id, text, dueDate, completed) {
    editingTodoId = id;
    editTodoInput.value = text;
    editTodoDate.value = dueDate || '';
    editTodoCompleted.checked = completed || false;
    editModal.classList.add('show');
    editTodoInput.focus();
}

// TODO 수정 모달 닫기
function closeEditModalHandler() {
    editModal.classList.remove('show');
    editingTodoId = null;
    editTodoInput.value = '';
    editTodoDate.value = '';
    editTodoCompleted.checked = false;
}

// TODO 수정 저장
async function saveEdit() {
    if (!editingTodoId) return;
    
    const newText = editTodoInput.value.trim();
    // 날짜 입력값을 그대로 사용 (YYYY-MM-DD 형식, 타임존 문제 방지)
    let newDueDate = editTodoDate.value || null;
    
    // 날짜가 있으면 YYYY-MM-DD 형식인지 확인하고 그대로 사용 (타임존 문제 방지)
    if (newDueDate) {
        // YYYY-MM-DD 형식 검증
        if (!/^\d{4}-\d{2}-\d{2}$/.test(newDueDate)) {
            // 형식이 맞지 않으면 정규화 시도
            newDueDate = normalizeDate(newDueDate);
        }
        // 형식이 맞으면 그대로 사용 (Date 객체로 변환하지 않음)
    }
    
    if (newText === '') {
        alert('할 일을 입력해주세요!');
        return;
    }
    
    try {
        const newCompleted = editTodoCompleted.checked;
        
        // 현재 할 일의 완료 상태 확인
        const currentTodo = todos.find(t => t.id === editingTodoId);
        const currentCompleted = currentTodo ? currentTodo.completed : false;
        
        console.log('할 일 수정 - 마감일:', newDueDate);
        // 텍스트와 날짜 수정
        await apiRequest(`/todos/${editingTodoId}`, {
            method: 'PUT',
            body: JSON.stringify({
                text: newText,
                dueDate: newDueDate
            })
        });
        
        // 완료 상태가 변경된 경우 토글
        if (currentCompleted !== newCompleted) {
            await apiRequest(`/todos/${editingTodoId}/toggle`, {
                method: 'PATCH'
            });
        }
        
        await loadData();
        closeEditModalHandler();
    } catch (error) {
        console.error('할 일 수정 오류:', error);
        alert('수정에 실패했습니다: ' + error.message);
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

// 특정 날짜의 통계 데이터 수집
function collectStatsDataForDate(targetDate) {
    // targetDate는 YYYY-MM-DD 형식
    let completed = 0;
    let incomplete = 0;
    
    todos.forEach(todo => {
        // created_at 날짜를 기준으로 통계 수집
        let dateKey = '';
        
        if (todo.created_at) {
            // created_at이 문자열인 경우
            if (typeof todo.created_at === 'string') {
                dateKey = todo.created_at.split('T')[0];
            } else {
                // Date 객체인 경우
                const date = new Date(todo.created_at);
                dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
            }
        } else {
            // created_at이 없으면 오늘 날짜 사용
            const today = new Date();
            dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        }
        
        // 선택한 날짜와 일치하는 경우만 카운트
        if (dateKey === targetDate) {
            if (todo.completed) {
                completed++;
            } else {
                incomplete++;
            }
        }
    });
    
    return { completed, incomplete };
}

// 통계 차트 렌더링 (하루 단위)
let statsChartInstance = null;

function renderStatsChart() {
    try {
        // 선택한 날짜가 없으면 오늘 날짜 사용
        if (!statsSelectedDate) {
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            statsSelectedDate = `${year}-${month}-${day}`;
            if (statsDatePicker) {
                statsDatePicker.value = statsSelectedDate;
            }
        }
        
        const statsData = collectStatsDataForDate(statsSelectedDate);
        
        const container = document.getElementById('statsContainer');
        if (!container) {
            console.error('statsContainer를 찾을 수 없습니다.');
            return;
        }
        
        const chartElement = document.getElementById('statsChart');
        if (!chartElement) {
            console.error('statsChart를 찾을 수 없습니다.');
            container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">차트 요소를 찾을 수 없습니다.</div>';
            return;
        }
        
        const ctx = chartElement.getContext('2d');
        if (!ctx) {
            console.error('Canvas context를 가져올 수 없습니다.');
            return;
        }
        
        // 기존 차트가 있으면 제거
        if (statsChartInstance) {
            statsChartInstance.destroy();
            statsChartInstance = null;
        }
        
        // Chart.js가 로드되었는지 확인
        if (typeof Chart === 'undefined') {
            console.error('Chart.js가 로드되지 않았습니다.');
            container.innerHTML = '<div style="text-align: center; padding: 40px; color: #999;">차트 라이브러리를 로드할 수 없습니다.</div>';
            return;
        }
        
        // 날짜 포맷팅 (YYYY.MM.DD)
        const [year, month, day] = statsSelectedDate.split('-');
        const formattedDate = `${year}.${month}.${day}`;
        
        statsChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['완료', '미완료'],
                datasets: [
                    {
                        label: '할 일 개수',
                        data: [statsData.completed, statsData.incomplete],
                        backgroundColor: [
                            'rgba(40, 167, 69, 0.7)',
                            'rgba(220, 53, 69, 0.7)'
                        ],
                        borderColor: [
                            'rgba(40, 167, 69, 1)',
                            'rgba(220, 53, 69, 1)'
                        ],
                        borderWidth: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: `${formattedDate} 할 일 통계`
                    }
                }
            }
        });
    } catch (error) {
        console.error('차트 렌더링 오류:', error);
        const container = document.getElementById('statsContainer');
        if (container) {
            container.innerHTML = `<div style="text-align: center; padding: 40px; color: #999;">차트 렌더링 오류: ${error.message}</div>`;
        }
    }
}

// 통계 날짜 이전 이동 (하루 전)
function moveStatsDatePrev() {
    if (!statsSelectedDate) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        statsSelectedDate = `${year}-${month}-${day}`;
    }
    
    const currentDate = new Date(statsSelectedDate + 'T00:00:00');
    currentDate.setDate(currentDate.getDate() - 1);
    
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    statsSelectedDate = `${year}-${month}-${day}`;
    
    if (statsDatePicker) {
        statsDatePicker.value = statsSelectedDate;
    }
    
    renderStatsChart();
}

// 통계 날짜 다음 이동 (하루 후)
function moveStatsDateNext() {
    if (!statsSelectedDate) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        statsSelectedDate = `${year}-${month}-${day}`;
    }
    
    const currentDate = new Date(statsSelectedDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // 오늘 이후로는 이동 불가
    if (currentDate >= today) {
        return;
    }
    
    currentDate.setDate(currentDate.getDate() + 1);
    
    // 오늘을 넘어가면 오늘로 설정
    if (currentDate > today) {
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        statsSelectedDate = `${year}-${month}-${day}`;
    } else {
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const day = String(currentDate.getDate()).padStart(2, '0');
        statsSelectedDate = `${year}-${month}-${day}`;
    }
    
    if (statsDatePicker) {
        statsDatePicker.value = statsSelectedDate;
    }
    
    renderStatsChart();
}

// 통계 날짜 선택 변경
function onStatsDateChange() {
    if (statsDatePicker && statsDatePicker.value) {
        statsSelectedDate = statsDatePicker.value;
        renderStatsChart();
    }
}

// 통계 모달 열기
function openStatsModal() {
    try {
        if (!statsModal) {
            console.error('statsModal을 찾을 수 없습니다.');
            alert('통계 모달을 찾을 수 없습니다.');
            return;
        }
        
        // 오늘 날짜로 초기화
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        statsSelectedDate = `${year}-${month}-${day}`;
        
        if (statsDatePicker) {
            statsDatePicker.value = statsSelectedDate;
        }
        
        console.log('통계 모달 열기 시도...');
        statsModal.classList.add('show');
        console.log('통계 모달 클래스 추가 완료');
        
        // 차트 렌더링 (모달이 완전히 표시된 후)
        setTimeout(() => {
            console.log('차트 렌더링 시작...');
            renderStatsChart();
        }, 200);
    } catch (error) {
        console.error('통계 모달 열기 오류:', error);
        alert('통계 모달을 열 수 없습니다: ' + error.message);
    }
}

// 통계 모달 닫기
function closeStatsModalHandler() {
    statsModal.classList.remove('show');
    // 차트 정리
    if (statsChartInstance) {
        statsChartInstance.destroy();
        statsChartInstance = null;
    }
    // 날짜 초기화
    statsSelectedDate = null;
}

// 이메일 모달 열기
function openEmailModal() {
    emailModal.classList.add('show');
    emailInput.value = '';
    senderEmailInput.value = '';
    emailSubjectInput.value = 'TODO 리스트';
    emailStatus.style.display = 'none';
    
    // 저장된 보내는 사람 이메일 로드
    try {
        const savedSenderEmail = localStorage.getItem('sender_email');
        if (savedSenderEmail) {
            senderEmailInput.value = savedSenderEmail;
        }
    } catch (error) {
        console.error('보내는 사람 이메일 로드 오류:', error);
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
    if (senderEmailInput.value.trim()) {
        try {
            localStorage.setItem('sender_email', senderEmailInput.value.trim());
        } catch (error) {
            console.error('보내는 사람 이메일 저장 오류:', error);
        }
    }
}

// Excel 파일을 Base64로 변환
function generateExcelBase64() {
    if (todos.length === 0) {
        throw new Error('보낼 할 일이 없습니다.');
    }
    
    // todos 배열에서 Excel 데이터 생성
    const todosData = todos.map(todo => {
        const dueDate = todo.dueDate ? formatDateForDisplay(todo.dueDate) : '';
        return {
            '번호': todo.id,
            '할 일': todo.text,
            '완료 여부': todo.completed ? '완료' : '미완료',
            '마감일': dueDate
        };
    });
    
    // Excel 워크북 생성
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(todosData);
    
    // 컬럼 너비 설정
    const colWidths = [
        { wch: 10 }, // 번호
        { wch: 40 }, // 할 일
        { wch: 12 }, // 완료 여부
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
    try {
        if (todos.length === 0) {
            alert('저장할 할 일이 없습니다.');
            return;
        }
        
        // todos 배열에서 Excel 데이터 생성
        const todosData = todos.map(todo => {
            const dueDate = todo.dueDate ? formatDateForDisplay(todo.dueDate) : '';
            return {
                '번호': todo.id,
                '할 일': todo.text,
                '완료 여부': todo.completed ? '완료' : '미완료',
                '마감일': dueDate
            };
        });
        
        // Excel 워크북 생성
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(todosData);
        
        // 컬럼 너비 설정
        const colWidths = [
            { wch: 10 }, // 번호
            { wch: 40 }, // 할 일
            { wch: 12 }, // 완료 여부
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
        let todosText = 'TODO 리스트\n\n';
        
        todos.forEach(todo => {
            const completed = todo.completed ? '완료' : '미완료';
            const dueDate = todo.dueDate ? ` (마감일: ${todo.dueDate})` : '';
            todosText += `${todo.id}. ${todo.text} - ${completed}${dueDate}\n`;
        });
        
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
    try {
        return {
            serviceId: localStorage.getItem('emailjs_service_id') || '',
            templateId: localStorage.getItem('emailjs_template_id') || '',
            publicKey: localStorage.getItem('emailjs_public_key') || ''
        };
    } catch (error) {
        console.error('EmailJS 설정 로드 오류:', error);
        return { serviceId: '', templateId: '', publicKey: '' };
    }
}

// EmailJS 설정 저장
function saveEmailjsConfigHandler() {
    const serviceId = emailjsServiceId.value.trim();
    const templateId = emailjsTemplateId.value.trim();
    const publicKey = emailjsPublicKey.value.trim();
    
    try {
        localStorage.setItem('emailjs_service_id', serviceId);
        localStorage.setItem('emailjs_template_id', templateId);
        localStorage.setItem('emailjs_public_key', publicKey);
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

// 상태 필터 기능
if (statusFilter) {
    statusFilter.addEventListener('change', onStatusFilterChange);
}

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

// 통계 기능
if (statsBtn) {
    statsBtn.addEventListener('click', openStatsModal);
}
if (closeStatsModal) {
    closeStatsModal.addEventListener('click', closeStatsModalHandler);
}
if (prevDateBtn) {
    prevDateBtn.addEventListener('click', moveStatsDatePrev);
}
if (nextDateBtn) {
    nextDateBtn.addEventListener('click', moveStatsDateNext);
}
if (statsDatePicker) {
    statsDatePicker.addEventListener('change', onStatsDateChange);
}

settingsBtn.addEventListener('click', openSettings);
closeModal.addEventListener('click', closeSettings);
if (settingsBackBtn) {
    settingsBackBtn.addEventListener('click', showSettingsCategory);
}
if (saveAppName) {
    saveAppName.addEventListener('click', saveAppNameHandler);
}
if (saveTheme) {
    saveTheme.addEventListener('click', saveThemeHandler);
}

// 카테고리 아이템 클릭 이벤트
document.addEventListener('click', (e) => {
    const categoryItem = e.target.closest('.settings-category-item');
    if (categoryItem) {
        const category = categoryItem.getAttribute('data-category');
        if (category === 'general') {
            showSettingsGeneral();
        } else if (category === 'email') {
            showSettingsEmail();
        }
    }
});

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

statsModal.addEventListener('click', (e) => {
    if (e.target === statsModal) {
        closeStatsModalHandler();
    }
});

// changePage, jumpToPage 함수를 전역으로 노출 (HTML onclick에서 사용)
window.changePage = changePage;
window.jumpToPage = jumpToPage;

// 초기화 실행
initApp();

