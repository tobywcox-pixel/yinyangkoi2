import React, { useEffect, useRef, useMemo } from 'react';

interface KoiBackgroundProps {
  theme?: 'dark' | 'light';
  paused?: boolean;
  color?: string;
}

class Koi {
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  color: string;
  spotColor: string;
  turnSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  tailAngle: number;

  constructor(w: number, h: number, overrideColor?: string) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.angle = Math.random() * Math.PI * 2;
    this.speed = 0.5 + Math.random() * 1.5;
    this.size = 40 + Math.random() * 60;
    
    // Japanese Koi Colors
    const types = ['kohaku', 'tancho', 'karasu', 'shiro'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    switch(type) {
      case 'kohaku': // White with red spots
        this.color = '#F5F3EE';
        this.spotColor = overrideColor || '#FF3B30';
        break;
      case 'tancho': // White with single red spot on head
        this.color = '#F5F3EE';
        this.spotColor = overrideColor || '#FF3B30';
        break;
      case 'karasu': // Black
        this.color = '#1A1A1A';
        this.spotColor = '#000000';
        break;
      case 'shiro': // White/Silver
        this.color = '#E0E0E0';
        this.spotColor = '#C0C0C0';
        break;
      default:
        this.color = '#F5F3EE';
        this.spotColor = overrideColor || '#FF3B30';
    }

    this.turnSpeed = (Math.random() - 0.5) * 0.02;
    this.wobble = 0;
    this.wobbleSpeed = 0.05 + Math.random() * 0.05;
    this.tailAngle = 0;
  }

  update(w: number, h: number) {
    this.angle += this.turnSpeed;
    if (Math.random() > 0.98) {
      this.turnSpeed = (Math.random() - 0.5) * 0.02;
    }

    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;

    // Wrap around
    const margin = this.size * 2;
    if (this.x < -margin) this.x = w + margin;
    if (this.x > w + margin) this.x = -margin;
    if (this.y < -margin) this.y = h + margin;
    if (this.y > h + margin) this.y = -margin;

    this.wobble += this.wobbleSpeed;
    this.tailAngle = Math.sin(this.wobble) * 0.5;
  }

  draw(ctx: CanvasRenderingContext2D, isMobile: boolean) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Shadow - only on desktop for performance
    if (!isMobile) {
      ctx.shadowBlur = 15;
      ctx.shadowColor = 'rgba(0,0,0,0.3)';
      ctx.shadowOffsetX = 5;
      ctx.shadowOffsetY = 5;
    }

    // Body (Stylized teardrop shape)
    ctx.beginPath();
    ctx.fillStyle = this.color;
    
    // Main body
    ctx.moveTo(this.size * 0.5, 0);
    ctx.bezierCurveTo(
      this.size * 0.3, -this.size * 0.25,
      -this.size * 0.3, -this.size * 0.15,
      -this.size * 0.6, 0
    );
    ctx.bezierCurveTo(
      -this.size * 0.3, this.size * 0.15,
      this.size * 0.3, this.size * 0.25,
      this.size * 0.5, 0
    );
    ctx.fill();

    // Spots (Ancient Japan style - irregular)
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = this.spotColor;
    
    // Random-ish spots based on koi type
    if (this.spotColor !== this.color) {
      ctx.beginPath();
      ctx.arc(this.size * 0.2, -this.size * 0.05, this.size * 0.15, 0, Math.PI * 2);
      ctx.arc(-this.size * 0.1, this.size * 0.08, this.size * 0.12, 0, Math.PI * 2);
      ctx.arc(-this.size * 0.4, -this.size * 0.02, this.size * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Fins
    ctx.fillStyle = this.color;
    ctx.globalAlpha = 0.6;
    
    // Left Fin
    ctx.beginPath();
    ctx.moveTo(this.size * 0.1, -this.size * 0.1);
    ctx.quadraticCurveTo(this.size * 0.2, -this.size * 0.4, -this.size * 0.1, -this.size * 0.3);
    ctx.fill();

    // Right Fin
    ctx.beginPath();
    ctx.moveTo(this.size * 0.1, this.size * 0.1);
    ctx.quadraticCurveTo(this.size * 0.2, this.size * 0.4, -this.size * 0.1, this.size * 0.3);
    ctx.fill();

    // Tail
    ctx.save();
    ctx.translate(-this.size * 0.6, 0);
    ctx.rotate(this.tailAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-this.size * 0.3, -this.size * 0.3, -this.size * 0.5, -this.size * 0.1);
    ctx.lineTo(-this.size * 0.5, this.size * 0.1);
    ctx.quadraticCurveTo(-this.size * 0.3, this.size * 0.3, 0, 0);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}

const KoiBackground = React.memo(function KoiBackground({ 
  theme = 'dark',
  paused = false,
  color
}: KoiBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const koiRef = useRef<Koi[]>([]);
  const isMobileRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false }); // Optimization: disable alpha if possible
    if (!ctx) return;

    let animationFrameId: number;
    isMobileRef.current = window.innerWidth < 768;
    
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      isMobileRef.current = window.innerWidth < 768;
      
      // Initialize or re-initialize koi
      if (koiRef.current.length === 0) {
        const baseCount = isMobileRef.current ? 3 : 4;
        const count = Math.floor((window.innerWidth * window.innerHeight) / (isMobileRef.current ? 250000 : 150000)) + baseCount;
        koiRef.current = Array.from({ length: count }, () => new Koi(canvas.width, canvas.height, color));
      }
    };

    window.addEventListener('resize', resize);
    resize();

    const draw = () => {
      if (paused) {
        animationFrameId = requestAnimationFrame(draw);
        return;
      }

      // Background Water
      const bgColor = theme === 'dark' ? '#0A0A0A' : '#F5F3EE';
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle Water Ripples (Ancient style) - Simplified on mobile
      const rippleCount = isMobileRef.current ? 2 : 5;
      ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      ctx.lineWidth = 1;
      const time = Date.now() * 0.001;
      
      for (let i = 0; i < rippleCount; i++) {
        ctx.beginPath();
        const y = (canvas.height / rippleCount) * i + Math.sin(time + i) * 20;
        ctx.moveTo(0, y);
        const step = isMobileRef.current ? 100 : 50;
        for (let x = 0; x < canvas.width; x += step) {
          ctx.quadraticCurveTo(
            x + step/2, y + Math.sin(time + x * 0.01) * 30,
            x + step, y
          );
        }
        ctx.stroke();
      }

      // Update and Draw Koi
      const isMobile = isMobileRef.current;
      koiRef.current.forEach(koi => {
        koi.update(canvas.width, canvas.height);
        koi.draw(ctx, isMobile);
      });

      animationFrameId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [theme, paused, color]);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
      />
      
      {/* Subtle Grain Texture - only on desktop for performance */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay hidden md:block">
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <filter id="noiseFilterKoi">
            <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#noiseFilterKoi)" />
        </svg>
      </div>
    </div>
  );
});

export default KoiBackground;
