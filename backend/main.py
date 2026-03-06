# main.py
from fastapi import FastAPI, UploadFile, File
import cv2
import numpy as np
from deepface import DeepFace
import io

# 1. Initialize the App
app = FastAPI()

@app.get("/")
def home():
    return {"message": "Emotion Detection API is running!"}

# 2. The 'POST' route -> This is where the app sends the photo
@app.post("/analyze")
async def analyze_emotion(file: UploadFile = File(...)):
    try:
        # Step A: Read the image file sent from the phone
        contents = await file.read()
        
        # Step B: Convert the raw file into a format the ML model understands
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # Step C: The Magic Line (Detect Emotion)
        predictions = DeepFace.analyze(img, actions=['emotion'], enforce_detection=False)

        # Step D: Get the top result
        top_emotion = predictions[0]['dominant_emotion']
        confidence = predictions[0]['emotion'][top_emotion]

        # Step E: Send the answer back (FIXED: Convert numpy number to normal float)
        return {
            "status": "success",
            "emotion": top_emotion,
            "confidence": float(confidence)  # <--- This 'float()' fixes the error!
        }

    except Exception as e:
        return {"status": "error", "message": str(e)}