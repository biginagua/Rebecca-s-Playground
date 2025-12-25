
import { InteractionState, HandState } from '../types';

export class HandTracker {
  private video: HTMLVideoElement;
  private onUpdate: (state: InteractionState) => void;
  private detector: any = null;
  private isRunning: boolean = false;
  private lastPositions: { left: { x: number; y: number }, right: { x: number; y: number } } = {
    left: { x: 0, y: 0 },
    right: { x: 0, y: 0 }
  };

  constructor(video: HTMLVideoElement, onUpdate: (state: InteractionState) => void) {
    this.video = video;
    this.onUpdate = onUpdate;
  }

  async start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 640 }, 
          height: { ideal: 480 },
          facingMode: "user" 
        },
        audio: false
      });
      this.video.srcObject = stream;

      // Wait for video to be ready
      await new Promise((resolve) => {
        this.video.onloadedmetadata = () => {
          this.video.play();
          resolve(true);
        };
      });

      const handPoseDetection = (window as any).handPoseDetection;
      if (!handPoseDetection) {
        throw new Error("Hand Pose Detection library not loaded");
      }

      const model = handPoseDetection.SupportedModels.MediaPipeHands;
      const detectorConfig = {
        runtime: 'mediapipe',
        solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915',
        modelType: 'full',
      };
      
      this.detector = await handPoseDetection.createDetector(model, detectorConfig);
      this.isRunning = true;
      this.detect();
    } catch (error) {
      console.error("Hand Tracking Initialization Error:", error);
    }
  }

  stop() {
    this.isRunning = false;
    const stream = this.video.srcObject as MediaStream;
    stream?.getTracks().forEach(track => track.stop());
  }

  private async detect() {
    if (!this.isRunning || !this.detector) return;

    try {
      const hands = await this.detector.estimateHands(this.video, { flipHorizontal: true });
      
      const newState: InteractionState = {
        leftHand: this.getEmptyHandState(),
        rightHand: this.getEmptyHandState()
      };

      hands.forEach((hand: any) => {
        const side = hand.handedness === 'Left' ? 'leftHand' : 'rightHand';
        const wrist = hand.keypoints.find((k: any) => k.name === 'wrist');
        const indexTip = hand.keypoints.find((k: any) => k.name === 'index_finger_tip');
        const thumbTip = hand.keypoints.find((k: any) => k.name === 'thumb_tip');
        
        if (wrist && indexTip && thumbTip) {
          // Map to -1 to 1 for Three.js
          const x = (wrist.x / this.video.videoWidth) * 2 - 1;
          const y = -(wrist.y / this.video.videoHeight) * 2 + 1;
          
          const dx = indexTip.x - thumbTip.x;
          const dy = indexTip.y - thumbTip.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          // Normalized tension (smaller distance = higher tension)
          const tension = Math.max(0, 1 - (dist / 120));

          const sideKey = hand.handedness === 'Left' ? 'left' : 'right';
          const vx = x - this.lastPositions[sideKey].x;
          const vy = y - this.lastPositions[sideKey].y;
          this.lastPositions[sideKey] = { x, y };

          newState[side] = {
            x, y, z: 0,
            tension,
            velocity: { x: vx, y: vy },
            isDetected: true
          };
        }
      });

      this.onUpdate(newState);
    } catch (e) {
      console.warn("Detection error frame dropped", e);
    }
    
    if (this.isRunning) {
      requestAnimationFrame(() => this.detect());
    }
  }

  private getEmptyHandState(): HandState {
    return { x: 0, y: 0, z: 0, tension: 0, velocity: { x: 0, y: 0 }, isDetected: false };
  }
}
