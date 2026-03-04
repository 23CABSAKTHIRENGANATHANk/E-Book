import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Users, Search, UserPlus, Trash2, RefreshCcw, AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';
import { Link } from 'react-router-dom';

const Admin = () => {
    const [employees, setEmployees] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null); // stores employeeId of being confirmed
    const [notification, setNotification] = useState({ type: '', message: '' });

    const fetchEmployees = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/employees?full=true');
            setEmployees(res.data);
            setLoading(false);
        } catch (err) {
            console.error('Fetch error:', err);
            setNotification({ type: 'error', message: 'Could not connect to backend server.' });
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEmployees();
    }, [fetchEmployees]);

    const showNotification = (type, message) => {
        setNotification({ type, message });
        setTimeout(() => setNotification({ type: '', message: '' }), 5000);
    };

    const handleDelete = async (employeeId, name) => {
        setActionLoading(employeeId);
        try {
            const res = await axios.delete(`/api/employees/${employeeId}`);
            showNotification('success', res.data.message || `${name} deleted successfully.`);
            setDeleteConfirm(null);
            await fetchEmployees();
        } catch (err) {
            const errMsg = err.response?.data?.error || 'Network error occurred.';
            console.error('Delete error:', err);
            showNotification('error', `Delete failed: ${errMsg}`);
        }
        setActionLoading(null);
    };

    const filteredEmployees = employees.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="container">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '1rem' }}>
                <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Users size={32} style={{ color: 'var(--accent)' }} />
                    Manage Staff
                </h2>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={fetchEmployees} className="btn btn-secondary">
                        <RefreshCcw size={18} className={loading ? 'loader' : ''} /> Refresh
                    </button>
                    <Link to="/scan" className="btn btn-primary">
                        <UserPlus size={18} /> Add New Face
                    </Link>
                </div>
            </div>

            {/* Notification */}
            {notification.message && (
                <div className="card" style={{
                    borderLeft: `5px solid ${notification.type === 'success' ? '#10b981' : '#ef4444'}`,
                    padding: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '12px'
                }}>
                    {notification.type === 'success' ? <CheckCircle2 color="#10b981" /> : <AlertCircle color="#ef4444" />}
                    <span style={{ fontWeight: '600' }}>{notification.message}</span>
                </div>
            )}

            {/* Content */}
            <div className="card" style={{ padding: '1.25rem' }}>
                <div style={{ position: 'relative' }}>
                    <Search size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        placeholder="Search for employees..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        style={{ paddingLeft: '50px', margin: 0 }}
                    />
                </div>
            </div>

            <div className="card" style={{ padding: '1.5rem' }}>
                {loading && employees.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}><Loader2 className="loader" size={40} /><p>Connecting...</p></div>
                ) : filteredEmployees.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}><p style={{ color: 'var(--text-muted)' }}>No staff registered.</p></div>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Photo</th>
                                <th>Name</th>
                                <th>ID</th>
                                <th>Status</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredEmployees.map(emp => (
                                <tr key={emp.employeeId}>
                                    <td>
                                        <div style={{ width: '45px', height: '45px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
                                            {emp.photo ? <img src={emp.photo} alt={emp.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Users size={20} color="#94a3b8" />}
                                        </div>
                                    </td>
                                    <td style={{ fontWeight: '700' }}>{emp.name}</td>
                                    <td><span className="employee-id">{emp.employeeId}</span></td>
                                    <td>
                                        <span style={{
                                            padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '700',
                                            background: emp.faceDescriptor ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: emp.faceDescriptor ? '#10b981' : '#ef4444'
                                        }}>
                                            {emp.faceDescriptor ? 'ACTIVE' : 'NO DATA'}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        {deleteConfirm === emp.employeeId ? (
                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                <button
                                                    onClick={() => handleDelete(emp.employeeId, emp.name)}
                                                    className="btn btn-danger"
                                                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                                    disabled={actionLoading === emp.employeeId}
                                                >
                                                    {actionLoading === emp.employeeId ? <Loader2 className="loader" size={14} /> : 'Confirm'}
                                                </button>
                                                <button
                                                    onClick={() => setDeleteConfirm(null)}
                                                    className="btn btn-secondary"
                                                    style={{ padding: '6px' }}
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                className="btn btn-secondary"
                                                onClick={() => setDeleteConfirm(emp.employeeId)}
                                                style={{
                                                    padding: '8px', borderRadius: '8px',
                                                    background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)'
                                                }}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default Admin;
