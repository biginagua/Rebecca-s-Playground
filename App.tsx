
import React, { useState, useEffect, useRef } from 'react';
import Scene from './components/Scene';
import UI from './components/UI';
import { ParticleTemplate, ParticleConfig, InteractionState } from './types';
import { HandTracker } from './services/HandTrackingService';

const App: React.FC = () => {
  const [config, setConfig] = useState<ParticleConfig>({
    templates: [ParticleTemplate.SATURN],
    particleCount: 15000,
    color: '#00ccff',
    glowSize: 0.15
  });

  const [interaction, setInteraction] = useState<InteractionState>({
    leftHand: { x: 0, y: 0, z: 0, tension: 0, velocity: { x: 0, y: 0 }, isDetected: false },
    rightHand: { x: 0, y: 0, z: 0, tension: 0, velocity: { x: 0, y: 0 }, isDetected: false }
  });

  const [isCameraReady, setIsCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackerRef = useRef<HandTracker | null>(null);

  useEffect(() => {
    const initTracker = async () => {
      if (videoRef.current) {
        trackerRef.current = new HandTracker(videoRef.current, (state) => {
          setInteraction(state);
        });
        await trackerRef.current.start();
        setIsCameraReady(true);
      }
    };

    initTracker();

    return () => {
      trackerRef.current?.stop();
    };
  }, []);

  const handleTemplateToggle = (template: ParticleTemplate) => {
    setConfig(prev => {
      const isSelected = prev.templates.includes(template);
      let nextTemplates = isSelected 
        ? prev.templates.filter(t => t !== template)
        : [...prev.templates, template];
      
      // Ensure at least one is selected
      if (nextTemplates.length === 0) nextTemplates = [template];
      
      return { ...prev, templates: nextTemplates };
    });
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      {/* Three.js Background Canvas */}
      <Scene config={config} interaction={interaction} />

      {/* Camera Preview (Small/Hidden-ish) */}
      <div className="absolute top-4 right-4 w-48 h-36 glass rounded-xl overflow-hidden shadow-2xl z-10 opacity-60 hover:opacity-100 transition-opacity">
        <video 
          ref={videoRef} 
          className="w-full h-full object-cover mirror transform -scale-x-100" 
          autoPlay 
          muted 
          playsInline 
        />
        {!isCameraReady && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-white bg-black/50 animate-pulse">
            Initializing Camera...
          </div>
        )}
      </div>

      {/* Main UI Overlay */}
      <UI 
        config={config} 
        setConfig={setConfig} 
        onTemplateToggle={handleTemplateToggle} 
        interaction={interaction}
      />

      {/* Instructional Toast */}
      {!interaction.leftHand.isDetected && !interaction.rightHand.isDetected && isCameraReady && (
        <div className="absolute bottom-24 left-1/2 transform -translate-x-1/2 glass px-6 py-3 rounded-full text-sm font-medium animate-bounce z-20 pointer-events-none">
          👋 Wave your hands to interact
        </div>
      )}
    </div>
  );
};

export default App;
