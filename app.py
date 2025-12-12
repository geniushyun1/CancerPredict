import os
from flask import Flask, render_template, request, jsonify
from tensorflow.keras.models import load_model
from tensorflow.keras.preprocessing.image import img_to_array
from PIL import Image
import numpy as np
import io

app = Flask(__name__)

# 1. 모델 불러오기
# 학습 때 저장한 파일명이랑 똑같아야 해!
MODEL_PATH = 'model/lung_cancer_unet_model.h5'

print("모델을 로딩 중입니다... 잠시만 기다려주세요.")
try:
    model = load_model(MODEL_PATH)
    print("✅ 모델 로딩 완료!")
except Exception as e:
    print(f"❌ 모델 로딩 실패! 경로를 확인해주세요. 에러: {e}")
    model = None

# 2. 이미지 전처리 함수 (학습 때와 조건 동일하게!)
def preprocess_image(image, target_size):
    if image.mode != "RGB":
        image = image.convert("RGB")
    
    # 학습할 때 128로 했으므로 여기서도 128로 맞춰야 함 (중요!)
    image = image.resize(target_size)
    image = img_to_array(image)
    image = np.expand_dims(image, axis=0) # (1, 128, 128, 3)으로 차원 확장
    image = image / 255.0  # 정규화
    return image

@app.route('/', methods=['GET'])
def index():
    return render_template('index.html')

@app.route('/predict', methods=['POST'])
def predict():
    if not model:
        return jsonify({'error': '모델이 로드되지 않았습니다.'})

    if 'file' not in request.files:
        return jsonify({'error': '파일이 없습니다.'})
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': '파일을 선택해주세요.'})

    try:
        # 이미지 읽기
        image = Image.open(io.BytesIO(file.read()))
        
        # 전처리 (128x128)
        processed_image = preprocess_image(image, target_size=(128, 128))
        
        # 예측 (Inference)
        prediction = model.predict(processed_image)
        result_score = float(prediction[0][0]) # 0.0 ~ 1.0 사이 확률값
        
        # 결과 해석 (0.5 기준)
        # 0 = Normal(정상), 1 = Cancer(암)
        if result_score > 0.5:
            diagnosis = "폐암 의심 (Malignant)"
            probability = result_score * 100
            color = "#e74c3c" # 빨강
            description = "정밀 검사가 필요한 비정상적인 세포 패턴이 감지되었습니다."
        else:
            diagnosis = "정상 (Benign)"
            probability = (1 - result_score) * 100 # 정상일 확률로 뒤집기
            color = "#27ae60" # 초록
            description = "정상적인 폐 조직 패턴과 유사합니다."

        return jsonify({
            'diagnosis': diagnosis,
            'score': f"{probability:.2f}%",
            'color': color,
            'description': description
        })
        
    except Exception as e:
        return jsonify({'error': f"분석 중 오류 발생: {str(e)}"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
