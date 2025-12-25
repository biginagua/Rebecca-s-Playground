
export enum ParticleTemplate {
  HEARTS = 'hearts',
  FLOWERS = 'flowers',
  SATURN = 'saturn',
  FIREWORKS = 'fireworks'
}

export interface ParticleConfig {
  templates: ParticleTemplate[];
  particleCount: number;
  color: string;
  glowSize: number;
}

export interface HandState {
  x: number;
  y: number;
  z: number;
  tension: number; // 0 to 1, based on finger distance
  velocity: { x: number; y: number };
  isDetected: boolean;
}

export interface InteractionState {
  leftHand: HandState;
  rightHand: HandState;
}
