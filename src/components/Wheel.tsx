import { useEffect, useRef, useState } from 'react';
import { animate, motion, useAnimate, useMotionValue, type AnimationPlaybackControls } from 'framer-motion';
import type { Participant } from '../types';
import { tick, whoosh } from '../lib/sound';

interface WheelProps {
    allSegments: Participant[];
    onSpin: () => Promise<string | null>; // asks the server to pick; returns the receiver's id
    onDone: (receiverId: string) => void;
    onSpinningChange?: (spinning: boolean) => void;
}

const R = 170; // radius of the wedges, in SVG units (viewBox is ±210)
const RIM_BULBS = 28;
const BULB_COLORS = ['#ff3b3b', '#ffc83d', '#2ee86a', '#3bb4ff', '#ff6bd6'];

/** Point on a circle, angle in degrees clockwise from 12 o'clock. */
const polar = (deg: number, r: number) => {
    const rad = (deg * Math.PI) / 180;
    return [r * Math.sin(rad), -r * Math.cos(rad)];
};

const wedgePath = (from: number, to: number) => {
    const [x0, y0] = polar(from, R);
    const [x1, y1] = polar(to, R);
    return `M0,0 L${x0},${y0} A${R},${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x1},${y1} Z`;
};

/** Red and green alternate; with an odd count, the last wedge is peppermint white so no two neighbors match. */
const wedgeColor = (i: number, n: number) =>
    n % 2 === 1 && i === n - 1 ? '#fff6e0' : i % 2 === 0 ? '#e11d2e' : '#14a44d';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const Wheel = ({ allSegments, onSpin, onDone, onSpinningChange }: WheelProps) => {
    const [spinning, setSpinning] = useState(false);
    const [landedId, setLandedId] = useState<string | null>(null);
    const rotation = useMotionValue(0);
    const idle = useRef<AnimationPlaybackControls | null>(null);
    const [flapper, animateFlapper] = useAnimate();

    const n = allSegments.length;
    const seg = 360 / n;

    // Lazy drift while waiting, so the wheel never looks dead.
    useEffect(() => {
        if (reducedMotion()) return;
        idle.current = animate(rotation, rotation.get() + 360, { duration: 50, ease: 'linear', repeat: Infinity });
        return () => idle.current?.stop();
    }, [rotation]);

    // Click and flick the pointer each time a peg passes it.
    useEffect(() => {
        let lastPeg = Math.floor(rotation.get() / seg);
        let lastClick = 0;
        return rotation.on('change', v => {
            const peg = Math.floor(v / seg);
            if (peg === lastPeg) return;
            lastPeg = peg;
            const now = performance.now();
            if (now - lastClick < 35) return;
            lastClick = now;
            tick();
            if (flapper.current) animateFlapper(flapper.current, { rotate: [0, v > 0 ? -28 : 28, 0] }, { duration: 0.12 });
        });
    }, [rotation, seg, flapper, animateFlapper]);

    const setBusy = (busy: boolean) => {
        setSpinning(busy);
        onSpinningChange?.(busy);
    };

    const handleSpin = async () => {
        if (spinning) return;
        setBusy(true);
        idle.current?.stop();
        whoosh();

        // Wind back for drama while the server makes the pick.
        const start = rotation.get();
        const [winnerId] = await Promise.all([
            onSpin(),
            animate(rotation, start - 30, { duration: 0.6, ease: 'easeOut' }),
        ]);

        const winnerIndex = allSegments.findIndex(p => p.id === winnerId);
        if (!winnerId || winnerIndex === -1) {
            await animate(rotation, start, { duration: 0.4 });
            setBusy(false);
            return;
        }

        // Land with the winner's wedge under the pointer, a little off-center so it looks natural.
        const center = winnerIndex * seg + seg / 2;
        const jitter = (Math.random() - 0.5) * seg * 0.6;
        const now = rotation.get();
        const offset = ((((-center + jitter) - now) % 360) + 360) % 360;
        await animate(rotation, now + 360 * 8 + offset, {
            duration: reducedMotion() ? 1 : 7.5,
            ease: [0.1, 0.7, 0.12, 1],
        });

        setLandedId(winnerId);
        setTimeout(() => {
            setBusy(false);
            onDone(winnerId);
        }, 1600);
    };

    return (
        <div className="flex flex-col items-center gap-6">
            <div className="relative w-[min(92vw,440px)] aspect-square">
                {/* Glow behind the wheel */}
                <div className={`absolute inset-[-6%] rounded-full blur-2xl transition-opacity duration-700 bg-[radial-gradient(circle,#ffc83d_0%,#e11d2e55_45%,transparent_70%)] ${spinning ? 'opacity-90' : 'opacity-40'}`} />

                {/* Spinning part: wedges, faces, names and pegs */}
                <motion.div className="absolute inset-0" style={{ rotate: rotation }}>
                    <svg viewBox="-210 -210 420 420" className="w-full h-full overflow-visible">
                        <defs>
                            <pattern id="peppermint" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                <rect width="7" height="14" fill="#ffffff" opacity="0.16" />
                            </pattern>
                            <pattern id="candy" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                                <rect width="5" height="14" fill="#e11d2e" opacity="0.35" />
                            </pattern>
                        </defs>

                        {allSegments.map((p, i) => {
                            const color = wedgeColor(i, n);
                            const path = wedgePath(i * seg, (i + 1) * seg);
                            return (
                                <g key={p.id}>
                                    <path d={path} fill={color} stroke="#fff" strokeWidth="2" />
                                    <path d={path} fill={color === '#fff6e0' ? 'url(#candy)' : 'url(#peppermint)'} />
                                    {landedId === p.id && (
                                        <motion.path
                                            d={path}
                                            fill="#fff"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: [0, 0.75, 0, 0.75, 0, 0.75, 0.2] }}
                                            transition={{ duration: 1.4 }}
                                        />
                                    )}
                                </g>
                            );
                        })}

                        {/* Faces and names, upright when their wedge reaches the pointer */}
                        {allSegments.map((p, i) => (
                            <g key={p.id} transform={`rotate(${i * seg + seg / 2})`}>
                                <image href={p.image} x={-32} y={-R + 24} width={64} height={96} preserveAspectRatio="xMidYMin meet" />
                                <text
                                    y={-R + 34}
                                    textAnchor="middle"
                                    className="font-sans font-bold"
                                    fontSize="15"
                                    fill={wedgeColor(i, n) === '#fff6e0' ? '#8f0d1a' : '#fff'}
                                    stroke={wedgeColor(i, n) === '#fff6e0' ? '#fff' : '#0006'}
                                    strokeWidth="3"
                                    paintOrder="stroke"
                                >
                                    {p.name}
                                </text>
                            </g>
                        ))}

                        {/* Pegs between wedges */}
                        {allSegments.map((_, i) => {
                            const [x, y] = polar(i * seg, R - 6);
                            return <circle key={i} cx={x} cy={y} r="5" fill="#ffc83d" stroke="#8f0d1a" strokeWidth="1.5" />;
                        })}
                    </svg>
                </motion.div>

                {/* Fixed candy-cane rim with chasing lights */}
                <svg viewBox="-210 -210 420 420" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none">
                    <circle r="186" fill="none" stroke="#fff" strokeWidth="26" />
                    <circle r="186" fill="none" stroke="#e11d2e" strokeWidth="26" strokeDasharray="14 14" />
                    <circle r="199" fill="none" stroke="#0d5c2e" strokeWidth="3" />
                    <circle r="173" fill="none" stroke="#0d5c2e" strokeWidth="3" />
                    {Array.from({ length: RIM_BULBS }, (_, i) => {
                        const [x, y] = polar((i * 360) / RIM_BULBS, 186);
                        const color = BULB_COLORS[i % BULB_COLORS.length];
                        return (
                            <circle
                                key={i}
                                cx={x}
                                cy={y}
                                r="6"
                                fill={color}
                                className="bulb"
                                style={{
                                    color,
                                    animationDelay: `${(i % 4) * (spinning ? 0.06 : 0.35)}s`,
                                    ['--blink' as string]: spinning ? '0.25s' : '1.4s',
                                }}
                            />
                        );
                    })}
                </svg>

                {/* Pointer: a star with a flapper that kicks on each peg */}
                <div className="absolute left-1/2 -top-[7%] -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
                    <span className="text-5xl drop-shadow-[0_0_12px_#ffc83d]">⭐</span>
                    <div ref={flapper} className="-mt-3" style={{ transformOrigin: '50% 0' }}>
                        <svg width="34" height="46" viewBox="0 0 34 46">
                            <path d="M2,0 L32,0 L17,44 Z" fill="#ffc83d" stroke="#8f0d1a" strokeWidth="3" strokeLinejoin="round" />
                        </svg>
                    </div>
                </div>

                {/* Ripples and a gold halo calling attention to the button */}
                {!spinning && !landedId && (
                    <>
                        {[0, 0.8].map(delay => (
                            <motion.div
                                key={delay}
                                className="absolute left-1/2 top-1/2 -ml-[15%] -mt-[15%] w-[30%] h-[30%] rounded-full border-4 border-christmas-gold pointer-events-none z-10"
                                initial={{ scale: 1, opacity: 0.9 }}
                                animate={{ scale: 1.9, opacity: 0 }}
                                transition={{ duration: 1.6, delay, repeat: Infinity, ease: 'easeOut' }}
                            />
                        ))}
                    </>
                )}

                {/* The big red button in the middle */}
                <motion.button
                    onClick={handleSpin}
                    disabled={spinning}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.88 }}
                    animate={spinning ? { rotate: 360 } : { scale: [1, 1.1, 1] }}
                    transition={spinning ? { duration: 1, repeat: Infinity, ease: 'linear' } : { duration: 0.9, repeat: Infinity }}
                    className="candy-border absolute left-1/2 top-1/2 -ml-[15%] -mt-[15%] w-[30%] h-[30%] rounded-full z-10 shadow-[0_0_0_4px_#ffc83d,0_0_40px_10px_#ffc83d99] flex items-center justify-center text-white font-display font-bold text-4xl md:text-5xl leading-none drop-shadow disabled:cursor-wait"
                    aria-label="Spin the wheel"
                >
                    {spinning ? '🎄' : 'SPIN!'}
                </motion.button>
            </div>

            {!spinning && !landedId && (
                <motion.p
                    animate={{ y: [0, -8, 0] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    className="-mt-2 title-glow text-3xl"
                >
                    👆 Tap SPIN!
                </motion.p>
            )}
        </div>
    );
};
