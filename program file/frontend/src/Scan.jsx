import React, { useRef, useState, useEffect, useCallback } from 'react';
import * as faceapi from 'face-api.js';
import axios from 'axios';
import { Camera, UserPlus, Fingerprint, ShieldCheck, ShieldAlert, Loader2, Info } from 'lucide-react';

const Scan = () => {
    const videoRef = useRef();
    const canvasRef = useRef();
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [employees, setEmployees] = useState([]);
    const [status, setStatus] = useState({ type: '', message: '' });
    const [isScanning, setIsScanning] = useState(false);
    const [showRegistration, setShowRegistration] = useState(false);
    const [newName, setNewName] = useState('');
    const [newId, setNewId] = useState('');
    const [isFaceDetected, setIsFaceDetected] = useState(false);
    const [lastScanTime, setLastScanTime] = useState(0);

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
                console.error('Error loading face-api models:', err);
                setStatus({ type: 'danger', message: 'Failed to load AI models.' });
            }
        };
        loadModels();
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const fullRes = await axios.get('/api/employees?full=true');
            setEmployees(fullRes.data);
        } catch (err) {
            console.error('Failed to fetch employees');
        }
    };

    const startVideo = () => {
        navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
            .then(stream => {
                if (videoRef.current) videoRef.current.srcObject = stream;
            })
            .catch(err => {
                console.error(err);
                setStatus({ type: 'danger', message: 'Camera access denied or unavailable.' });
            });
    };

    // Real-time Detection Loop
    useEffect(() => {
        let interval;
        if (modelsLoaded && videoRef.current) {
            console.log("Starting detection loop...");
            interval = setInterval(async () => {
                if (!videoRef.current || videoRef.current.paused || videoRef.current.ended) return;

                // Use TinyFaceDetector for the real-time loop as it is much faster
                const detection = await faceapi.detectSingleFace(
                    videoRef.current,
                    new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
                ).withFaceLandmarks();

                if (detection && canvasRef.current) {
                    setIsFaceDetected(true);
                    const displaySize = { width: 640, height: 480 };
                    faceapi.matchDimensions(canvasRef.current, displaySize);
                    const resizedDetection = faceapi.resizeResults(detection, displaySize);

                    const ctx = canvasRef.current.getContext('2d');
                    ctx.clearRect(0, 0, 640, 480);

                    const { x, y, width, height } = resizedDetection.detection.box;

                    // Techy Corner Overlays
                    const color = isScanning ? '#10b981' : '#38bdf8';
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 3;

                    const cornerSize = 25;
                    // TL
                    ctx.beginPath(); ctx.moveTo(x, y + cornerSize); ctx.lineTo(x, y); ctx.lineTo(x + cornerSize, y); ctx.stroke();
                    // TR
                    ctx.beginPath(); ctx.moveTo(x + width - cornerSize, y); ctx.lineTo(x + width, y); ctx.lineTo(x + width, y + cornerSize); ctx.stroke();
                    // BL
                    ctx.beginPath(); ctx.moveTo(x, y + height - cornerSize); ctx.lineTo(x, y + height); ctx.lineTo(x + cornerSize, y + height); ctx.stroke();
                    // BR
                    ctx.beginPath(); ctx.moveTo(x + width - cornerSize, y + height); ctx.lineTo(x + width, y + height); ctx.lineTo(x + width, y + height - cornerSize); ctx.stroke();

                    // Scanning line effect
                    if (isScanning) {
                        ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
                        ctx.fillRect(x, y, width, height);
                    }
                } else {
                    setIsFaceDetected(false);
                    if (canvasRef.current) {
                        canvasRef.current.getContext('2d').clearRect(0, 0, 640, 480);
                    }
                }
            }, 150);
        }
        return () => clearInterval(interval);
    }, [modelsLoaded, isScanning]);

    // Optimized Detection Strategy: Multi-frame Burst with Active Signal Boosting
    const getRobustDetection = async (video) => {
        const configs = [
            { type: 'ssd', options: new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }) },
            { type: 'tiny', options: new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 }) },
            { type: 'tiny', options: new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.2 }) }
        ];

        // Create a hidden enhancement canvas
        const boostCanvas = document.createElement('canvas');
        boostCanvas.width = video.videoWidth || 640;
        boostCanvas.height = video.videoHeight || 480;
        const ctx = boostCanvas.getContext('2d');

        // Burst Mode: 8 attempts over ~2 seconds
        for (let attempt = 0; attempt < 8; attempt++) {
            // Apply Digital Signal Boosting: Bumping contrast and brightness for the AI
            ctx.filter = 'brightness(1.3) contrast(1.4) saturate(1.2)';
            ctx.drawImage(video, 0, 0, boostCanvas.width, boostCanvas.height);

            for (const config of configs) {
                // Run detection on the digitally enhanced canvas, not the original video
                const detection = await faceapi.detectSingleFace(boostCanvas, config.options)
                    .withFaceLandmarks()
                    .withFaceDescriptor();

                if (detection) return detection;
            }
            await new Promise(r => setTimeout(r, 200));
        }
        return null;
    };

    const handleScan = async () => {
        if (!modelsLoaded || isScanning || !videoRef.current) return;

        const now = Date.now();
        if (now - lastScanTime < 1000) return;
        setLastScanTime(now);

        setIsScanning(true);
        setStatus({ type: 'info', message: 'Engaging Biometric Sensors...' });

        try {
            const detection = await getRobustDetection(videoRef.current);

            if (!detection) {
                setStatus({ type: 'danger', message: 'Biometric Lock Failed: Signal too weak. Adjust position.' });
                setIsScanning(false);
                return;
            }

            const labeledDescriptors = employees.map(emp => {
                if (!emp.faceDescriptor) return null;
                return new faceapi.LabeledFaceDescriptors(emp.employeeId, [new Float32Array(emp.faceDescriptor)]);
            }).filter(Boolean);

            if (labeledDescriptors.length === 0) {
                setStatus({ type: 'danger', message: 'No personnel database found.' });
                setIsScanning(false);
                return;
            }

            const faceMatcher = new faceapi.FaceMatcher(labeledDescriptors, 0.55);
            const bestMatch = faceMatcher.findBestMatch(detection.descriptor);

            if (bestMatch.label === 'unknown') {
                setStatus({ type: 'danger', message: 'ERROR: Personnel NOT Identified' });
            } else {
                const emp = employees.find(e => e.employeeId === bestMatch.label);
                try {
                    await axios.post('/api/mark-attendance', {
                        employeeId: emp.employeeId,
                        name: emp.name
                    });
                    setStatus({ type: 'success', message: `VERIFIED: ${emp.name.toUpperCase()}` });
                } catch (err) {
                    if (err.response?.status === 400) {
                        setStatus({ type: 'success', message: `WELCOME BACK, ${emp.name.toUpperCase()}` });
                    } else {
                        setStatus({ type: 'danger', message: 'Database Sync Failure' });
                    }
                }
            }
        } catch (err) {
            console.error(err);
            setStatus({ type: 'danger', message: 'Sensor Overload. Resetting...' });
        }
        setIsScanning(false);
        setTimeout(() => setStatus({ type: '', message: '' }), 4000);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!newName || !newId || isScanning) return;

        setIsScanning(true);
        setStatus({ type: 'info', message: 'Initiating Biometric Enrollment...' });

        try {
            const detection = await getRobustDetection(videoRef.current);

            if (!detection) {
                setStatus({ type: 'danger', message: 'Registry Failure: Could not lock biometric signature.' });
                setIsScanning(false);
                return;
            }

            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 480;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(videoRef.current, 0, 0, 640, 480);
            const photoData = canvas.toDataURL('image/jpeg', 0.9);

            await axios.post('/api/add-employee', {
                name: newName.trim(),
                employeeId: newId.trim(),
                photo: photoData,
                faceDescriptor: Array.from(detection.descriptor)
            });

            setStatus({ type: 'success', message: 'ENROLLMENT SUCCESSFUL' });
            setNewName('');
            setNewId('');
            setShowRegistration(false);
            fetchEmployees();
        } catch (err) {
            setStatus({ type: 'danger', message: err.response?.data?.error || 'Registry update failed.' });
        }
        setIsScanning(false);
    };

    return (
        <div className="container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div className="webcam-container">
                <div className="video-wrapper">
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        width="640"
                        height="480"
                        style={{ filter: isScanning ? 'brightness(1.1) contrast(1.1)' : 'none' }}
                    />
                    <canvas
                        ref={canvasRef}
                        className="scanner-overlay"
                        width="640"
                        height="480"
                    />

                    {isFaceDetected && !isScanning && !status.message && (
                        <div className="scan-line"></div>
                    )}

                    {isScanning && (
                        <div style={{ position: 'absolute', top: '20px', left: '20px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.9)', padding: '8px 15px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: '800', color: '#fff' }}>
                            <Loader2 className="loader" size={14} /> ACTIVE BIOMETRIC ENHANCEMENT
                        </div>
                    )}

                    {status.message && (
                        <div className={`status-box status-${status.type}`}>
                            {status.type === 'success' && <ShieldCheck size={24} style={{ verticalAlign: 'middle', marginRight: '8px' }} />}
                            {status.type === 'danger' && <ShieldAlert size={24} style={{ verticalAlign: 'middle', marginRight: '8px' }} />}
                            {status.type === 'info' && <Loader2 className="loader" size={24} style={{ verticalAlign: 'middle', marginRight: '8px', display: 'inline-block' }} />}
                            {status.message}
                        </div>
                    )}

                    {!status.message && isFaceDetected && (
                        <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', background: 'rgba(56, 189, 248, 0.8)', padding: '5px 15px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 'bold', color: '#fff', letterSpacing: '1px' }}>
                            BIOMETRIC SIGNAL: HIGH
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', width: '100%', justifyContent: 'center' }}>
                    <button
                        className="btn btn-primary"
                        onClick={handleScan}
                        disabled={!modelsLoaded || isScanning}
                        style={{ padding: '1rem 2.5rem', fontSize: '1.1rem', minWidth: '240px' }}
                    >
                        {isScanning ? <Loader2 className="loader" size={24} /> : <Fingerprint size={24} />}
                        {isScanning ? 'ANALYZING...' : 'IDENTIFY PERSONNEL'}
                    </button>

                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowRegistration(true)}
                        style={{ padding: '1rem 2rem' }}
                    >
                        <UserPlus size={20} /> New Enrollment
                    </button>
                </div>

                <p className="neural-text">
                    {modelsLoaded ? '√ Biometric Engines Active' : '∞ Initializing Neural Core...'}
                </p>
            </div>

            {showRegistration && (
                <div className="overlay">
                    <div className="modal card" style={{ padding: '2.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
                            <div style={{ background: 'var(--primary)', padding: '8px', borderRadius: '10px' }}>
                                <UserPlus color="#fff" size={20} />
                            </div>
                            <h3 style={{ margin: 0 }}>Personnel Enrollment</h3>
                        </div>

                        <div style={{ background: 'rgba(56, 189, 248, 0.1)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(56, 189, 248, 0.2)', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', gap: '8px', color: 'var(--accent)', marginBottom: '4px' }}>
                                <Info size={14} />
                                <span style={{ fontSize: '0.75rem', fontWeight: 'bold' }}>SYSTEM OPTIMIZATION</span>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                                Look at the camera. Multi-frame burst mode active for high-accuracy capture.
                            </p>
                        </div>

                        <form onSubmit={handleRegister}>
                            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '4px' }}>PERSONNEL NAME</label>
                            <input
                                placeholder="e.g. John Doe"
                                value={newName}
                                onChange={e => setNewName(e.target.value)}
                                required
                                style={{ marginTop: '4px' }}
                            />

                            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '4px' }}>ACCESS ID</label>
                            <input
                                placeholder="e.g. STF-001"
                                value={newId}
                                onChange={e => setNewId(e.target.value)}
                                required
                                style={{ marginTop: '4px' }}
                            />
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn btn-success" style={{ flex: 1 }} disabled={isScanning}>
                                    {isScanning ? <Loader2 className="loader" size={18} /> : 'Enroll Biometrics'}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setShowRegistration(false)}
                                    disabled={isScanning}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Scan;
