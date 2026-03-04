import React, { useRef, useState, useEffect } from 'react';
import * as faceapi from 'face-api.js';
import axios from 'axios';
import { ShieldCheck, ShieldAlert, Loader2, X, Fingerprint, RefreshCw, Lightbulb } from 'lucide-react';

const THRESHOLD = 0.62; // More tolerant threshold for single-frame variance
const NUM_SAMPLES = 3;  // Number of descriptor samples to average for accuracy

const BioAuthModal = ({ onSuccess, onClose, title }) => {
    const videoRef = useRef();
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [users, setUsers] = useState([]);
    const [status, setStatus] = useState({ type: '', message: '' });
    const [isScanning, setIsScanning] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [showTips, setShowTips] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);

    useEffect(() => {
        const loadModels = async () => {
            const MODEL_URL = '/models';
            try {
                await Promise.all([
                    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
                ]);
                setModelsLoaded(true);
                startVideo();
            } catch (err) {
                console.error(err);
                setStatus({ type: 'danger', message: 'AI Engine Error — Try refreshing the page' });
            }
        };
        loadModels();
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await axios.get('/api/users');
            setUsers(res.data);
        } catch (err) {
            console.error('Failed to fetch users', err);
        }
    };

    const startVideo = () => {
        navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
            .then(stream => {
                if (videoRef.current) videoRef.current.srcObject = stream;
            })
            .catch(() => setStatus({ type: 'danger', message: 'Camera access denied — Please allow camera access' }));
    };

    // Capture a single enhanced descriptor from the video feed
    const captureOneDescriptor = async (video) => {
        const configs = [
            { options: new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }) },
            { options: new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 }) },
            { options: new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.2 }) },
        ];

        const boostCanvas = document.createElement('canvas');
        boostCanvas.width = 640;
        boostCanvas.height = 480;
        const ctx = boostCanvas.getContext('2d');

        for (let attempt = 0; attempt < 10; attempt++) {
            // Cycle through different brightnesses to handle varied lighting conditions
            const brightness = 1.2 + (attempt % 3) * 0.1;
            const contrast = 1.2 + (attempt % 3) * 0.1;
            ctx.filter = `brightness(${brightness}) contrast(${contrast}) saturate(1.1)`;
            ctx.drawImage(video, 0, 0, 640, 480);

            for (const config of configs) {
                const det = await faceapi
                    .detectSingleFace(boostCanvas, config.options)
                    .withFaceLandmarks()
                    .withFaceDescriptor();
                if (det) return det.descriptor;
            }
            await new Promise(r => setTimeout(r, 150));
        }
        return null;
    };

    // Average multiple Float32Array descriptors element-wise for noise reduction
    const averageDescriptors = (descriptors) => {
        const len = descriptors[0].length;
        const avg = new Float32Array(len);
        for (let i = 0; i < len; i++) {
            avg[i] = descriptors.reduce((sum, d) => sum + d[i], 0) / descriptors.length;
        }
        return avg;
    };

    const handleAuthenticate = async () => {
        if (!modelsLoaded || isScanning) return;
        setIsScanning(true);
        setShowTips(false);
        setScanProgress(0);
        setStatus({ type: 'info', message: 'Initializing biometric scan...' });

        try {
            if (users.length === 0) {
                setStatus({ type: 'danger', message: 'No registered users found in the system' });
                setIsScanning(false);
                return;
            }

            // Multi-sample capture: collect NUM_SAMPLES descriptors and average them
            const collectedDescriptors = [];
            for (let s = 0; s < NUM_SAMPLES; s++) {
                const progress = Math.round(((s) / NUM_SAMPLES) * 100);
                setScanProgress(progress);
                setStatus({ type: 'info', message: `Capturing biometric sample ${s + 1} of ${NUM_SAMPLES}...` });

                const descriptor = await captureOneDescriptor(videoRef.current);
                if (descriptor) {
                    collectedDescriptors.push(descriptor);
                }
                // Small pause between samples
                await new Promise(r => setTimeout(r, 200));
            }

            setScanProgress(100);

            if (collectedDescriptors.length === 0) {
                setStatus({ type: 'danger', message: 'Face not detected — Ensure good lighting & face the camera' });
                setIsScanning(false);
                setShowTips(true);
                return;
            }

            // Average all collected samples for a more stable descriptor
            const finalDescriptor = collectedDescriptors.length === 1
                ? collectedDescriptors[0]
                : averageDescriptors(collectedDescriptors);

            setStatus({ type: 'info', message: 'Matching identity...' });

            // Build labeled descriptors from registered users
            const labeled = users.map(u =>
                new faceapi.LabeledFaceDescriptors(
                    u.username,
                    [new Float32Array(u.faceDescriptor)]
                )
            );

            const matcher = new faceapi.FaceMatcher(labeled, THRESHOLD);
            const match = matcher.findBestMatch(finalDescriptor);

            if (match.label === 'unknown') {
                setAttempt(prev => prev + 1);
                setStatus({ type: 'danger', message: 'Access Denied — Identity not recognised' });
                setShowTips(true);
            } else {
                setStatus({ type: 'success', message: `✓  Welcome, ${match.label}` });
                setTimeout(onSuccess, 1200);
            }
        } catch (err) {
            console.error('Auth error:', err);
            setStatus({ type: 'danger', message: 'System error — Please try again' });
        }
        setIsScanning(false);
    };

    // Stop video stream when modal closes
    useEffect(() => {
        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(t => t.stop());
            }
        };
    }, []);

    const statusColors = {
        success: 'linear-gradient(135deg, rgba(16,185,129,0.95), rgba(5,150,105,0.95))',
        danger: 'linear-gradient(135deg, rgba(239,68,68,0.95), rgba(185,28,28,0.95))',
        info: 'linear-gradient(135deg, rgba(56,189,248,0.95), rgba(14,165,233,0.95))',
    };

    return (
        <div className="overlay" style={{ zIndex: 1000 }}>
            <div className="modal card" style={{
                maxWidth: '600px',
                width: '92%',
                padding: '2rem',
                animation: 'fadeIn 0.3s ease-out',
                border: '1px solid rgba(56,189,248,0.25)',
            }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                    <div>
                        <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem' }}>🔐 Biometric Authentication</h3>
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                            Unlocking: <strong style={{ color: 'var(--accent)' }}>"{title}"</strong>
                        </p>
                    </div>
                    <button onClick={onClose} style={{
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px',
                        color: '#fff',
                        cursor: 'pointer',
                        padding: '6px',
                        display: 'flex',
                        alignItems: 'center',
                    }}>
                        <X size={18} />
                    </button>
                </div>

                {/* Video Feed */}
                <div style={{
                    position: 'relative',
                    height: '280px',
                    marginBottom: '1rem',
                    borderRadius: '14px',
                    overflow: 'hidden',
                    border: `2px solid ${status.type === 'success' ? 'rgba(16,185,129,0.6)' : status.type === 'danger' ? 'rgba(239,68,68,0.4)' : 'rgba(56,189,248,0.3)'}`,
                    transition: 'border-color 0.3s ease',
                }}>
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        width="640"
                        height="480"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />

                    {/* Scanning progress bar at top */}
                    {isScanning && scanProgress > 0 && scanProgress < 100 && (
                        <div style={{
                            position: 'absolute', top: 0, left: 0, right: 0, height: '4px',
                            background: 'rgba(255,255,255,0.1)',
                        }}>
                            <div style={{
                                height: '100%',
                                width: `${scanProgress}%`,
                                background: 'linear-gradient(90deg, #38bdf8, #10b981)',
                                transition: 'width 0.3s ease',
                                borderRadius: '2px',
                            }} />
                        </div>
                    )}

                    {/* Animated scan line when actively scanning */}
                    {isScanning && (
                        <div style={{
                            position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                            background: 'linear-gradient(180deg, transparent 40%, rgba(56,189,248,0.06) 50%, transparent 60%)',
                            animation: 'scanMove 1.5s linear infinite',
                            pointerEvents: 'none',
                        }} />
                    )}

                    {/* Corner scanline brackets */}
                    {isScanning && (
                        <>
                            <div style={{ position: 'absolute', top: 20, left: 20, width: 30, height: 30, borderTop: '3px solid #38bdf8', borderLeft: '3px solid #38bdf8', borderRadius: '3px 0 0 0' }} />
                            <div style={{ position: 'absolute', top: 20, right: 20, width: 30, height: 30, borderTop: '3px solid #38bdf8', borderRight: '3px solid #38bdf8', borderRadius: '0 3px 0 0' }} />
                            <div style={{ position: 'absolute', bottom: 20, left: 20, width: 30, height: 30, borderBottom: '3px solid #38bdf8', borderLeft: '3px solid #38bdf8', borderRadius: '0 0 0 3px' }} />
                            <div style={{ position: 'absolute', bottom: 20, right: 20, width: 30, height: 30, borderBottom: '3px solid #38bdf8', borderRight: '3px solid #38bdf8', borderRadius: '0 0 3px 0' }} />
                        </>
                    )}

                    {/* Status overlay */}
                    {status.message && (
                        <div style={{
                            position: 'absolute',
                            bottom: 0, left: 0, right: 0,
                            padding: '10px 16px',
                            background: statusColors[status.type] || 'rgba(0,0,0,0.7)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            fontWeight: '700',
                            fontSize: '0.85rem',
                            color: '#fff',
                            letterSpacing: '0.02em',
                        }}>
                            {status.type === 'success' && <ShieldCheck size={18} />}
                            {status.type === 'danger' && <ShieldAlert size={18} />}
                            {status.type === 'info' && <Loader2 size={18} className="loader" style={{ display: 'inline-block' }} />}
                            {status.message}
                        </div>
                    )}
                </div>

                {/* Tips section — shown after access denied */}
                {showTips && (
                    <div style={{
                        background: 'rgba(245,158,11,0.1)',
                        border: '1px solid rgba(245,158,11,0.3)',
                        borderRadius: '12px',
                        padding: '1rem',
                        marginBottom: '1rem',
                        animation: 'fadeIn 0.3s ease-out',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#f59e0b', fontWeight: '700', fontSize: '0.8rem' }}>
                            <Lightbulb size={15} />
                            TIPS TO IMPROVE RECOGNITION
                        </div>
                        <ul style={{ margin: 0, paddingLeft: '1.2rem', color: 'var(--text-muted)', fontSize: '0.8rem', lineHeight: '1.8' }}>
                            <li>Ensure your face is well-lit from the front</li>
                            <li>Remove glasses or hats if wearing them</li>
                            <li>Look directly at the camera lens</li>
                            <li>Move closer to the camera (50–70 cm)</li>
                            {attempt >= 2 && <li style={{ color: '#f59e0b' }}>Contact admin to re-enroll your biometrics if issue persists</li>}
                        </ul>
                    </div>
                )}

                {/* Sample count info */}
                <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--text-muted)', margin: '0 0 1rem 0' }}>
                    {modelsLoaded
                        ? `⬡ AI engines active · ${NUM_SAMPLES}-sample biometric averaging · ${users.length} enrolled user${users.length !== 1 ? 's' : ''}`
                        : '⟳ Loading AI models...'}
                </p>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button
                        className="btn btn-primary"
                        onClick={handleAuthenticate}
                        disabled={isScanning || !modelsLoaded}
                        style={{ flex: 1, padding: '0.9rem', fontSize: '0.95rem', position: 'relative', overflow: 'hidden' }}
                    >
                        {isScanning ? (
                            <><Loader2 size={18} className="loader" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '8px' }} />SCANNING...</>
                        ) : (
                            <><Fingerprint size={18} style={{ verticalAlign: 'middle', marginRight: '8px' }} />AUTHENTICATE ACCESS</>
                        )}
                    </button>

                    {showTips && !isScanning && (
                        <button
                            className="btn btn-secondary"
                            onClick={() => { setStatus({ type: '', message: '' }); setShowTips(false); setScanProgress(0); }}
                            style={{ padding: '0.9rem 1.2rem', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                        >
                            <RefreshCw size={16} /> Reset
                        </button>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes scanMove {
                    0% { transform: translateY(-100%); }
                    100% { transform: translateY(200%); }
                }
            `}</style>
        </div>
    );
};

export default BioAuthModal;
