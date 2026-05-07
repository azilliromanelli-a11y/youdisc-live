import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  level: number; // 0.0 to 1.0
  isActive: boolean;
}

const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ level, isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    // Visualizer parameters
    const bars = 5;
    const gap = 8;
    const barWidth = (canvas.width - (gap * (bars - 1))) / bars;
    
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (!isActive) {
        // Draw idle state (small dots)
        ctx.fillStyle = '#475569';
        for (let i = 0; i < bars; i++) {
          const x = i * (barWidth + gap);
          const height = 4;
          const y = (canvas.height - height) / 2;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, height, 2);
          ctx.fill();
        }
        return;
      }

      // Dynamic drawing
      const center = canvas.height / 2;
      
      for (let i = 0; i < bars; i++) {
        // Create a wave effect based on level and time
        const t = Date.now() / 200;
        // Base height plus dynamic height from audio level
        const dynamicScale = Math.max(0.1, level * 5); 
        const wave = Math.sin(t + i) * 0.5 + 0.5; // 0 to 1
        const height = Math.min(canvas.height, 10 + (wave * 30 * dynamicScale) + (Math.random() * 10 * dynamicScale));

        const x = i * (barWidth + gap);
        const y = center - (height / 2);
        
        // Gradient for active state
        const gradient = ctx.createLinearGradient(0, y, 0, y + height);
        gradient.addColorStop(0, '#60a5fa'); // Blue 400
        gradient.addColorStop(1, '#3b82f6'); // Blue 500

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, height, 4);
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [level, isActive]);

  return (
    <canvas 
      ref={canvasRef} 
      width={120} 
      height={60} 
      className="mx-auto"
    />
  );
};

export default AudioVisualizer;
