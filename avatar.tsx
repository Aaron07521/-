import { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

interface Position {
  x: number;
  y: number;
}

interface Grass {
  id: number;
  x: number;
  y: number;
  eaten: boolean;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameOver'>('menu');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [sheepPos, setSheepPos] = useState<Position>({ x: 400, y: 300 });
  const [sheepSize, setSheepSize] = useState(40);
  const [grassList, setGrassList] = useState<Grass[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mousePos, setMousePos] = useState<Position>({ x: 400, y: 300 });
  const [sheepDirection, setSheepDirection] = useState(1);
  const [isMoving, setIsMoving] = useState(false);
  const grassIdRef = useRef<number>(0);
  const particleIdRef = useRef<number>(0);

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 600;
  const GRASS_COUNT = 15;
  const SHEEP_SPEED = 3;
  const EAT_DISTANCE = 35;

  // Generate random grass
  const generateGrass = useCallback((): Grass => {
    grassIdRef.current += 1;
    return {
      id: grassIdRef.current,
      x: Math.random() * (CANVAS_WIDTH - 60) + 30,
      y: Math.random() * (CANVAS_HEIGHT - 60) + 30,
      eaten: false,
    };
  }, []);

  // Initialize grass
  const initGrass = useCallback(() => {
    const newGrass: Grass[] = [];
    for (let i = 0; i < GRASS_COUNT; i++) {
      newGrass.push(generateGrass());
    }
    setGrassList(newGrass);
  }, [generateGrass]);

  // Create particles effect
  const createParticles = useCallback((x: number, y: number) => {
    const newParticles: Particle[] = [];
    const colors = ['#4ade80', '#22c55e', '#16a34a', '#86efac'];
    for (let i = 0; i < 8; i++) {
      particleIdRef.current += 1;
      newParticles.push({
        id: particleIdRef.current,
        x,
        y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 30,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  }, []);

  // Start game
  const startGame = () => {
    setGameState('playing');
    setScore(0);
    setTimeLeft(60);
    setSheepPos({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 });
    setSheepSize(40);
    setParticles([]);
    initGrass();
  };

  // Game over
  const gameOver = () => {
    setGameState('gameOver');
  };

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  // Handle touch move
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    setMousePos({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    });
  };

  // Game loop
  useEffect(() => {
    if (gameState !== 'playing') return;

    const gameLoop = () => {
      // Move sheep towards mouse
      setSheepPos(prev => {
        const dx = mousePos.x - prev.x;
        const dy = mousePos.y - prev.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 5) {
          setIsMoving(true);
          const moveX = (dx / distance) * Math.min(distance, SHEEP_SPEED);
          const moveY = (dy / distance) * Math.min(distance, SHEEP_SPEED);
          
          // Update direction
          if (moveX > 0) setSheepDirection(1);
          else if (moveX < 0) setSheepDirection(-1);
          
          return {
            x: Math.max(sheepSize/2, Math.min(CANVAS_WIDTH - sheepSize/2, prev.x + moveX)),
            y: Math.max(sheepSize/2, Math.min(CANVAS_HEIGHT - sheepSize/2, prev.y + moveY)),
          };
        } else {
          setIsMoving(false);
        }
        return prev;
      });

      // Check collision with grass
      setGrassList(prev => {
        return prev.map(grass => {
          if (grass.eaten) return grass;
          
          const dx = sheepPos.x - grass.x;
          const dy = sheepPos.y - grass.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < EAT_DISTANCE + sheepSize/4) {
            setScore(s => s + 10);
            setSheepSize(s => Math.min(s + 1, 60));
            createParticles(grass.x, grass.y);
            return generateGrass();
          }
          return grass;
        });
      });

      // Update particles
      setParticles(prev => 
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 1,
          }))
          .filter(p => p.life > 0)
      );

      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [gameState, mousePos, sheepPos, sheepSize, generateGrass, createParticles]);

  // Timer
  useEffect(() => {
    if (gameState !== 'playing') return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          gameOver();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  // Draw game
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw grass pattern background
    ctx.fillStyle = '#bbf7d0';
    for (let i = 0; i < CANVAS_WIDTH; i += 40) {
      for (let j = 0; j < CANVAS_HEIGHT; j += 40) {
        ctx.beginPath();
        ctx.arc(i + 20, j + 20, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (gameState === 'playing' || gameState === 'gameOver') {
      // Draw grass
      grassList.forEach(grass => {
        if (!grass.eaten) {
          // Grass tuft
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.ellipse(grass.x, grass.y, 8, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.ellipse(grass.x - 5, grass.y + 2, 5, 10, -0.3, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.beginPath();
          ctx.ellipse(grass.x + 5, grass.y + 2, 5, 10, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Draw particles
      particles.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 30;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Draw sheep
      const bounce = isMoving ? Math.sin(Date.now() / 100) * 3 : 0;
      
      // Sheep body (fluffy cloud shape)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      
      // Main body circles
      const circles = [
        { x: 0, y: bounce, r: sheepSize * 0.5 },
        { x: -sheepSize * 0.3, y: bounce - sheepSize * 0.2, r: sheepSize * 0.35 },
        { x: sheepSize * 0.3, y: bounce - sheepSize * 0.2, r: sheepSize * 0.35 },
        { x: -sheepSize * 0.2, y: bounce + sheepSize * 0.2, r: sheepSize * 0.3 },
        { x: sheepSize * 0.2, y: bounce + sheepSize * 0.2, r: sheepSize * 0.3 },
      ];
      
      circles.forEach(circle => {
        ctx.beginPath();
        ctx.arc(
          sheepPos.x + circle.x * sheepDirection,
          sheepPos.y + circle.y,
          circle.r,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
      });

      // Sheep face
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(
        sheepPos.x + sheepSize * 0.35 * sheepDirection,
        sheepPos.y + bounce,
        sheepSize * 0.25,
        sheepSize * 0.3,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = '#1f2937';
      const eyeOffsetX = sheepDirection > 0 ? sheepSize * 0.25 : -sheepSize * 0.35;
      ctx.beginPath();
      ctx.arc(sheepPos.x + eyeOffsetX, sheepPos.y + bounce - 5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sheepPos.x + eyeOffsetX + 12 * sheepDirection, sheepPos.y + bounce - 5, 4, 0, Math.PI * 2);
      ctx.fill();

      // Eye shine
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sheepPos.x + eyeOffsetX + 1, sheepPos.y + bounce - 6, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sheepPos.x + eyeOffsetX + 12 * sheepDirection + 1, sheepPos.y + bounce - 6, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Nose
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(
        sheepPos.x + (sheepDirection > 0 ? sheepSize * 0.45 : -sheepSize * 0.15),
        sheepPos.y + bounce + 8,
        4,
        3,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Legs
      ctx.fillStyle = '#fde68a';
      const legOffset = isMoving ? Math.sin(Date.now() / 80) * 5 : 0;
      const legs = [
        { x: -sheepSize * 0.25, y: sheepSize * 0.4, offset: legOffset },
        { x: sheepSize * 0.25, y: sheepSize * 0.4, offset: -legOffset },
        { x: -sheepSize * 0.15, y: sheepSize * 0.4, offset: -legOffset },
        { x: sheepSize * 0.15, y: sheepSize * 0.4, offset: legOffset },
      ];
      
      legs.forEach(leg => {
        ctx.fillRect(
          sheepPos.x + leg.x * sheepDirection - 4,
          sheepPos.y + leg.y + bounce + leg.offset,
          8,
          15
        );
      });
    }
  }, [gameState, sheepPos, sheepSize, grassList, particles, isMoving, sheepDirection]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-100 to-green-200 flex flex-col items-center justify-center p-4">
      {/* Logo */}
      <div className="mb-4">
        <img 
          src="/logo.png" 
          alt="小羊吃草" 
          className="w-24 h-24 md:w-32 md:h-32 object-contain drop-shadow-lg"
        />
      </div>

      {/* Title */}
      <h1 className="text-3xl md:text-4xl font-bold text-green-800 mb-4 drop-shadow-sm">
        🐑 小羊吃草 🌿
      </h1>

      {/* Game Container */}
      <div className="relative bg-white rounded-2xl shadow-2xl p-2 md:p-4">
        {/* Score and Time */}
        {gameState === 'playing' && (
          <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
            <div className="bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
              <span className="text-green-700 font-bold">得分: {score}</span>
            </div>
            <div className="bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
              <span className="text-orange-600 font-bold">时间: {timeLeft}s</span>
            </div>
          </div>
        )}

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onMouseMove={handleMouseMove}
          onTouchMove={handleTouchMove}
          className="rounded-xl cursor-crosshair max-w-full h-auto"
          style={{ maxWidth: '100%', width: '100%', height: 'auto' }}
        />

        {/* Menu Overlay */}
        {gameState === 'menu' && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center">
            <div className="bg-white rounded-2xl p-8 shadow-2xl text-center max-w-sm mx-4">
              <div className="text-6xl mb-4">🐑</div>
              <h2 className="text-2xl font-bold text-green-800 mb-2">准备好了吗？</h2>
              <p className="text-gray-600 mb-6">
                移动鼠标控制小羊吃草<br/>
                吃得越多，小羊越大！
              </p>
              <button
                onClick={startGame}
                className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-full transition-all transform hover:scale-105 shadow-lg"
              >
                开始游戏
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === 'gameOver' && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center">
            <div className="bg-white rounded-2xl p-8 shadow-2xl text-center max-w-sm mx-4">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-green-800 mb-2">游戏结束！</h2>
              <p className="text-gray-600 mb-2">最终得分</p>
              <p className="text-4xl font-bold text-green-600 mb-6">{score}</p>
              <button
                onClick={startGame}
                className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-8 rounded-full transition-all transform hover:scale-105 shadow-lg"
              >
                再玩一次
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="mt-6 text-center text-green-700">
        <p className="text-sm md:text-base">
          💡 提示：移动鼠标或手指来控制小羊移动，吃掉草地上的草！
        </p>
      </div>

      {/* Footer */}
      <div className="mt-4 text-green-600 text-xs">
        咩~ 小羊吃草游戏
      </div>
    </div>
  );
}

export default App;
