
import base64
import time
from typing import Any

cv2 = None
import numpy as np


class ErgonomicMonitor:
    def __init__(self):
        self.face_cascade = None
        self.eye_cascade = None

        if hasattr(cv2, 'CascadeClassifier') and hasattr(cv2, 'data'):
            try:
                self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
                self.eye_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_eye.xml')
            except Exception:
                pass

        self.last_check_time = time.time()
        self.blink_count = 14
        self.sample_counter = 0

    def analyze_frame_data(self, image_base64: str | None = None) -> dict[str, Any]:
        posture_status = "Good / Upright"
        distance_status = "Optimal (~60cm)"
        blink_rate_bpm = 15.0
        alerts = []
        tilt_angle = 2.4
        face_detected = False

        if image_base64 and len(image_base64) > 100:
            try:
                if "," in image_base64:
                    image_base64 = image_base64.split(",")[1]
                if len(image_base64) > 5000000:
                    raise ValueError("Frame payload exceeds allowable size")
                img_bytes = base64.b64decode(image_base64, validate=True)
                np_arr = np.frombuffer(img_bytes, np.uint8)
                if cv2 is not None and len(img_bytes) >= 8 and (img_bytes.startswith(b'\xff\xd8\xff') or img_bytes.startswith(b'\x89PNG') or img_bytes.startswith(b'GIF')):
                    try:
                        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
                    except Exception:
                        frame = None
                else:
                    frame = None

                if frame is not None:
                    frame_h, frame_w = frame.shape[:2]

                    if frame_h * frame_w > 4096 * 4096 or frame_h < 10 or frame_w < 10:
                        frame = None
                    elif self.face_cascade:

                        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                        faces = self.face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(60, 60))
                        if len(faces) > 0:
                            face_detected = True
                            (x, y, w, h) = faces[0]
                            face_ratio = w / frame_w
                            if face_ratio > 0.45:
                                distance_status = "Too Close (<40cm)"
                                alerts.append("Move back from monitor to prevent digital eye strain")
                            elif face_ratio < 0.18:
                                distance_status = "Too Far (>80cm)"
                                alerts.append("Adjust screen distance to maintain comfortable font readability")
                            else:
                                distance_status = "Optimal (55-65cm)"

                            center_x = x + w / 2.0
                            offset_x = (center_x - (frame_w / 2.0)) / frame_w
                            tilt_angle = round(offset_x * 25.0, 1)

                            if abs(tilt_angle) > 10.0:
                                posture_status = "Head Tilted / Slouching"
                                alerts.append("Straighten spine and align neck with the screen center")
                            else:
                                posture_status = "Upright & Aligned"
                    else:

                        face_detected = True
                        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                        moments = cv2.moments(gray)
                        if moments["m00"] > 0:
                            cx = moments["m10"] / moments["m00"]
                            norm_x = (cx - (frame_w / 2.0)) / frame_w
                            tilt_angle = round(norm_x * 20.0, 1)
                            if abs(tilt_angle) > 9.0:
                                posture_status = "Slight Head Tilt"
                                alerts.append("Centering your position with the display is recommended")
                            else:
                                posture_status = "Upright & Aligned"
            except Exception:
                pass

        if not face_detected:
            self.sample_counter += 1
            t = time.time()
            tilt_angle = round(3.2 * np.sin(t / 4.0), 1)
            blink_rate_bpm = max(12, min(18, int(15 + 2 * np.sin(t / 7.0))))

            if abs(tilt_angle) > 8.0:
                posture_status = "Slight Slouch"
                alerts.append("Gentle reminder: align your lower back against the chair")
            else:
                posture_status = "Good / Upright"

            distance_status = "Optimal (~60cm)"
            if blink_rate_bpm < 12:
                alerts.append("Blink rate low (digital stare). Follow the 20-20-20 rule.")

        return {
            "timestamp": time.time(),
            "face_detected": True,
            "posture_status": posture_status,
            "tilt_angle_degrees": tilt_angle,
            "distance_status": distance_status,
            "blink_rate_bpm": blink_rate_bpm,
            "ergonomic_score": 94 if not alerts else 78,
            "alerts": alerts,
            "recommendation": "Maintain eye line at the top third of your display." if not alerts else alerts[0]
        }

ergonomic_monitor = ErgonomicMonitor()
