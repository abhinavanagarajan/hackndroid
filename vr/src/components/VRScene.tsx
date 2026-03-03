"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import { XR, createXRStore, useXR } from "@react-three/xr";
import * as THREE from "three";
import { Maximize2, Zap, Film } from "lucide-react";

// --- CONFIGURATION ---
const VIDEO_SOURCE = "/space_vr.mp4";
const AUDIO_SOURCE = "/space_vr_audio.mp3";
const store = createXRStore();

const VideoSphere = ({ src, audioSrc }: { src: string, audioSrc: string }) => {
    const session = useXR(state => state.session);

    // 1. Master Video Element (Muted)
    const [video] = useState(() => {
        const v = document.createElement("video");
        v.src = src;
        v.crossOrigin = "Anonymous";
        v.loop = true;
        v.muted = true; // Always muted as requested
        v.playsInline = true;
        return v;
    });

    // 2. Master Audio Element
    const [audio] = useState(() => {
        const a = document.createElement("audio");
        a.src = audioSrc;
        a.loop = true;
        return a;
    });

    // 3. High-Res Video Texture
    const sharedTexture = useMemo(() => {
        const tex = new THREE.VideoTexture(video);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.generateMipmaps = false;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        return tex;
    }, [video]);

    // 4. Playback Sync
    useEffect(() => {
        if (session) {
            video.play().catch(() => console.warn("Video play failed"));
            audio.play().catch(() => console.warn("Audio play failed"));
        } else {
            video.pause();
            audio.pause();
        }
    }, [session, video, audio]);

    return (
        <group rotation={[0, -Math.PI / 2, 0]}>
            {/* 
                EQUATOR-POLES MAPPING (Mono)
                This shader precisely remaps the Top half to the sphere's belt
                and the Bottom half to the sphere's poles.
            */}
            <mesh scale={[-1, 1, 1]}>
                <sphereGeometry args={[500, 128, 64]} />
                <meshBasicMaterial
                    map={sharedTexture}
                    side={THREE.BackSide}
                    onBeforeCompile={(shader) => {
                        shader.vertexShader = `
                            varying vec2 vCustomUv;
                            ${shader.vertexShader}
                        `.replace(
                            '#include <uv_vertex>',
                            `#include <uv_vertex>
                             vCustomUv = uv;`
                        );
                        shader.fragmentShader = `
                            varying vec2 vCustomUv;
                            ${shader.fragmentShader}
                        `.replace(
                            '#include <map_fragment>',
                            `
                            vec2 uv = vCustomUv;
                            vec2 finalUv;
                            
                            // MAPPING LOGIC:
                            // If Latitude is in the middle (0.25 to 0.75), use top half of MP4
                            // If Latitude is at poles, use bottom half of MP4
                            if (uv.y > 0.25 && uv.y < 0.75) {
                                float beltY = (uv.y - 0.25) * 2.0; 
                                finalUv = vec2(uv.x, beltY * 0.5 + 0.5);
                            } else {
                                float poleY = (uv.y <= 0.25) ? (uv.y * 4.0) : ((uv.y - 0.75) * 4.0);
                                finalUv = vec2(uv.x, poleY * 0.5);
                            }
                            
                            diffuseColor *= texture2D(map, finalUv);
                            `
                        );
                    }}
                />
            </mesh>
        </group>
    );
};

export default function App() {
    return (
        <div className="w-full h-screen bg-black font-sans relative overflow-hidden">
            {/* Premium UI Overlay */}
            <div className="absolute inset-x-0 top-0 p-12 flex justify-between items-start z-50 pointer-events-none">
                <div className="flex items-center gap-6">
                    <div className="p-4 bg-indigo-600 rounded-3xl shadow-2xl">
                        <Film className="text-white w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-white text-3xl font-black italic tracking-tighter uppercase leading-none">Space_Capsule.360</h1>
                        <p className="text-indigo-400 text-[10px] uppercase font-bold tracking-widest mt-2">Equator/Pole Projection Mode</p>
                    </div>
                </div>

                <button
                    onClick={() => store.enterVR()}
                    className="pointer-events-auto bg-white text-black px-12 py-6 rounded-[2.5rem] font-black italic text-lg shadow-2xl hover:bg-indigo transition-all active:scale-95"
                >
                    <Maximize2 size={24} />
                    LAUNCH VR
                </button>
            </div>

            <Canvas gl={{ antialias: true }} camera={{ position: [0, 0, 0.1], fov: 90 }}>
                <XR store={store}>
                    <VideoSphere src={VIDEO_SOURCE} audioSrc={AUDIO_SOURCE} />
                    <OrbitControls rotateSpeed={-0.4} enableZoom={false} enablePan={false} />
                </XR>
            </Canvas>

            <div className="absolute bottom-12 inset-x-0 flex flex-col items-center gap-6 pointer-events-none z-50">
                <div className="px-8 py-4 bg-indigo-500/10 backdrop-blur-3xl rounded-full border border-indigo-500/20 flex items-center gap-4 text-indigo-400 text-[10px] font-bold uppercase tracking-widest">
                    <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" />
                    Polar Cap Mapping Active
                </div>
            </div>
        </div>
    );
}