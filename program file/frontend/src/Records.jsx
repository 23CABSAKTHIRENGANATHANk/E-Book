import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ClipboardList, Calendar, Clock, User, RefreshCcw, Activity, Loader2 } from 'lucide-react';

const Records = () => {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchRecords = useCallback(async () => {
        try {
            const res = await axios.get('/api/attendance');
            setRecords(res.data);
            setLoading(false);
        } catch (err) {
            console.error('Fetch records failed:', err);
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchRecords();
        const interval = setInterval(fetchRecords, 30000); // 30s auto-refresh
        return () => clearInterval(interval);
    }, [fetchRecords]);

    return (
        <div className="container">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', marginTop: '1rem' }}>
                <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-main)' }}>
                    <Activity size={32} style={{ color: 'var(--accent)' }} />
                    Live Access Logs
                </h2>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={fetchRecords} className="btn btn-secondary" disabled={loading}>
                        <RefreshCcw size={18} className={loading ? 'loader' : ''} /> Refresh Sync
                    </button>
                    <button
                        onClick={() => {
                            const headers = ['Date', 'Time', 'Employee Name', 'Employee ID'];
                            const rows = records.map(r => [r.date, r.checkInTime, r.name, r.employeeId]);
                            const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
                            const blob = new Blob([csvContent], { type: 'text/csv' });
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.csv`;
                            a.click();
                        }}
                        className="btn btn-primary"
                        disabled={records.length === 0}
                    >
                        Export CSV
                    </button>
                </div>
            </div>

            <div className="card" style={{ padding: '0.5rem' }}>
                {loading && records.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem' }}>
                        <Loader2 className="loader" size={40} style={{ margin: '0 auto 1.5rem' }} />
                        <p style={{ color: 'var(--text-muted)' }}>Retrieving biometric logs...</p>
                    </div>
                ) : records.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem', opacity: 0.5 }}>
                        <ClipboardList size={64} style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }} />
                        <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', fontWeight: '500' }}>No attendance sequences recorded today.</p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Scanned faces will appear here in real-time.</p>
                    </div>
                ) : (
                    <div style={{ padding: '1rem' }}>
                        <table>
                            <thead>
                                <tr>
                                    <th><Calendar size={14} style={{ marginRight: '6px' }} /> Date</th>
                                    <th><Clock size={14} style={{ marginRight: '6px' }} /> Timestamp</th>
                                    <th><User size={14} style={{ marginRight: '6px' }} /> Personnel</th>
                                    <th style={{ textAlign: 'right' }}>Security Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.map((r, i) => (
                                    <tr key={i}>
                                        <td style={{ color: 'var(--text-muted)' }}>{r.date}</td>
                                        <td style={{ color: '#fff', fontWeight: '800', fontSize: '1.05rem', letterSpacing: '0.02em' }}>{r.checkInTime}</td>
                                        <td>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                <span style={{ fontWeight: '800', fontSize: '1.1rem', color: '#fff' }}>{r.name.toUpperCase()}</span>
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'monospace' }}>#{r.employeeId}</span>
                                            </div>
                                        </td>
                                        <td style={{ textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                                <div className="status-dot"></div>
                                                <span className="status-badge">
                                                    VERIFIED
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Records;
