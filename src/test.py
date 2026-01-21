from inference_sdk import InferenceHTTPClient
import base64
from PIL import Image
from io import BytesIO
import os

# -------------------------
# Roboflow client
# -------------------------
client = InferenceHTTPClient(
    api_url="https://serverless.roboflow.com",
    api_key="n6sZVJrLGrrEhsi45gc6"
)

# -------------------------
# Run workflow
# -------------------------
result = client.run_workflow(
    workspace_name="rsrk",
    workflow_id="find-fires-and-smokes-2",
    images={
        # ⚠️ Use correct path for your OS
        "image": r"C:\Users\ravi1\Pictures\VeilCue-Screenshots\screenshot-fire-jpg-2026-01-20T20-43-30.png"
    },
    use_cache=True
)

# -------------------------
# Decode visualization
# -------------------------
viz_b64 = result[0]["visualization"]
img_bytes = base64.b64decode(viz_b64)
img = Image.open(BytesIO(img_bytes))

# -------------------------
# Save output image
# -------------------------
output_path = "roboflow_fire_output.png"
img.save(output_path)

print(f"✅ Detection complete")
print(f"🔥 Annotated image saved at: {os.path.abspath(output_path)}")

# -------------------------
# OPTIONAL: Auto-open image
# -------------------------
try:
    img.show()
except Exception as e:
    print("⚠️ Could not auto-open image:", e)
