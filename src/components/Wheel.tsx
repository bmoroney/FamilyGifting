import { useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import type { Participant, Assignment } from '../types';

interface WheelProps {
    currentUser: Participant;
    allSegments: Participant[];
    validCandidates: Participant[];
    onAssign: (assignment: Assignment) => void;
}

export const Wheel = ({ currentUser, allSegments, validCandidates, onAssign }: WheelProps) => {
    const [spinning, setSpinning] = useState(false);
    const controls = useAnimation();

    // Sound Effect Helper
    const playClickSound = () => {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;

        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        // Wood-block-ish click
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

        osc.start();
        osc.stop(ctx.currentTime + 0.1);
    };

    const handleSpin = async () => {
        if (spinning || validCandidates.length === 0) return;
        setSpinning(true);

        const randomIndex = Math.floor(Math.random() * validCandidates.length);
        const winner = validCandidates[randomIndex];

        // Find index in the VISUAL segments list
        const winnerIndex = allSegments.findIndex(p => p.id === winner.id);

        // If for some reason winner isn't in segments (shouldn't happen), fallback
        if (winnerIndex === -1) {
            console.error('Winner not found in segments!');
            setSpinning(false);
            return;
        }

        const segmentAngle = 360 / allSegments.length;

        // Animation Logic
        const spins = 8;
        // Target is based on the visual index
        const targetAngle = winnerIndex * segmentAngle + segmentAngle / 2;
        const targetCorrection = -targetAngle;
        const jitter = (Math.random() - 0.5) * segmentAngle * 0.5;
        const finalRotation = 360 * spins + targetCorrection + jitter;

        // Simulate clicking sound
        const duration = 5000;
        const startTime = Date.now();
        const clickInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            if (elapsed > duration) {
                clearInterval(clickInterval);
                return;
            }
            if (Math.random() > 0.7) playClickSound();
        }, 100);

        await controls.start({
            rotate: finalRotation,
            transition: {
                duration: 5,
                type: "spring",
                damping: 50,
                stiffness: 50,
                restDelta: 0.5 // Stop sooner (when rotation slows to <0.5)
            },
        });

        clearInterval(clickInterval);

        // No delay - instant reveal
        // await new Promise(resolve => setTimeout(resolve, 50));

        onAssign({
            giver_id: currentUser.id,
            receiver_id: winner.id,
        });
        setSpinning(false);
    };

    if (validCandidates.length === 0) {
        return (
            <div className="text-center card">
                <h3 className="text-2xl font-serif text-christmas-red mb-2">Uh oh!</h3>
                <p>No valid candidates left to pick!</p>
                <p className="text-sm text-gray-500 mt-2">(This shouldn't happen with our logic)</p>
            </div>
        );
    }

    const colors = ['#b91c1c', '#15803d', '#b45309', '#047857', '#991b1b'];

    return (
        <div className="flex flex-col items-center gap-8">
            <div className="relative w-80 h-80 md:w-96 md:h-96">
                {/* Pointer */}
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-20">
                    <div className="w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-t-[40px] border-t-christmas-gold drop-shadow-xl" />
                </div>

                {/* The Wheel */}
                <motion.div
                    className="w-full h-full rounded-full border-[6px] border-christmas-gold shadow-2xl overflow-hidden relative"
                    style={{
                        background: `conic-gradient(
                ${allSegments.map((_, i) => {
                            const start = (i / allSegments.length) * 100;
                            const end = ((i + 1) / allSegments.length) * 100;
                            const color = colors[i % colors.length];
                            return `${color} ${start}% ${end}%`;
                        }).join(', ')}
              )`
                    }}
                    animate={controls}
                >
                    {allSegments.map((p, i) => {
                        const angle = (360 / allSegments.length);
                        const rotation = i * angle + angle / 2;

                        return (
                            <div
                                key={p.id}
                                className="absolute top-0 left-1/2 w-[1px] h-1/2 origin-bottom flex flex-col justify-start items-center pt-4"
                                style={{
                                    transform: `rotate(${rotation}deg)`,
                                }}
                            >
                                <div className="flex flex-col items-center gap-1 -ml-10 w-20">
                                    {/* Increased size from w-12 h-12 to w-20 h-20 */}
                                    <img
                                        src={p.image}
                                        alt={p.name}
                                        className="w-16 h-16 md:w-20 md:h-20 rounded-full border-2 border-white object-cover shadow-sm bg-white"
                                        style={{ transform: `rotate(${-rotation}deg)` }}
                                    />
                                    <span className="text-white font-bold text-sm drop-shadow-md truncate w-full text-center bg-black/20 rounded px-1">
                                        {p.name}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </motion.div>

                {/* Center Decor */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 bg-white rounded-full shadow-inner flex items-center justify-center border-4 border-christmas-gold z-10">
                    <span className="text-3xl">🎄</span>
                </div>
            </div>

            <button
                onClick={handleSpin}
                disabled={spinning}
                className="btn-primary text-2xl px-12 py-4 shadow-xl border-4 border-christmas-gold disabled:opacity-50 disabled:grayscale transition-all transform hover:scale-105 active:scale-95"
            >
                {spinning ? 'Spinning...' : 'SPIN!'}
            </button>
        </div>
    );
};
