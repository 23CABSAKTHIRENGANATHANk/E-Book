import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import * as faceapi from 'face-api.js';
import {
    BookOpen, UserPlus, Trash2, Plus, Loader2, Camera,
    ShieldCheck, Lock, Users, LogOut, Shield, Pencil, Save, X, Eye, EyeOff
} from 'lucide-react';

const AdminPanel = () => {
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminUser, setAdminUser] = useState('');
    const [loginForm, setLoginForm] = useState({ username: 'admin', password: '' });
    const [loginError, setLoginError] = useState('');
    const [loggingIn, setLoggingIn] = useState(false);

    const [books, setBooks] = useState([]);
    const [users, setUsers] = useState([]);
    const [view, setView] = useState('books');

    // ── Add Book form ──────────────────────────────────────────────────────────
    const [showAddBook, setShowAddBook] = useState(false);
    const [newBook, setNewBook] = useState({ title: '', author: '', coverUrl: '', content: '', isPremium: true });
    const [addingBook, setAddingBook] = useState(false);

    // ── Edit Book form ─────────────────────────────────────────────────────────
    const [editingBook, setEditingBook] = useState(null);   // book object being edited
    const [editForm, setEditForm] = useState({});
    const [savingEdit, setSavingEdit] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    // ── User Enrollment ────────────────────────────────────────────────────────
    const videoRef = useRef();
    const [showAddUser, setShowAddUser] = useState(false);
    const [username, setUsername] = useState('');
    const [isCapturing, setIsCapturing] = useState(false);
    const [captureStatus, setCaptureStatus] = useState({ type: '', message: '' });
    const [modelsLoaded, setModelsLoaded] = useState(false);

    useEffect(() => { fetchData(); loadModels(); }, []);

    const loadModels = async () => {
        try {
            const URL = '/models';
            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(URL),
                faceapi.nets.tinyFaceDetector.loadFromUri(URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(URL),
            ]);
            setModelsLoaded(true);
        } catch (e) { console.error('Models failed', e); }
    };

    const fetchData = async () => {
        try {
            const [bRes, uRes] = await Promise.all([axios.get('/api/books'), axios.get('/api/users')]);
            setBooks(bRes.data);
            setUsers(uRes.data);
        } catch (err) { console.error('Fetch failed', err); }
    };

    // ── Admin Login ────────────────────────────────────────────────────────────
    const handleAdminLogin = async (e) => {
        e.preventDefault();
        setLoggingIn(true);
        setLoginError('');
        try {
            const res = await axios.post('/api/auth/admin-login', loginForm);
            setIsAdmin(true);
            setAdminUser(res.data.username);
        } catch {
            setLoginError('Invalid credentials. Default: admin / admin123');
        }
        setLoggingIn(false);
    };

    // ── Face Detection ─────────────────────────────────────────────────────────
    const getRobustDetection = async (video) => {
        const configs = [
            new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }),
            new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 }),
            new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.2 }),
        ];
        const boost = document.createElement('canvas');
        boost.width = 640; boost.height = 480;
        const ctx = boost.getContext('2d');
        for (let i = 0; i < 8; i++) {
            ctx.filter = 'brightness(1.3) contrast(1.4)';
            ctx.drawImage(video, 0, 0, 640, 480);
            for (const opts of configs) {
                const det = await faceapi.detectSingleFace(boost, opts).withFaceLandmarks().withFaceDescriptor();
                if (det) return det;
            }
            await new Promise(r => setTimeout(r, 200));
        }
        return null;
    };

    // ── Book Add ───────────────────────────────────────────────────────────────
    const handleAddBook = async (e) => {
        e.preventDefault();
        setAddingBook(true);
        try {
            await axios.post('/api/books', newBook);
            setShowAddBook(false);
            setNewBook({ title: '', author: '', coverUrl: '', content: '', isPremium: true });
            fetchData();
        } catch (err) { console.error(err); }
        setAddingBook(false);
    };

    // ── Book Edit ──────────────────────────────────────────────────────────────
    const openEdit = (book) => {
        setEditingBook(book);
        setEditForm({ ...book });
        setShowPreview(false);
    };

    const closeEdit = () => {
        setEditingBook(null);
        setEditForm({});
        setShowPreview(false);
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        setSavingEdit(true);
        try {
            await axios.put(`/api/books/${editingBook.id}`, editForm);
            closeEdit();
            fetchData();
        } catch (err) {
            console.error('Edit failed', err);
        }
        setSavingEdit(false);
    };

    // ── Book Delete ────────────────────────────────────────────────────────────
    const handleDeleteBook = async (id) => {
        if (!window.confirm('Delete this book permanently?')) return;
        await axios.delete(`/api/books/${id}`);
        fetchData();
    };

    // ── User Enrollment ────────────────────────────────────────────────────────
    const startVideo = () => {
        navigator.mediaDevices.getUserMedia({ video: true, audio: false })
            .then(s => { if (videoRef.current) videoRef.current.srcObject = s; })
            .catch(() => setCaptureStatus({ type: 'danger', message: 'Camera access denied.' }));
    };
    const stopVideo = () => {
        if (videoRef.current?.srcObject) videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    };

    const handleRegisterUser = async (e) => {
        e.preventDefault();
        if (!username.trim()) return;
        setIsCapturing(true);
        setCaptureStatus({ type: 'info', message: 'Detecting face... hold still.' });
        try {
            const det = await getRobustDetection(videoRef.current);
            if (!det) {
                setCaptureStatus({ type: 'danger', message: 'Face not detected. Improve lighting and look at camera.' });
                setIsCapturing(false); return;
            }
            await axios.post('/api/users', { username: username.trim(), faceDescriptor: Array.from(det.descriptor) });
            setCaptureStatus({ type: 'success', message: `"${username}" enrolled successfully!` });
            setUsername('');
            setTimeout(() => { setShowAddUser(false); stopVideo(); setCaptureStatus({ type: '', message: '' }); fetchData(); }, 1500);
        } catch (err) {
            setCaptureStatus({ type: 'danger', message: err.response?.data?.error || 'Enrollment failed.' });
        }
        setIsCapturing(false);
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('Remove this reader from the system?')) return;
        await axios.delete(`/api/users/${id}`);
        fetchData();
    };

    // ── Shared form field styles ───────────────────────────────────────────────
    const fieldStyle = { marginBottom: '0.75rem' };
    const labelStyle = { fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.06em', display: 'block', marginBottom: '4px' };

    // ── Admin Login Gate ───────────────────────────────────────────────────────
    if (!isAdmin) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh' }}>
            <div className="card" style={{ padding: '2.5rem', maxWidth: '400px', width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '1.5rem' }}>
                    <div style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', padding: '10px', borderRadius: '12px' }}>
                        <Shield color="#fff" size={24} />
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '1.3rem' }}>Admin Access</h3>
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>Restricted area</p>
                    </div>
                </div>
                <form onSubmit={handleAdminLogin}>
                    <label style={labelStyle}>USERNAME</label>
                    <input value={loginForm.username} onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} required style={{ marginBottom: '1rem' }} />
                    <label style={labelStyle}>PASSWORD</label>
                    <input type="password" placeholder="Enter admin password" value={loginForm.password}
                        onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required style={{ marginBottom: '1rem' }} />
                    {loginError && <p style={{ color: '#ef4444', fontSize: '0.8rem', margin: '0 0 1rem 0' }}>{loginError}</p>}
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loggingIn}>
                        {loggingIn ? <><Loader2 className="loader" size={18} /> Verifying...</> : <><Lock size={18} /> Authenticate</>}
                    </button>
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: '1rem' }}>Default: admin / admin123</p>
                </form>
            </div>
        </div>
    );

    // ── Main Dashboard ─────────────────────────────────────────────────────────
    return (
        <div>
            {/* Admin Header */}
            <div className="card" style={{ padding: '1.2rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))', borderColor: 'rgba(99,102,241,0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', padding: '8px', borderRadius: '10px' }}>
                        <Shield color="#fff" size={20} />
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: '900', fontSize: '1.1rem' }}>Admin Command Centre</span>
                            <span style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', padding: '2px 10px', borderRadius: '20px', fontSize: '0.65rem', fontWeight: '900' }}>ADMIN</span>
                        </div>
                        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.8rem' }}>Logged in as <strong style={{ color: '#a5b4fc' }}>{adminUser}</strong></p>
                    </div>
                </div>
                <button className="btn btn-secondary" onClick={() => setIsAdmin(false)} style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
                    <LogOut size={16} /> Logout
                </button>
            </div>

            {/* Stats Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="card" style={{ padding: '1.2rem', textAlign: 'center' }}>
                    <BookOpen size={26} color="var(--accent)" style={{ marginBottom: '6px' }} />
                    <div style={{ fontSize: '2rem', fontWeight: '900' }}>{books.length}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Total Books</div>
                </div>
                <div className="card" style={{ padding: '1.2rem', textAlign: 'center' }}>
                    <Lock size={26} color="#f59e0b" style={{ marginBottom: '6px' }} />
                    <div style={{ fontSize: '2rem', fontWeight: '900' }}>{books.filter(b => b.isPremium).length}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Secured Books</div>
                </div>
                <div className="card" style={{ padding: '1.2rem', textAlign: 'center' }}>
                    <Users size={26} color="#10b981" style={{ marginBottom: '6px' }} />
                    <div style={{ fontSize: '2rem', fontWeight: '900' }}>{users.length}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Enrolled Readers</div>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '0', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '4px', marginBottom: '1.5rem', maxWidth: '400px' }}>
                {[['books', 'Book Catalog', BookOpen], ['users', 'Enrolled Users', Users]].map(([v, label, Icon]) => (
                    <button key={v} onClick={() => setView(v)}
                        style={{
                            flex: 1, padding: '10px', borderRadius: '10px', border: 'none', cursor: 'pointer',
                            fontWeight: '700', fontSize: '0.85rem',
                            background: view === v ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'transparent',
                            color: view === v ? '#fff' : 'var(--text-muted)', transition: 'all 0.3s',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                        }}>
                        <Icon size={16} /> {label}
                    </button>
                ))}
            </div>

            {/* ── Book Catalog Tab ─────────────────────────────────────────────────── */}
            {view === 'books' && (
                <div className="card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h3 style={{ margin: 0 }}>
                            Book Catalog <span style={{ color: 'var(--text-muted)', fontWeight: '400', fontSize: '0.9rem' }}>({books.length} titles)</span>
                        </h3>
                        <button className="btn btn-primary" onClick={() => setShowAddBook(true)} style={{ padding: '10px 18px' }}>
                            <Plus size={18} /> Add Book
                        </button>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr>
                                    {['Cover', 'Title', 'Author', 'Access', 'Actions'].map(h => (
                                        <th key={h} style={{ textAlign: 'left', padding: '12px', borderBottom: '2px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {books.map(b => (
                                    <tr key={b.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '10px 12px' }}>
                                            <div style={{ width: '38px', height: '54px', backgroundColor: '#1e293b', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                                <img src={b.coverUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt=""
                                                    onError={e => { e.target.style.display = 'none'; }} />
                                                {!b.coverUrl && <BookOpen size={16} style={{ opacity: 0.3 }} />}
                                            </div>
                                        </td>
                                        <td style={{ padding: '10px 12px', fontWeight: '700', maxWidth: '180px' }}>
                                            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{b.title}</div>
                                        </td>
                                        <td style={{ padding: '10px 12px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{b.author}</td>
                                        <td style={{ padding: '10px 12px' }}>
                                            {b.isPremium
                                                ? <span style={{ background: 'rgba(56,189,248,0.15)', color: 'var(--accent)', padding: '4px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' }}><ShieldCheck size={11} />LOCKED</span>
                                                : <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '4px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '800' }}>PUBLIC</span>}
                                        </td>
                                        <td style={{ padding: '10px 12px' }}>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {/* Edit button */}
                                                <button
                                                    onClick={() => openEdit(b)}
                                                    title="Edit book"
                                                    style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', borderRadius: '8px', padding: '7px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', color: '#a5b4fc', fontSize: '0.78rem', fontWeight: '700', transition: 'all 0.2s' }}
                                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(99,102,241,0.25)'}
                                                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(99,102,241,0.12)'}
                                                >
                                                    <Pencil size={14} /> Edit
                                                </button>
                                                {/* Delete button */}
                                                <button
                                                    onClick={() => handleDeleteBook(b.id)}
                                                    title="Delete book"
                                                    style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '7px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', transition: 'all 0.2s' }}
                                                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.22)'}
                                                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                                                >
                                                    <Trash2 size={14} color="#ef4444" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* ── Enrolled Users Tab ───────────────────────────────────────────────── */}
            {view === 'users' && (
                <div className="card" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h3 style={{ margin: 0 }}>Enrolled Readers <span style={{ color: 'var(--text-muted)', fontWeight: '400', fontSize: '0.9rem' }}>({users.length})</span></h3>
                        <button className="btn btn-primary" onClick={() => { setShowAddUser(true); setTimeout(startVideo, 100); }} style={{ padding: '10px 18px' }}>
                            <UserPlus size={18} /> Enroll Reader
                        </button>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr>
                                {['#', 'Username', 'Status', 'Action'].map(h => (
                                    <th key={h} style={{ textAlign: 'left', padding: '12px', borderBottom: '2px solid rgba(255,255,255,0.08)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u, i) => (
                                <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{i + 1}</td>
                                    <td style={{ padding: '12px', fontWeight: '700' }}>{u.username}</td>
                                    <td style={{ padding: '12px' }}>
                                        <span style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', padding: '4px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: '800' }}>Biometric Active</span>
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        <button onClick={() => handleDeleteUser(u.id)}
                                            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' }}>
                                            <Trash2 size={15} color="#ef4444" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ══════ EDIT BOOK MODAL ══════════════════════════════════════════════ */}
            {editingBook && (
                <div className="overlay" style={{ zIndex: 1100 }}>
                    <div className="modal card" style={{ padding: '0', maxWidth: '680px', width: '95%', overflow: 'hidden', border: '1px solid rgba(99,102,241,0.3)' }}>
                        {/* Modal header */}
                        <div style={{ padding: '1.25rem 1.5rem', background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))', borderBottom: '1px solid rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', padding: '7px', borderRadius: '9px' }}>
                                    <Pencil color="#fff" size={16} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Edit Book</h3>
                                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.76rem' }}>ID #{editingBook.id}</p>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                    onClick={() => setShowPreview(p => !p)}
                                    style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.25)', borderRadius: '8px', padding: '6px 12px', color: 'var(--accent)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                                    {showPreview ? 'Hide Preview' : 'Preview'}
                                </button>
                                <button onClick={closeEdit} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', cursor: 'pointer', padding: '6px 8px', display: 'flex' }}>
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div style={{ display: 'flex', maxHeight: '75vh', overflow: 'hidden' }}>
                            {/* Edit Form */}
                            <form onSubmit={handleSaveEdit} style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
                                <div style={fieldStyle}>
                                    <label style={labelStyle}>TITLE</label>
                                    <input
                                        value={editForm.title || ''}
                                        onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                                        placeholder="Book title"
                                        required
                                        style={{ margin: 0 }}
                                    />
                                </div>

                                <div style={fieldStyle}>
                                    <label style={labelStyle}>AUTHOR</label>
                                    <input
                                        value={editForm.author || ''}
                                        onChange={e => setEditForm({ ...editForm, author: e.target.value })}
                                        placeholder="Author name"
                                        required
                                        style={{ margin: 0 }}
                                    />
                                </div>

                                <div style={fieldStyle}>
                                    <label style={labelStyle}>COVER IMAGE URL</label>
                                    <input
                                        value={editForm.coverUrl || ''}
                                        onChange={e => setEditForm({ ...editForm, coverUrl: e.target.value })}
                                        placeholder="https://images.unsplash.com/..."
                                        style={{ margin: 0 }}
                                    />
                                    {editForm.coverUrl && (
                                        <img
                                            src={editForm.coverUrl}
                                            alt="Cover preview"
                                            style={{ width: '60px', height: '84px', objectFit: 'cover', borderRadius: '8px', marginTop: '8px', border: '2px solid rgba(255,255,255,0.1)' }}
                                            onError={e => { e.target.style.display = 'none'; }}
                                        />
                                    )}
                                </div>

                                <div style={fieldStyle}>
                                    <label style={labelStyle}>CONTENT / DESCRIPTION</label>
                                    <textarea
                                        value={editForm.content || ''}
                                        onChange={e => setEditForm({ ...editForm, content: e.target.value })}
                                        placeholder="Book description or content..."
                                        style={{ minHeight: '120px', margin: 0 }}
                                    />
                                </div>

                                <div style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '12px', background: editForm.isPremium ? 'rgba(56,189,248,0.08)' : 'rgba(255,255,255,0.04)', borderRadius: '10px', border: `1px solid ${editForm.isPremium ? 'rgba(56,189,248,0.25)' : 'rgba(255,255,255,0.08)'}`, transition: 'all 0.2s' }}>
                                        <div style={{ position: 'relative', width: '40px', height: '22px', flexShrink: 0 }}>
                                            <input
                                                type="checkbox"
                                                checked={editForm.isPremium || false}
                                                onChange={e => setEditForm({ ...editForm, isPremium: e.target.checked })}
                                                style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                                            />
                                            <div style={{ width: '40px', height: '22px', background: editForm.isPremium ? 'var(--accent)' : 'rgba(255,255,255,0.15)', borderRadius: '11px', transition: 'background 0.3s', position: 'relative' }}>
                                                <div style={{ width: '18px', height: '18px', background: '#fff', borderRadius: '50%', position: 'absolute', top: '2px', left: editForm.isPremium ? '20px' : '2px', transition: 'left 0.3s', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }} />
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>
                                                {editForm.isPremium ? '🔒 Biometric Lock Enabled' : '🌐 Public Access'}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                {editForm.isPremium ? 'Requires face authentication to read' : 'Anyone can access this book'}
                                            </div>
                                        </div>
                                    </label>
                                </div>

                                <div style={{ display: 'flex', gap: '0.75rem' }}>
                                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={savingEdit}>
                                        {savingEdit ? <><Loader2 className="loader" size={16} /> Saving...</> : <><Save size={16} /> Save Changes</>}
                                    </button>
                                    <button type="button" className="btn btn-secondary" onClick={closeEdit} style={{ padding: '0.75rem 1.2rem' }}>
                                        Cancel
                                    </button>
                                </div>
                            </form>

                            {/* Live Preview Panel */}
                            {showPreview && (
                                <div style={{ width: '260px', flexShrink: 0, borderLeft: '1px solid rgba(255,255,255,0.06)', padding: '1.5rem', overflowY: 'auto', background: 'rgba(0,0,0,0.2)' }}>
                                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', letterSpacing: '0.06em', margin: '0 0 1rem 0' }}>LIVE PREVIEW</p>
                                    <div style={{ borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}>
                                        {editForm.coverUrl ? (
                                            <img src={editForm.coverUrl} alt="cover" style={{ width: '100%', height: '200px', objectFit: 'cover', display: 'block' }}
                                                onError={e => { e.target.style.background = '#1e293b'; e.target.src = ''; }} />
                                        ) : (
                                            <div style={{ width: '100%', height: '200px', background: '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                <BookOpen size={40} color="#334155" />
                                            </div>
                                        )}
                                        <div style={{ padding: '1rem' }}>
                                            <div style={{ fontWeight: '800', fontSize: '0.95rem', marginBottom: '4px', color: '#fff' }}>
                                                {editForm.title || 'Book Title'}
                                            </div>
                                            <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '10px' }}>
                                                {editForm.author || 'Author'}
                                            </div>
                                            <span style={{
                                                fontSize: '0.68rem', fontWeight: '800', padding: '3px 9px', borderRadius: '20px',
                                                background: editForm.isPremium ? 'rgba(56,189,248,0.15)' : 'rgba(16,185,129,0.15)',
                                                color: editForm.isPremium ? 'var(--accent)' : '#10b981',
                                            }}>
                                                {editForm.isPremium ? '⬡ BIOMETRIC LOCK' : '✓ PUBLIC'}
                                            </span>
                                            {editForm.content && (
                                                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', lineHeight: '1.5', marginTop: '10px', display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                                    {editForm.content}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ══════ ADD BOOK MODAL ═══════════════════════════════════════════════ */}
            {showAddBook && (
                <div className="overlay" style={{ zIndex: 1100 }}>
                    <div className="modal card" style={{ padding: '2rem', maxWidth: '520px', width: '90%' }}>
                        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Plus size={20} /> Archive New Book
                        </h3>
                        <form onSubmit={handleAddBook}>
                            <div style={fieldStyle}>
                                <label style={labelStyle}>TITLE</label>
                                <input placeholder="Book title" value={newBook.title} onChange={e => setNewBook({ ...newBook, title: e.target.value })} required style={{ margin: 0 }} />
                            </div>
                            <div style={fieldStyle}>
                                <label style={labelStyle}>AUTHOR</label>
                                <input placeholder="Author name" value={newBook.author} onChange={e => setNewBook({ ...newBook, author: e.target.value })} required style={{ margin: 0 }} />
                            </div>
                            <div style={fieldStyle}>
                                <label style={labelStyle}>COVER URL (Unsplash)</label>
                                <input placeholder="https://images.unsplash.com/..." value={newBook.coverUrl} onChange={e => setNewBook({ ...newBook, coverUrl: e.target.value })} style={{ margin: 0 }} />
                            </div>
                            <div style={fieldStyle}>
                                <label style={labelStyle}>CONTENT / DESCRIPTION</label>
                                <textarea placeholder="Book content..." value={newBook.content} onChange={e => setNewBook({ ...newBook, content: e.target.value })} style={{ minHeight: '90px', margin: 0 }} />
                            </div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', marginBottom: '1rem', fontSize: '0.9rem' }}>
                                <input type="checkbox" checked={newBook.isPremium} onChange={e => setNewBook({ ...newBook, isPremium: e.target.checked })} style={{ width: 'auto' }} />
                                Enable Biometric Lock (Premium)
                            </label>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={addingBook}>
                                    {addingBook ? 'Publishing...' : 'Publish Book'}
                                </button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowAddBook(false)}>Cancel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ══════ ENROLL USER MODAL ════════════════════════════════════════════ */}
            {showAddUser && (
                <div className="overlay" style={{ zIndex: 1100 }}>
                    <div className="modal card" style={{ padding: '2rem', maxWidth: '480px', width: '90%' }}>
                        <h3 style={{ marginTop: 0 }}>Enroll New Reader</h3>
                        <form onSubmit={handleRegisterUser}>
                            <label style={labelStyle}>USERNAME</label>
                            <input placeholder="Enter username" value={username} onChange={e => setUsername(e.target.value)} required style={{ marginBottom: '1rem' }} />
                            <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '2px solid rgba(56,189,248,0.3)', marginBottom: '1rem' }}>
                                <video ref={videoRef} autoPlay muted width="640" height="480"
                                    style={{ width: '100%', height: '220px', objectFit: 'cover', display: 'block' }} />
                                {captureStatus.message && (
                                    <div style={{
                                        position: 'absolute', bottom: 0, left: 0, right: 0, padding: '8px 12px',
                                        textAlign: 'center', fontWeight: '700', fontSize: '0.8rem',
                                        background: captureStatus.type === 'success' ? 'rgba(16,185,129,0.9)' : captureStatus.type === 'danger' ? 'rgba(239,68,68,0.9)' : 'rgba(56,189,248,0.9)',
                                        color: '#fff'
                                    }}>
                                        {captureStatus.message}
                                    </div>
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button type="submit" className="btn btn-success" style={{ flex: 1 }} disabled={isCapturing || !modelsLoaded}>
                                    {isCapturing ? <><Loader2 className="loader" size={16} /> Capturing...</> : <><Camera size={16} /> Capture Biometrics</>}
                                </button>
                                <button type="button" className="btn btn-secondary" onClick={() => { setShowAddUser(false); stopVideo(); setCaptureStatus({ type: '', message: '' }); }}>Cancel</button>
                            </div>
                            {!modelsLoaded && <p style={{ color: 'var(--accent)', fontSize: '0.75rem', textAlign: 'center', marginTop: '8px' }}>⟳ Loading AI models...</p>}
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminPanel;
