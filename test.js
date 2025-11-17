function findMin(arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error('배열이 비어있거나 배열이 아닙니다.');
    }
    let min = arr[0];
    for (let i = 1; i < arr.length; i++) {
        if (arr[i] < min) {
            min = arr[i];
        }
    }
    return min;
}

console.log(findMin([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5]));
//console.log(findMin([]));
console.log(findMin([1, 2, 3, 4, 5]));
function koreanToEnglish(input) {
    const map = {
        '가': 'ga', '나': 'na', '다': 'da', '라': 'ra', '마': 'ma',
        '바': 'ba', '사': 'sa', '아': 'a',  '자': 'ja', '차': 'cha',
        '카': 'ka', '타': 'ta', '파': 'pa', '하': 'ha',
        '강': 'gang', '민': 'min', '수': 'su', '준': 'jun', '영': 'yeong',
        '기': 'gi', '은': 'eun', '연': 'yeon', '진': 'jin', '호': 'ho',
        // 필요한 문자만 추가적으로 매핑
    };

    if (typeof input !== 'string' || input.length < 1 || input.length > 3) {
        throw new Error('1~3자의 한글을 입력해주세요.');
    }

    let result = '';
    for (let i = 0; i < input.length; i++) {
        const char = input[i];
        if (map[char]) {
            result += map[char];
        } else {
            // 한글 초/중/종성 분해 로마자 변환 (간단히 구현)
            // 실제 한글 음절 로마자 변환은 복잡함
            result += char;
        }
    }
    return result;
}

// 테스트 예시
console.log(koreanToEnglish('강')); // gang
console.log(koreanToEnglish('진수')); // jinsu
console.log(koreanToEnglish('하늘')); // haneul (매핑 없어서 그대로 출력됨)
// koreanToEnglish 함수 수정: 2자 이상 입력 시 첫 글자의 영문 첫 글자를 대문자로 변환

function koreanToEnglish(input) {
    const map = {
        '가': 'ga', '나': 'na', '다': 'da', '라': 'ra', '마': 'ma',
        '바': 'ba', '사': 'sa', '아': 'a',  '자': 'ja', '차': 'cha',
        '카': 'ka', '타': 'ta', '파': 'pa', '하': 'ha',
        '강': 'gang', '민': 'min', '수': 'su', '준': 'jun', '영': 'yeong',
        '기': 'gi', '은': 'eun', '연': 'yeon', '진': 'jin', '호': 'ho',
        '늘': 'eul',
        // 필요한 문자만 추가적으로 매핑
        // 아래로 코드는 추가로 요청한 것임...ㅋㅋ 신통하군...
        '김': 'kim', '이': 'lee', '박': 'park', '최': 'choi', '정': 'jung',
        '조': 'jo', '윤': 'yoon', '장': 'jang', '임': 'im', '한': 'han',
        '오': 'oh', '서': 'seo', '신': 'shin', '권': 'kwon', '황': 'hwang',
        '안': 'ahn', '송': 'song', '전': 'jeon', '홍': 'hong', '유': 'yu',
        '고': 'go', '문': 'moon', '양': 'yang', '손': 'son', '배': 'bae',
        '백': 'baek', '허': 'heo', '남': 'nam', '심': 'shim', '노': 'no',
        '도': 'do', '구': 'gu', '성': 'seong', '현': 'hyun', '태': 'tae',
        '지': 'ji', '혜': 'hye', '미': 'mi', '철': 'cheol', '우': 'woo',
    };

    if (typeof input !== 'string' || input.length < 1 || input.length > 3) {
        throw new Error('1~3자의 한글을 입력해주세요.');
    }

    let resultArr = [];
    for (let i = 0; i < input.length; i++) {
        const char = input[i];
        if (map[char]) {
            resultArr.push(map[char]);
        } else {
            // 한글 초/중/종성 분해 로마자 변환 (간단히 구현)
            // 실제 한글 음절 로마자 변환은 복잡함
            resultArr.push(char);
        }
    }

    if (input.length >= 2 && resultArr.length > 0) {
        // 첫번째 로마자 문자열의 첫 글자만 대문자로 치환
        resultArr[0] = resultArr[0][0].toUpperCase() + resultArr[0].slice(1);
    }

    return resultArr.join('');
}

// 테스트 예시
console.log(koreanToEnglish('강')); // gang
console.log(koreanToEnglish('진수')); // Jinsu
console.log(koreanToEnglish('하늘')); // Haneul (매핑 없어서 그대로 출력됨)
console.log(koreanToEnglish('이준호'));


function printMultiplicationTable(number) {
    if (typeof number !== 'number' || isNaN(number) || !Number.isInteger(number)) {
        console.log('유효한 정수를 입력해주세요.');
        return;
    }
    if (number < 1 || number > 99) {
        console.log('1부터 99까지의 정수만 입력 가능합니다.');
        return;
    }
    for (let i = 1; i <= 9; i++) {
        console.log(`${number} x ${i} = ${number * i}`);
    }
}

// 예시 실행:
printMultiplicationTable(2); // 2단 출력
printMultiplicationTable(5); // 5단 출력
printMultiplicationTable('a'); // 예외처리
printMultiplicationTable(0); // 예외처리
printMultiplicationTable(100); // 예외처리
printMultiplicationTable(3.5); // 예외처리

