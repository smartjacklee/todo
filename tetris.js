// 테트리스 게임
let tetrisCanvas = null;
let tetrisCtx = null;
let tetrisGame = null;
let tetrisInterval = null;
let tetrisIsRunning = false;

// 게임 설정
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 40; // 2배로 증가 (20 -> 40)
const BLOCK_SIZE = 12; // 반으로 줄임 (25 -> 12)
const COLORS = [
    null,
    '#FF0D72', // I
    '#0DC2FF', // O
    '#0DFF72', // T
    '#F538FF', // S
    '#FF8E0D', // Z
    '#FFE138', // J
    '#3877FF'  // L
];

// 테트리스 블록 모양
const PIECES = [
    null,
    [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
    ],
    [
        [2, 2],
        [2, 2]
    ],
    [
        [0, 3, 0],
        [3, 3, 3],
        [0, 0, 0]
    ],
    [
        [0, 4, 4],
        [4, 4, 0],
        [0, 0, 0]
    ],
    [
        [5, 5, 0],
        [0, 5, 5],
        [0, 0, 0]
    ],
    [
        [6, 0, 0],
        [6, 6, 6],
        [0, 0, 0]
    ],
    [
        [0, 0, 7],
        [7, 7, 7],
        [0, 0, 0]
    ]
];

// 게임 상태
class TetrisGame {
    constructor() {
        this.board = this.createBoard();
        this.piece = null;
        this.nextPiece = null;
        this.holdPiece = null;
        this.canHold = true;
        this.score = 0;
        this.lines = 0;
        this.level = 1;
        this.dropCounter = 0;
        this.dropInterval = 1000;
        this.lastTime = 0;
        this.gameOver = false;
        this.paused = false;
        this.linesToClear = [];
        this.clearAnimationTime = 0;
    }

    createBoard() {
        return Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(0));
    }

    createPiece(type) {
        return PIECES[type].map(row => [...row]);
    }

    spawnPiece() {
        // 다음 블록이 있으면 사용, 없으면 새로 생성
        let type;
        if (this.nextPiece) {
            type = this.nextPiece;
        } else {
            type = Math.floor(Math.random() * 7) + 1;
        }
        
        this.piece = {
            matrix: this.createPiece(type),
            pos: { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 },
            type: type
        };
        
        // 다음 블록 생성
        this.nextPiece = Math.floor(Math.random() * 7) + 1;
        this.canHold = true;
        
        if (this.collide(this.piece.pos, this.piece.matrix)) {
            this.gameOver = true;
        }
    }
    
    hold() {
        if (!this.canHold) return;
        
        if (this.holdPiece) {
            // 홀드된 블록과 현재 블록 교환
            const temp = this.holdPiece;
            this.holdPiece = this.piece.type;
            this.piece = {
                matrix: this.createPiece(temp),
                pos: { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 },
                type: temp
            };
        } else {
            // 현재 블록을 홀드하고 다음 블록 생성
            this.holdPiece = this.piece.type;
            const type = this.nextPiece || Math.floor(Math.random() * 7) + 1;
            this.piece = {
                matrix: this.createPiece(type),
                pos: { x: Math.floor(BOARD_WIDTH / 2) - 2, y: 0 },
                type: type
            };
            this.nextPiece = Math.floor(Math.random() * 7) + 1;
        }
        
        this.canHold = false;
    }
    
    getGhostPosition() {
        if (!this.piece) return null;
        
        let ghostY = this.piece.pos.y;
        while (!this.collide({ x: this.piece.pos.x, y: ghostY + 1 }, this.piece.matrix)) {
            ghostY++;
        }
        return { x: this.piece.pos.x, y: ghostY };
    }

    collide(pos, matrix) {
        for (let y = 0; y < matrix.length; y++) {
            for (let x = 0; x < matrix[y].length; x++) {
                if (matrix[y][x] !== 0) {
                    const boardX = pos.x + x;
                    const boardY = pos.y + y;
                    
                    if (boardX < 0 || boardX >= BOARD_WIDTH ||
                        boardY >= BOARD_HEIGHT ||
                        (boardY >= 0 && this.board[boardY][boardX] !== 0)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    merge() {
        for (let y = 0; y < this.piece.matrix.length; y++) {
            for (let x = 0; x < this.piece.matrix[y].length; x++) {
                if (this.piece.matrix[y][x] !== 0) {
                    const boardY = this.piece.pos.y + y;
                    const boardX = this.piece.pos.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.piece.matrix[y][x];
                    }
                }
            }
        }
    }

    clearLines() {
        this.linesToClear = [];
        for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.linesToClear.push(y);
            }
        }
        
        if (this.linesToClear.length > 0) {
            this.clearAnimationTime = Date.now();
            // 애니메이션 후 실제로 라인 제거
            setTimeout(() => {
                this.linesToClear.sort((a, b) => b - a);
                for (const y of this.linesToClear) {
                    this.board.splice(y, 1);
                    this.board.unshift(Array(BOARD_WIDTH).fill(0));
                }
                
                const linesCleared = this.linesToClear.length;
                this.lines += linesCleared;
                
                // 점수 계산 (일반 테트리스 점수 시스템)
                const lineScores = [0, 100, 300, 500, 800];
                this.score += lineScores[linesCleared] * this.level;
                
                this.level = Math.floor(this.lines / 10) + 1;
                this.dropInterval = Math.max(50, 1000 - (this.level - 1) * 50);
                this.linesToClear = [];
            }, 300);
        }
    }

    rotate() {
        const rotated = this.piece.matrix[0].map((_, i) =>
            this.piece.matrix.map(row => row[i]).reverse()
        );
        const original = this.piece.matrix;
        this.piece.matrix = rotated;
        
        // 회전 후 충돌 체크 및 SRS (Super Rotation System) 시도
        if (this.collide(this.piece.pos, this.piece.matrix)) {
            // 왼쪽으로 이동 시도
            const leftPos = { x: this.piece.pos.x - 1, y: this.piece.pos.y };
            if (!this.collide(leftPos, this.piece.matrix)) {
                this.piece.pos = leftPos;
            } else {
                // 오른쪽으로 이동 시도
                const rightPos = { x: this.piece.pos.x + 1, y: this.piece.pos.y };
                if (!this.collide(rightPos, this.piece.matrix)) {
                    this.piece.pos = rightPos;
                } else {
                    // 위로 이동 시도
                    const upPos = { x: this.piece.pos.x, y: this.piece.pos.y - 1 };
                    if (!this.collide(upPos, this.piece.matrix)) {
                        this.piece.pos = upPos;
                    } else {
                        // 회전 불가능
                        this.piece.matrix = original;
                    }
                }
            }
        }
    }

    move(dir) {
        const newPos = {
            x: this.piece.pos.x + dir,
            y: this.piece.pos.y
        };
        
        if (!this.collide(newPos, this.piece.matrix)) {
            this.piece.pos = newPos;
        }
    }

    drop() {
        const newPos = {
            x: this.piece.pos.x,
            y: this.piece.pos.y + 1
        };
        
        if (this.collide(newPos, this.piece.matrix)) {
            this.merge();
            this.clearLines();
            this.spawnPiece();
        } else {
            this.piece.pos = newPos;
        }
    }

    hardDrop() {
        let dropDistance = 0;
        while (!this.collide({ x: this.piece.pos.x, y: this.piece.pos.y + 1 }, this.piece.matrix)) {
            this.piece.pos.y++;
            dropDistance++;
        }
        // 하드 드롭 보너스: 떨어진 거리당 2점
        if (dropDistance > 0) {
            this.score += dropDistance * 2;
        }
        this.merge();
        this.clearLines();
        this.spawnPiece();
    }
}

// 게임 초기화
function initTetris() {
    const container = document.getElementById('tetris-container');
    if (!container) return;
    
    // 기존 캔버스 제거
    container.innerHTML = '';
    
    // 모달 크기에 맞춰 블록 크기 계산
    const modalContent = container.closest('.game-modal-content');
    const modalBody = container.closest('.game-modal-body');
    
    let availableWidth = 600; // 기본값
    let availableHeight = 500; // 기본값
    
    if (modalContent) {
        availableWidth = modalContent.offsetWidth - 40; // 패딩 고려
    }
    
    if (modalBody) {
        // 모달 본문 높이에서 점수, 조작 안내 영역을 제외한 높이 계산
        const headerHeight = 60; // 점수 + 조작 안내 영역
        // 모달 본문의 실제 높이 또는 최대 높이 사용
        const modalBodyHeight = modalBody.offsetHeight || window.innerHeight * 0.8;
        availableHeight = modalBodyHeight - headerHeight - 40; // 패딩 고려
    } else {
        // 모달 본문이 없을 경우 화면 높이의 60% 사용
        availableHeight = window.innerHeight * 0.6;
    }
    
    // 블록 크기를 모달 너비에 맞춰 조정
    const calculatedBlockSize = Math.floor(availableWidth / BOARD_WIDTH);
    const actualBlockSize = Math.max(8, Math.min(calculatedBlockSize, 20)); // 최소 8px, 최대 20px
    
    // 보드 높이를 모달 높이에 맞춰 조정 (최소 20, 최대 BOARD_HEIGHT)
    const calculatedBoardHeight = Math.floor(availableHeight / actualBlockSize);
    const visibleBoardHeight = Math.max(20, Math.min(calculatedBoardHeight, BOARD_HEIGHT));
    
    // 캔버스 생성 (보이는 영역만)
    const canvas = document.createElement('canvas');
    canvas.id = 'tetris-canvas';
    canvas.width = BOARD_WIDTH * actualBlockSize;
    canvas.height = visibleBoardHeight * actualBlockSize;
    canvas.style.border = '2px solid #fff';
    canvas.style.background = '#0f0f23';
    canvas.style.width = '100%';
    canvas.style.maxWidth = '100%';
    canvas.style.height = 'auto';
    canvas.style.display = 'block';
    
    container.appendChild(canvas);
    
    // 실제 보이는 높이 저장
    window.tetrisVisibleHeight = visibleBoardHeight;
    
    // 실제 블록 크기를 전역 변수로 저장 (그리기 함수에서 사용)
    window.tetrisBlockSize = actualBlockSize;
    
    // 게임 정보 영역
    const infoContainer = document.createElement('div');
    infoContainer.style.cssText = 'display: flex; justify-content: space-around; width: 100%; padding: 10px; flex-wrap: wrap; gap: 15px;';
    
    // 점수 표시 영역
    const scoreDiv = document.createElement('div');
    scoreDiv.id = 'tetris-score';
    scoreDiv.style.cssText = 'color: white; padding: 10px; text-align: center; font-family: Arial; flex: 1; min-width: 120px;';
    infoContainer.appendChild(scoreDiv);
    
    // 다음 블록 미리보기
    const nextDiv = document.createElement('div');
    nextDiv.id = 'tetris-next';
    nextDiv.style.cssText = 'color: white; padding: 10px; text-align: center; font-family: Arial; flex: 1; min-width: 100px;';
    infoContainer.appendChild(nextDiv);
    
    // 홀드 블록
    const holdDiv = document.createElement('div');
    holdDiv.id = 'tetris-hold';
    holdDiv.style.cssText = 'color: white; padding: 10px; text-align: center; font-family: Arial; flex: 1; min-width: 100px;';
    infoContainer.appendChild(holdDiv);
    
    container.appendChild(infoContainer);
    
    // 조작 안내
    const controlsDiv = document.createElement('div');
    controlsDiv.id = 'tetris-controls';
    controlsDiv.style.cssText = 'color: white; padding: 10px; text-align: center; font-family: Arial; font-size: 11px; line-height: 1.6;';
    controlsDiv.innerHTML = '← → 이동 | ↑ 회전 | ↓ 빠른 낙하 | 스페이스바 즉시 낙하<br>C/Shift 홀드 | P 일시정지';
    container.appendChild(controlsDiv);
    
    tetrisCanvas = canvas;
    tetrisCtx = canvas.getContext('2d');
    tetrisGame = new TetrisGame();
    tetrisGame.spawnPiece();
    tetrisIsRunning = true;
    
    // 키보드 이벤트
    document.addEventListener('keydown', handleTetrisKey);
    
    // 게임 루프 시작
    requestAnimationFrame(tetrisLoop);
}

// 게임 정지
function stopTetris() {
    tetrisIsRunning = false;
    document.removeEventListener('keydown', handleTetrisKey);
    if (tetrisInterval) {
        clearInterval(tetrisInterval);
        tetrisInterval = null;
    }
}

// 키보드 입력 처리
function handleTetrisKey(e) {
    if (!tetrisGame || tetrisGame.gameOver) return;
    
    // 일시정지 토글
    if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        tetrisGame.paused = !tetrisGame.paused;
        if (tetrisGame.paused) {
            showPauseMessage();
        } else {
            hidePauseMessage();
        }
        return;
    }
    
    if (tetrisGame.paused) return;
    
    switch(e.key) {
        case 'ArrowLeft':
            e.preventDefault();
            tetrisGame.move(-1);
            break;
        case 'ArrowRight':
            e.preventDefault();
            tetrisGame.move(1);
            break;
        case 'ArrowDown':
            e.preventDefault();
            tetrisGame.drop();
            break;
        case 'ArrowUp':
            e.preventDefault();
            tetrisGame.rotate();
            break;
        case ' ':
        case 'Space':
            e.preventDefault();
            tetrisGame.hardDrop();
            break;
        case 'c':
        case 'C':
        case 'Shift':
            e.preventDefault();
            tetrisGame.hold();
            break;
    }
    draw();
}

// 게임 루프
function tetrisLoop(time = 0) {
    if (!tetrisIsRunning || !tetrisGame) return;
    
    const deltaTime = time - tetrisGame.lastTime;
    tetrisGame.lastTime = time;
    tetrisGame.dropCounter += deltaTime;
    
    if (tetrisGame.dropCounter > tetrisGame.dropInterval) {
        if (!tetrisGame.gameOver) {
            tetrisGame.drop();
        }
        tetrisGame.dropCounter = 0;
    }
    
    draw();
    updateScore();
    
    if (tetrisGame.gameOver) {
        showGameOver();
    } else {
        requestAnimationFrame(tetrisLoop);
    }
}

// 입체 블록 그리기 함수
function draw3DBlock(ctx, x, y, size, color) {
    const padding = 1;
    // 실제 블록 크기 사용 (모달 너비에 맞춰 조정된 크기)
    const actualSize = window.tetrisBlockSize || size;
    const blockSize = actualSize - padding * 2;
    
    // 메인 블록
    const gradient = ctx.createLinearGradient(x, y, x + blockSize, y + blockSize);
    const baseColor = color;
    
    // 밝은 색상 (하이라이트)
    const lightColor = lightenColor(baseColor, 30);
    // 어두운 색상 (그림자)
    const darkColor = darkenColor(baseColor, 30);
    
    gradient.addColorStop(0, lightColor);
    gradient.addColorStop(0.5, baseColor);
    gradient.addColorStop(1, darkColor);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x + padding, y + padding, blockSize, blockSize);
    
    // 상단 하이라이트
    ctx.fillStyle = lightColor;
    ctx.beginPath();
    ctx.moveTo(x + padding, y + padding);
    ctx.lineTo(x + blockSize + padding, y + padding);
    ctx.lineTo(x + blockSize + padding - 2, y + padding + 2);
    ctx.lineTo(x + padding + 2, y + padding + 2);
    ctx.closePath();
    ctx.fill();
    
    // 좌측 하이라이트
    ctx.beginPath();
    ctx.moveTo(x + padding, y + padding);
    ctx.lineTo(x + padding, y + blockSize + padding);
    ctx.lineTo(x + padding + 2, y + blockSize + padding - 2);
    ctx.lineTo(x + padding + 2, y + padding + 2);
    ctx.closePath();
    ctx.fill();
    
    // 하단 그림자
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(x + padding, y + blockSize + padding);
    ctx.lineTo(x + blockSize + padding, y + blockSize + padding);
    ctx.lineTo(x + blockSize + padding - 2, y + blockSize + padding - 2);
    ctx.lineTo(x + padding + 2, y + blockSize + padding - 2);
    ctx.closePath();
    ctx.fill();
    
    // 우측 그림자
    ctx.beginPath();
    ctx.moveTo(x + blockSize + padding, y + padding);
    ctx.lineTo(x + blockSize + padding, y + blockSize + padding);
    ctx.lineTo(x + blockSize + padding - 2, y + blockSize + padding - 2);
    ctx.lineTo(x + blockSize + padding - 2, y + padding + 2);
    ctx.closePath();
    ctx.fill();
    
    // 테두리
    ctx.strokeStyle = darkenColor(baseColor, 50);
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x + padding, y + padding, blockSize, blockSize);
}

// 색상 밝게 만들기
function lightenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const r = Math.min(255, (num >> 16) + percent);
    const g = Math.min(255, ((num >> 8) & 0x00FF) + percent);
    const b = Math.min(255, (num & 0x0000FF) + percent);
    return `rgb(${r}, ${g}, ${b})`;
}

// 색상 어둡게 만들기
function darkenColor(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const r = Math.max(0, (num >> 16) - percent);
    const g = Math.max(0, ((num >> 8) & 0x00FF) - percent);
    const b = Math.max(0, (num & 0x0000FF) - percent);
    return `rgb(${r}, ${g}, ${b})`;
}

// 화면 그리기
function draw() {
    if (!tetrisCtx || !tetrisGame) return;
    
    // 실제 블록 크기와 보이는 높이 가져오기
    const actualBlockSize = window.tetrisBlockSize || BLOCK_SIZE;
    const visibleHeight = window.tetrisVisibleHeight || BOARD_HEIGHT;
    
    // 보드 그리기
    tetrisCtx.fillStyle = '#0f0f23';
    tetrisCtx.fillRect(0, 0, tetrisCanvas.width, tetrisCanvas.height);
    
    // 보드의 시작 Y 위치 계산
    // 현재 블록과 쌓인 블록을 모두 고려하여 최적의 카메라 위치 결정
    let boardStartY = 0;
    
    // 보드에서 가장 아래에 있는 블록의 Y 위치 찾기
    let lowestBlockY = -1;
    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (tetrisGame.board[y][x] !== 0) {
                lowestBlockY = y;
                break;
            }
        }
        if (lowestBlockY !== -1) break;
    }
    
    // 현재 블록의 위치
    let pieceTopY = -1;
    let pieceBottomY = -1;
    if (tetrisGame.piece) {
        pieceTopY = tetrisGame.piece.pos.y;
        pieceBottomY = pieceTopY + tetrisGame.piece.matrix.length - 1;
    }
    
    // 현재 블록이 상단에 있으면 (보이는 영역의 상단 1/3 이내) 상단부터 보이도록
    if (tetrisGame.piece && pieceTopY >= 0 && pieceTopY < visibleHeight / 3) {
        boardStartY = 0;
    } else {
        // 가장 아래에 있는 요소 찾기 (현재 블록 또는 쌓인 블록)
        let lowestY = -1;
        if (lowestBlockY >= 0 && pieceBottomY >= 0) {
            lowestY = Math.max(lowestBlockY, pieceBottomY);
        } else if (lowestBlockY >= 0) {
            lowestY = lowestBlockY;
        } else if (pieceBottomY >= 0) {
            lowestY = pieceBottomY;
        }
        
        if (lowestY >= 0) {
            // 가장 아래 요소가 보이도록 하단부터 표시
            // 하단에 여유 공간을 두고 (3줄) 보드 시작 위치 계산
            boardStartY = Math.max(0, Math.min(lowestY - visibleHeight + 3, BOARD_HEIGHT - visibleHeight));
        } else {
            // 블록이 없으면 상단부터 보이도록
            boardStartY = 0;
        }
    }
    
    // 보드 시작 위치를 0 이상으로 보장하고, 하단이 항상 보이도록
    boardStartY = Math.max(0, Math.min(boardStartY, BOARD_HEIGHT - visibleHeight));
    
    // 그리드 배경 (입체감을 위한) - 보이는 영역만
    tetrisCtx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    tetrisCtx.lineWidth = 0.5;
    for (let y = boardStartY; y < boardStartY + visibleHeight && y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            const drawY = (y - boardStartY) * actualBlockSize;
            tetrisCtx.strokeRect(x * actualBlockSize, drawY, actualBlockSize, actualBlockSize);
        }
    }
    
    // 보드 블록 그리기 (입체 효과) - 보이는 영역만
    for (let y = boardStartY; y < boardStartY + visibleHeight && y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            // 클리어 애니메이션 중인 라인은 밝게 표시
            const isClearing = tetrisGame.linesToClear.includes(y);
            if (tetrisGame.board[y][x] !== 0) {
                const blockX = x * actualBlockSize;
                const blockY = (y - boardStartY) * actualBlockSize;
                if (isClearing) {
                    // 클리어 애니메이션: 밝은 색상으로 표시
                    const color = lightenColor(COLORS[tetrisGame.board[y][x]], 50);
                    draw3DBlock(tetrisCtx, blockX, blockY, actualBlockSize, color);
                } else {
                    draw3DBlock(tetrisCtx, blockX, blockY, actualBlockSize, COLORS[tetrisGame.board[y][x]]);
                }
            }
        }
    }
    
    // 그림자 블록 그리기 (Ghost piece)
    if (tetrisGame.piece && !tetrisGame.paused) {
        const ghostPos = tetrisGame.getGhostPosition();
        if (ghostPos) {
            for (let y = 0; y < tetrisGame.piece.matrix.length; y++) {
                for (let x = 0; x < tetrisGame.piece.matrix[y].length; x++) {
                    if (tetrisGame.piece.matrix[y][x] !== 0) {
                        const boardX = ghostPos.x + x;
                        const boardY = ghostPos.y + y;
                        
                        if (boardY >= boardStartY && boardY < boardStartY + visibleHeight && boardY >= 0) {
                            const blockX = boardX * actualBlockSize;
                            const blockY = (boardY - boardStartY) * actualBlockSize;
                            // 그림자 블록: 반투명하게 표시
                            drawGhostBlock(tetrisCtx, blockX, blockY, actualBlockSize, COLORS[tetrisGame.piece.matrix[y][x]]);
                        }
                    }
                }
            }
        }
    }
    
    // 현재 블록 그리기 (입체 효과) - 보이는 영역만
    if (tetrisGame.piece) {
        for (let y = 0; y < tetrisGame.piece.matrix.length; y++) {
            for (let x = 0; x < tetrisGame.piece.matrix[y].length; x++) {
                if (tetrisGame.piece.matrix[y][x] !== 0) {
                    const boardX = tetrisGame.piece.pos.x + x;
                    const boardY = tetrisGame.piece.pos.y + y;
                    
                    // 보이는 영역 내에 있는지 확인
                    if (boardY >= boardStartY && boardY < boardStartY + visibleHeight && boardY >= 0) {
                        const blockX = boardX * actualBlockSize;
                        const blockY = (boardY - boardStartY) * actualBlockSize;
                        draw3DBlock(tetrisCtx, blockX, blockY, actualBlockSize, COLORS[tetrisGame.piece.matrix[y][x]]);
                    }
                }
            }
        }
    }
    
    // 다음 블록 미리보기 그리기
    drawNextPiece();
    
    // 홀드 블록 그리기
    drawHoldPiece();
}

// 그림자 블록 그리기
function drawGhostBlock(ctx, x, y, size, color) {
    const padding = 1;
    const actualSize = window.tetrisBlockSize || size;
    const blockSize = actualSize - padding * 2;
    
    // 반투명 테두리만 그리기
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.3;
    ctx.strokeRect(x + padding, y + padding, blockSize, blockSize);
    
    // 점선 효과
    ctx.setLineDash([2, 2]);
    ctx.strokeRect(x + padding, y + padding, blockSize, blockSize);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1.0;
}

// 다음 블록 미리보기 그리기
function drawNextPiece() {
    const nextDiv = document.getElementById('tetris-next');
    if (!nextDiv || !tetrisGame || !tetrisGame.nextPiece) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    
    const piece = PIECES[tetrisGame.nextPiece];
    const blockSize = 15;
    const offsetX = (canvas.width - piece[0].length * blockSize) / 2;
    const offsetY = (canvas.height - piece.length * blockSize) / 2;
    
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    for (let y = 0; y < piece.length; y++) {
        for (let x = 0; x < piece[y].length; x++) {
            if (piece[y][x] !== 0) {
                const blockX = offsetX + x * blockSize;
                const blockY = offsetY + y * blockSize;
                draw3DBlock(ctx, blockX, blockY, blockSize, COLORS[piece[y][x]]);
            }
        }
    }
    
    nextDiv.innerHTML = '<div style="font-size: 12px; margin-bottom: 5px;">다음:</div>';
    nextDiv.appendChild(canvas);
}

// 홀드 블록 그리기
function drawHoldPiece() {
    const holdDiv = document.getElementById('tetris-hold');
    if (!holdDiv || !tetrisGame) return;
    
    if (!tetrisGame.holdPiece) {
        holdDiv.innerHTML = '<div style="font-size: 12px; margin-bottom: 5px;">홀드:</div><div style="color: #666;">없음</div>';
        return;
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    
    const piece = PIECES[tetrisGame.holdPiece];
    const blockSize = 15;
    const offsetX = (canvas.width - piece[0].length * blockSize) / 2;
    const offsetY = (canvas.height - piece.length * blockSize) / 2;
    
    ctx.fillStyle = '#0f0f23';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 홀드 불가능할 때 반투명하게
    if (!tetrisGame.canHold) {
        ctx.globalAlpha = 0.5;
    }
    
    for (let y = 0; y < piece.length; y++) {
        for (let x = 0; x < piece[y].length; x++) {
            if (piece[y][x] !== 0) {
                const blockX = offsetX + x * blockSize;
                const blockY = offsetY + y * blockSize;
                draw3DBlock(ctx, blockX, blockY, blockSize, COLORS[piece[y][x]]);
            }
        }
    }
    
    ctx.globalAlpha = 1.0;
    
    holdDiv.innerHTML = '<div style="font-size: 12px; margin-bottom: 5px;">홀드:</div>';
    holdDiv.appendChild(canvas);
}

// 일시정지 메시지 표시
function showPauseMessage() {
    let pauseDiv = document.getElementById('tetris-pause');
    if (!pauseDiv) {
        pauseDiv = document.createElement('div');
        pauseDiv.id = 'tetris-pause';
        pauseDiv.style.cssText = 'position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0, 0, 0, 0.8); color: white; padding: 20px; border-radius: 10px; font-size: 24px; font-weight: bold; z-index: 100;';
        const container = document.getElementById('tetris-container');
        if (container) {
            container.style.position = 'relative';
            container.appendChild(pauseDiv);
        }
    }
    pauseDiv.textContent = '일시정지 (P 키로 재개)';
    pauseDiv.style.display = 'block';
}

// 일시정지 메시지 숨기기
function hidePauseMessage() {
    const pauseDiv = document.getElementById('tetris-pause');
    if (pauseDiv) {
        pauseDiv.style.display = 'none';
    }
}

// 점수 업데이트
function updateScore() {
    const scoreDiv = document.getElementById('tetris-score');
    if (scoreDiv && tetrisGame) {
        scoreDiv.innerHTML = `
            <div style="font-size: 18px; font-weight: bold; margin-bottom: 5px;">점수: ${tetrisGame.score.toLocaleString()}</div>
            <div style="font-size: 14px;">라인: ${tetrisGame.lines}</div>
            <div style="font-size: 14px;">레벨: ${tetrisGame.level}</div>
            ${tetrisGame.gameOver ? '<div style="color: #ff0d72; font-size: 16px; margin-top: 10px;">게임 오버!</div>' : ''}
        `;
    }
}

// 게임 오버 표시
function showGameOver() {
    if (tetrisGame && tetrisGame.gameOver) {
        tetrisIsRunning = false;
    }
}

