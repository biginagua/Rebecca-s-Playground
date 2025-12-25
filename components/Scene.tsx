
import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { ParticleConfig, InteractionState, ParticleTemplate } from '../types';

interface SceneProps {
  config: ParticleConfig;
  interaction: InteractionState;
}

const Scene: React.FC<SceneProps> = ({ config, interaction }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const particleDataRef = useRef<{
    positions: Float32Array;
    velocities: Float32Array;
    accel: Float32Array;
    originalPos: Float32Array;
    targetPos: Float32Array;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    
    camera.position.z = 5;
    
    // Initial Particle Setup
    const maxParticles = 30000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(maxParticles * 3);
    const velocities = new Float32Array(maxParticles * 3);
    const targetPos = new Float32Array(maxParticles * 3);
    
    for (let i = 0; i < maxParticles; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      
      velocities[i * 3] = 0;
      velocities[i * 3 + 1] = 0;
      velocities[i * 3 + 2] = 0;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
      color: config.color,
      size: 0.03,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });
    
    const points = new THREE.Points(geometry, material);
    scene.add(points);
    
    sceneRef.current = scene;
    cameraRef.current = camera;
    rendererRef.current = renderer;
    particlesRef.current = points;
    particleDataRef.current = {
      positions,
      velocities,
      accel: new Float32Array(maxParticles * 3),
      originalPos: positions.slice(),
      targetPos
    };

    // Animation Loop
    let time = 0;
    const animate = () => {
      time += 0.01;
      const { leftHand, rightHand } = interactionRef.current;
      const { templates, color, particleCount } = configRef.current;
      
      const data = particleDataRef.current;
      if (!data || !particlesRef.current) return;

      const posAttr = particlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const count = Math.min(particleCount, maxParticles);
      
      // Update material color
      (particlesRef.current.material as THREE.PointsMaterial).color.set(color);

      // Distribute particles among templates
      const particlesPerTemplate = Math.floor(count / templates.length);

      for (let tIdx = 0; tIdx < templates.length; tIdx++) {
        const template = templates[tIdx];
        const start = tIdx * particlesPerTemplate;
        const end = (tIdx + 1) * particlesPerTemplate;

        for (let i = start; i < end; i++) {
          const i3 = i * 3;
          let tx = 0, ty = 0, tz = 0;

          // Template Shape Logic
          if (template === ParticleTemplate.SATURN) {
            const isRing = i % 2 === 0;
            if (isRing) {
              const angle = (i / particlesPerTemplate) * Math.PI * 2 + time * 0.2;
              const radius = 1.8 + Math.random() * 0.4;
              tx = Math.cos(angle) * radius;
              ty = Math.sin(time * 0.5) * 0.2; // slight tilt
              tz = Math.sin(angle) * radius;
            } else {
              const u = Math.random();
              const v = Math.random();
              const theta = 2 * Math.PI * u;
              const phi = Math.acos(2 * v - 1);
              const r = 1.2;
              tx = r * Math.sin(phi) * Math.cos(theta);
              ty = r * Math.sin(phi) * Math.sin(theta);
              tz = r * Math.cos(phi);
            }
          } else if (template === ParticleTemplate.HEARTS) {
            const angle = (i / particlesPerTemplate) * Math.PI * 2;
            const r = 0.12 * (16 * Math.pow(Math.sin(angle), 3));
            tx = r;
            ty = 0.12 * (13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle));
            tz = Math.sin(time + i * 0.1) * 0.2;
          } else if (template === ParticleTemplate.FLOWERS) {
            const phi = i * Math.PI * (3 - Math.sqrt(5)); // Golden ratio
            const r = 1.5 * Math.sqrt(i / particlesPerTemplate);
            tx = r * Math.cos(phi);
            ty = r * Math.sin(phi);
            tz = Math.sin(phi + time) * 0.3;
          } else if (template === ParticleTemplate.FIREWORKS) {
            const burstTime = (time * 0.5) % 2;
            const r = burstTime < 1 ? burstTime * 4 : 0;
            const phi = Math.acos(2 * Math.random() - 1);
            const theta = 2 * Math.PI * Math.random();
            tx = r * Math.sin(phi) * Math.cos(theta);
            ty = r * Math.sin(phi) * Math.sin(theta);
            tz = r * Math.cos(phi);
          }

          // Apply Hand Interactions
          const applyHandForce = (hand: any) => {
            if (!hand.isDetected) return;
            const hx = hand.x * 6; // Scale screen to world
            const hy = hand.y * 4;
            
            const dx = tx - hx;
            const dy = ty - hy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Tension makes particles "tighten" around the hand or "explode"
            const expansion = 1 + hand.tension * 5;
            tx = hx + (tx - hx) * expansion;
            ty = hy + (ty - hy) * expansion;

            // Swiping adds global offset
            tx += hand.velocity.x * 20;
            ty += hand.velocity.y * 20;
          };

          applyHandForce(leftHand);
          applyHandForce(rightHand);

          // Smooth lerp to target
          data.positions[i3] += (tx - data.positions[i3]) * 0.1;
          data.positions[i3 + 1] += (ty - data.positions[i3 + 1]) * 0.1;
          data.positions[i3 + 2] += (tz - data.positions[i3 + 2]) * 0.1;
        }
      }

      // Hide unused particles
      for (let i = count; i < maxParticles; i++) {
        data.positions[i * 3 + 2] = -1000;
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);
    const animId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  // Use refs for config/interaction to avoid re-initializing the whole Three scene
  const configRef = useRef(config);
  const interactionRef = useRef(interaction);
  useEffect(() => { configRef.current = config; }, [config]);
  useEffect(() => { interactionRef.current = interaction; }, [interaction]);

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
};

export default Scene;
