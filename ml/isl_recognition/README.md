# SignBridge ISL Recognition ML Pipeline

## Architecture
- **Hand Landmark Extraction:** MediaPipe Hands (21 3D landmarks per hand, up to 2 hands = 126 normalized features).
- **Static Sign Classifier:** PyTorch MLP (`ISLLandmarkClassifier`) trained on normalized wrist-relative coordinates.
- **Model Artifacts:** Stored in `ml/models/` as `<name>.pt` + `<name>.meta.json`.

## Dataset Requirements
- Use **authentic, verified Indian Sign Language (ISL)** datasets only (e.g., ISLRTC / INCLUDE / verified ISL landmark datasets).
- Do **not** substitute ASL datasets for ISL.
- Place preprocessed `.npy` landmark arrays (shape `(126,)`) under `ml/data/processed/<CLASS_LABEL>/`.

## Training
```powershell
cd ml
.\.venv\Scripts\python.exe -m isl_recognition.train --data-dir data/processed --output-dir models --epochs 30
```
