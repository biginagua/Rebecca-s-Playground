
import React from 'react';
import { ParticleConfig, ParticleTemplate, InteractionState } from '../types';

interface UIProps {
  config: ParticleConfig;
  setConfig: React.Dispatch<React.SetStateAction<ParticleConfig>>;
  onTemplateToggle: (template: ParticleTemplate) => void;
  interaction: InteractionState;
}

const UI: React.FC<UIProps> = ({ config, setConfig, onTemplateToggle, interaction }) => {
  return (
    <div className="absolute inset-x-0 bottom-0 p-8 flex flex-col md:flex-row items-end justify-between pointer-events-none gap-6">
      {/* Left Panel: Stats/Interactivity */}
      <div className="flex flex-col gap-3 pointer-events-auto">
        <div className="glass px-6 py-4 rounded-2xl flex flex-col gap-2">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white/50 mb-2">Hand Signal Status</h2>
          <div className="flex gap-4">
            <HandIndicator 
              label="Left Hand" 
              active={interaction.leftHand.isDetected} 
              tension={interaction.leftHand.tension} 
            />
            <HandIndicator 
              label="Right Hand" 
              active={interaction.rightHand.isDetected} 
              tension={interaction.rightHand.tension} 
            />
          </div>
        </div>
      </div>

      {/* Center: Template Controls */}
      <div className="flex-1 flex flex-col items-center gap-4 pointer-events-auto">
        <div className="glass p-2 rounded-full flex gap-1 shadow-2xl">
          {Object.values(ParticleTemplate).map((template) => (
            <button
              key={template}
              onClick={() => onTemplateToggle(template)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
                config.templates.includes(template)
                  ? 'bg-white text-black shadow-lg scale-105'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              {template.charAt(0).toUpperCase() + template.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Right Panel: Customization */}
      <div className="w-80 glass px-6 py-6 rounded-3xl flex flex-col gap-6 pointer-events-auto shadow-2xl">
        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-white/40 block mb-3">
            Particle Count: {config.particleCount.toLocaleString()}
          </label>
          <input
            type="range"
            min="1000"
            max="30000"
            step="1000"
            value={config.particleCount}
            onChange={(e) => setConfig({ ...config, particleCount: parseInt(e.target.value) })}
            className="w-full accent-white opacity-80 hover:opacity-100 cursor-pointer"
          />
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-widest text-white/40 block mb-3">
            Essence Color
          </label>
          <div className="flex gap-2">
            {['#00ccff', '#ff0066', '#ffcc00', '#ffffff', '#00ffcc', '#9d00ff'].map(c => (
              <button
                key={c}
                onClick={() => setConfig({ ...config, color: c })}
                className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                  config.color === c ? 'border-white scale-110 shadow-lg' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <input 
              type="color" 
              value={config.color} 
              onChange={(e) => setConfig({ ...config, color: e.target.value })}
              className="w-8 h-8 rounded-full bg-transparent border-none cursor-pointer p-0 overflow-hidden"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const HandIndicator: React.FC<{ label: string; active: boolean; tension: number }> = ({ label, active, tension }) => (
  <div className="flex flex-col items-center">
    <div className={`w-3 h-3 rounded-full mb-1 ${active ? 'bg-green-400 animate-pulse' : 'bg-red-500'}`} />
    <span className="text-[10px] uppercase font-bold text-white/30">{label}</span>
    {active && (
      <div className="mt-1 w-full h-1 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-blue-400 transition-all duration-75" style={{ width: `${tension * 100}%` }} />
      </div>
    )}
  </div>
);

export default UI;
