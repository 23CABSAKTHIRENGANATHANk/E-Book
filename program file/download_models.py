import urllib.request
import os

# Define the models to download
models = [
    'ssd_mobilenetv1_model-weights_manifest.json',
    'ssd_mobilenetv1_model-shard1',
    'ssd_mobilenetv1_model-shard2',
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model-shard1',
    'face_recognition_model-shard2',
    'tiny_face_detector_model-weights_manifest.json',
    'tiny_face_detector_model-shard1'
]

# Source of weights from face-api.js author
base_url = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/"

# Set target directory relative to current script path
script_dir = os.path.dirname(os.path.abspath(__file__))
target_dir = os.path.join(script_dir, "frontend", "public", "models")

if not os.path.exists(target_dir):
    print(f"Creating directory: {target_dir}")
    os.makedirs(target_dir, exist_ok=True)

for m in models:
    url = f"{base_url}{m}"
    file_path = os.path.join(target_dir, m)
    
    # Check if file already exists to avoid unnecessary downloads
    if os.path.exists(file_path):
        print(f"Skipping {m} (exists)")
        continue
        
    print(f"Downloading {m}...")
    try:
        urllib.request.urlretrieve(url, file_path)
        size = os.path.getsize(file_path)
        print(f"Done: {m} ({size} bytes)")
    except Exception as e:
        print(f"Error downloading {m}: {e}")
