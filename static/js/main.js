document.addEventListener('DOMContentLoaded', () => {
    // DOM 요소 가져오기
    const dropArea = document.getElementById('dropArea');
    const fileInput = document.getElementById('fileInput');
    const previewContainer = document.getElementById('previewContainer');
    const imagePreview = document.getElementById('imagePreview');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const resultCard = document.getElementById('resultCard');
    const removeBtn = document.getElementById('removeBtn');

    // UI 요소들 (결과 표시용)
    const diagnosisText = document.getElementById('diagnosisText');
    const scoreText = document.getElementById('scoreText');
    const descText = document.getElementById('descText');
    const statusIndicator = document.querySelector('.status-indicator');

    // 1. 파일 선택 (클릭)
    dropArea.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', function (e) {
        handleFile(this.files[0]);
    });

    // 2. 드래그 앤 드롭 기능 추가
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // 드래그 들어왔을 때 효과
    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => dropArea.classList.add('highlight'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, () => dropArea.classList.remove('highlight'), false);
    });

    // 파일 놓았을 때
    dropArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFile(files[0]);
    });

    // 3. 파일 처리 및 미리보기 함수
    function handleFile(file) {
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function (e) {
                imagePreview.src = e.target.result;
                dropArea.style.display = 'none';
                previewContainer.style.display = 'flex';
                analyzeBtn.disabled = false;
                resetResult(); // 새 파일 올리면 결과 초기화
            }
            reader.readAsDataURL(file);
        } else {
            alert('이미지 파일만 업로드 가능합니다.');
        }
    }

    // 4. 다시 선택 버튼 (초기화)
    removeBtn.addEventListener('click', () => {
        fileInput.value = ''; // input 초기화
        dropArea.style.display = 'flex';
        previewContainer.style.display = 'none';
        analyzeBtn.disabled = true;
        resetResult();
    });

    // 5. 결과창 초기화
    function resetResult() {
        resultCard.style.opacity = '0.5';
        diagnosisText.textContent = '결과가 여기에 표시됩니다';
        diagnosisText.style.color = '#333';
        scoreText.textContent = '- %';
        descText.textContent = '이미지를 업로드하고 분석 버튼을 눌러주세요.';
        statusIndicator.textContent = '분석 대기 중';
        statusIndicator.style.background = '#ddd';
        statusIndicator.style.color = '#333';
    }

    // 6. AI 분석 요청 (서버 통신)
    analyzeBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) return;

        // 로딩 상태 표시
        analyzeBtn.textContent = '분석 중... ⏳';
        analyzeBtn.disabled = true;

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('/predict', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();

            if (data.error) {
                alert(data.error);
                return;
            }

            // 결과 업데이트
            resultCard.style.opacity = '1';
            diagnosisText.textContent = data.diagnosis;
            diagnosisText.style.color = data.color;

            scoreText.textContent = data.score;
            descText.textContent = data.description;

            statusIndicator.textContent = '분석 완료';
            statusIndicator.style.background = data.color;
            statusIndicator.style.color = '#fff';

        } catch (error) {
            alert('서버 통신 중 오류가 발생했습니다.');
            console.error('Error:', error);
        } finally {
            // 버튼 상태 복구
            analyzeBtn.textContent = 'AI 분석 시작';
            analyzeBtn.disabled = false;
        }
    });
});