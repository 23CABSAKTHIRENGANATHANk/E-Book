import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import axios from 'axios';
import { Fingerprint, UserPlus, BookOpen, Loader2, ShieldCheck, ShieldAlert, Camera } from 'lucide-react';

const LoginPage = () => {
    const videoRef = useRef();
    const navigate = useNavigate();
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [mode, setMode] = useState('login'); // 'login' | 'register'
    const [username, setUsername] = useState('');
    const [status, setStatus] = useState({ type: '', message: '' });
    const [cameraReady, setCameraReady] = useState(false);

    useEffect(() => {
        loadModels();
        startCamera();
        return () => stopCamera();
    }, []);

    const loadModels = async () => {
        try {
            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
                faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
                faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
                faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
            ]);
            setModelsLoaded(true);
        } catch (e) {
            setStatus({ type: 'danger', message: 'AI models failed to load.' });
        }
    };

    const startCamera = () => {
        navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
            .then(s => { if (videoRef.current) { videoRef.current.srcObject = s; setCameraReady(true); } })
            .catch(() => setStatus({ type: 'danger', message: 'Camera access denied.' }));
    };

    const stopCamera = () => {
        if (videoRef.current?.srcObject) videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    };

    const getRobustDescriptor = async () => {
        const video = videoRef.current;
        const configs = [
            new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }),
            new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 }),
        ];
        const boostCanvas = document.createElement('canvas');
        boostCanvas.width = 640; boostCanvas.height = 480;
        const ctx = boostCanvas.getContext('2d');

        for (let i = 0; i < 8; i++) {
            ctx.filter = 'brightness(1.3) contrast(1.4)';
            ctx.drawImage(video, 0, 0, 640, 480);
            for (const opts of configs) {
                const det = await faceapi.detectSingleFace(boostCanvas, opts).withFaceLandmarks().withFaceDescriptor();
                if (det) return det;
            }
            await new Promise(r => setTimeout(r, 200));
        }
        return null;
    };

    const handleFaceLogin = async () => {
        if (!modelsLoaded || isScanning) return;
        setIsScanning(true);
        setStatus({ type: 'info', message: 'Scanning face...' });
        try {
            const det = await getRobustDescriptor();
            if (!det) { setStatus({ type: 'danger', message: 'Face not detected. Adjust lighting & position.' }); setIsScanning(false); return; }
            const res = await axios.post('/api/auth/face-login', { faceDescriptor: Array.from(det.descriptor) });
            sessionStorage.setItem('lexivault_user', res.data.username);
            setStatus({ type: 'success', message: `Welcome, ${res.data.username}!` });
            setTimeout(() => navigate('/library'), 1000);
        } catch (err) {
            setStatus({ type: 'danger', message: err.response?.data?.error || 'Authentication failed.' });
        }
        setIsScanning(false);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!username.trim()) return;
        setIsScanning(true);
        setStatus({ type: 'info', message: 'Capturing biometrics...' });
        try {
            const det = await getRobustDescriptor();
            if (!det) { setStatus({ type: 'danger', message: 'Face not detected. Try better lighting.' }); setIsScanning(false); return; }
            await axios.post('/api/users', { username: username.trim(), faceDescriptor: Array.from(det.descriptor) });
            sessionStorage.setItem('lexivault_user', username.trim());
            setStatus({ type: 'success', message: 'Registered! Redirecting...' });
            setTimeout(() => navigate('/library'), 1000);
        } catch (err) {
            setStatus({ type: 'danger', message: err.response?.data?.error || 'Registration failed.' });
        }
        setIsScanning(false);
    };

    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: '2rem' }}>
            {/* Header */}
            <div style={{ textAlign: 'center', animation: 'fadeIn 0.8s ease-out' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px', marginBottom: '0.5rem' }}>
                    <div style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', padding: '12px', borderRadius: '16px' }}>
                        <BookOpen color="#fff" size={32} />
                    </div>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: '900', margin: 0 }}>LexiVault</h1>
                </div>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>Biometric-secured digital library</p>
            </div>

            {/* Card */}
            <div className="card" style={{ padding: '2rem', width: '100%', maxWidth: '520px', animation: 'fadeIn 0.8s ease-out' }}>
                {/* Mode Tabs */}
                <div style={{ display: 'flex', gap: '0', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '4px', marginBottom: '1.5rem' }}>
                    {['login', 'register'].map(m => (
                        <button key={m} onClick={() => { setMode(m); setStatus({ type: '', message: '' }); }}
                            style={{
                                flex: 1, padding: '10px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '0.9rem', textTransform: 'capitalize',
                                background: mode === m ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'transparent',
                                color: mode === m ? '#fff' : 'var(--text-muted)', transition: 'all 0.3s'
                            }}>
                            {m === 'login' ? 'Face Login' : 'Register'}
                        </button>
                    ))}
                </div>

                {/* Camera */}
                <div style={{ position: 'relative', borderRadius: '14px', overflow: 'hidden', marginBottom: '1.5rem', border: '2px solid rgba(245,158,11,0.3)' }}>
                    <video ref={videoRef} autoPlay muted width="640" height="360"
                        style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                    {!cameraReady && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.5)', gap: '8px', color: 'var(--text-muted)' }}>
                            <Camera size={20} /> Initializing camera...
                        </div>
                    )}
                    {status.message && (
                        <div style={{
                            position: 'absolute', bottom: 0, left: 0, right: 0, padding: '10px 16px', textAlign: 'center', fontWeight: '700', fontSize: '0.85rem',
                            background: status.type === 'success' ? 'rgba(16,185,129,0.9)' : status.type === 'danger' ? 'rgba(239,68,68,0.9)' : 'rgba(56,189,248,0.9)',
                            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                        }}>
                            {status.type === 'success' && <ShieldCheck size={16} />}
                            {status.type === 'danger' && <ShieldAlert size={16} />}
                            {status.type === 'info' && <Loader2 size={16} className="loader" />}
                            {status.message}
                        </div>
                    )}
                </div>

                {/* Register Form username field */}
                {mode === 'register' && (
                    <form onSubmit={handleRegister}>
                        <input placeholder="Choose a username" value={username} onChange={e => setUsername(e.target.value)} required style={{ marginBottom: '1rem' }} />
                        <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1rem' }} disabled={isScanning || !modelsLoaded}>
                            {isScanning ? <><Loader2 className="loader" size={20} /> Processing...</> : <><UserPlus size={20} /> Register & Enter</>}
                        </button>
                    </form>
                )}

                {/* Login button */}
                {mode === 'login' && (
                    <button className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1rem' }}
                        onClick={handleFaceLogin} disabled={isScanning || !modelsLoaded}>
                        {isScanning ? <><Loader2 className="loader" size={20} /> Authenticating...</> : <><Fingerprint size={20} /> Login with Face</>}
                    </button>
                )}

                <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '1rem' }}>
                    {modelsLoaded ? '✓ AI Engines Online' : '⟳ Loading AI models...'}
                </p>
            </div>
        </div>
    );
};

export default LoginPage;
