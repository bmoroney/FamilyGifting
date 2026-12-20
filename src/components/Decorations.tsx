import { useEffect, useRef } from 'react';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Snow falling behind everything, drawn on one canvas. */
export function Snow() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const g = canvas?.getContext('2d');
        if (!canvas || !g || reducedMotion()) return;

        let w = 0, h = 0, frame = 0;
        const resize = () => {
            w = canvas.width = window.innerWidth;
            h = canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        const flakes = Array.from({ length: 140 }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            r: Math.random() * 2.6 + 0.8,
            speed: Math.random() * 0.8 + 0.4,
            drift: Math.random() * 2 * Math.PI,
        }));

        const draw = () => {
            g.clearRect(0, 0, w, h);
            g.fillStyle = 'rgba(255,255,255,0.85)';
            for (const f of flakes) {
                f.y += f.speed;
                f.drift += 0.01;
                f.x += Math.sin(f.drift) * 0.5;
                if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
                g.beginPath();
                g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                g.fill();
            }
            frame = requestAnimationFrame(draw);
        };
        draw();

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-0" aria-hidden />;
}

const BULB_COLORS = ['#ff3b3b', '#ffc83d', '#2ee86a', '#3bb4ff', '#ff6bd6'];

/** A sagging string of twinkling Christmas lights across the top of the page. */
export function StringLights({ fast = false }: { fast?: boolean }) {
    const count = 18;
    return (
        <div className="fixed top-0 inset-x-0 h-16 pointer-events-none z-30" aria-hidden>
            <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                <path d="M0,8 Q250,40 500,8 T1000,8" stroke="#1a3324" strokeWidth="3" fill="none" />
            </svg>
            <div className="absolute inset-0 flex justify-between px-2">
                {Array.from({ length: count }, (_, i) => {
                    const x = (i + 0.5) / count;
                    // Follow the wire's two sags so the bulbs hang from it.
                    const sag = Math.sin(x * Math.PI * 2 - Math.PI / 2) * -0.5 + 0.5;
                    const color = BULB_COLORS[i % BULB_COLORS.length];
                    return (
                        <span
                            key={i}
                            className="bulb block w-3 h-5 rounded-b-full"
                            style={{
                                marginTop: 6 + sag * 26,
                                background: color,
                                color,
                                animationDelay: `${(i % 5) * (fast ? 0.08 : 0.3)}s`,
                                ['--blink' as string]: fast ? '0.4s' : '1.6s',
                            }}
                        />
                    );
                })}
            </div>
        </div>
    );
}

/** Snow drifts piled along the bottom of the screen. */
export function SnowDrifts() {
    return (
        <svg viewBox="0 0 1000 80" preserveAspectRatio="none" className="absolute bottom-0 inset-x-0 w-full h-16 pointer-events-none z-0" aria-hidden>
            <path d="M0,50 Q120,10 250,45 T520,40 T780,30 T1000,45 L1000,80 L0,80 Z" fill="#e8f1ff" />
            <path d="M0,65 Q160,40 330,62 T700,58 T1000,60 L1000,80 L0,80 Z" fill="#fff" />
        </svg>
    );
}
