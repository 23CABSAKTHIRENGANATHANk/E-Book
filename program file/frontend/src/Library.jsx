import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './LexiVault.css';
import { BookOpen, ShieldCheck, Lock, ChevronRight, X, LogOut, Search, Clock, Filter } from 'lucide-react';
import BioAuthModal from './BioAuthModal';

const RECENT_KEY = 'lexivault_recent';
const MAX_RECENT = 4;

const Library = () => {
    const [books, setBooks] = useState([]);
    const [selectedBook, setSelectedBook] = useState(null);
    const [showAuth, setShowAuth] = useState(false);
    const [readingBook, setReadingBook] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'public' | 'secured'
    const [recentBooks, setRecentBooks] = useState([]);
    const navigate = useNavigate();
    const user = sessionStorage.getItem('lexivault_user');

    useEffect(() => {
        if (!user) { navigate('/login'); return; }
        fetchBooks();
        loadRecent();
    }, []);

    const fetchBooks = async () => {
        try {
            const res = await axios.get('/api/books');
            setBooks(res.data);
        } catch (err) { console.error(err); }
        setLoading(false);
    };

    const loadRecent = () => {
        try {
            const stored = JSON.parse(sessionStorage.getItem(RECENT_KEY) || '[]');
            setRecentBooks(stored);
        } catch { setRecentBooks([]); }
    };

    const saveRecent = (book) => {
        try {
            const stored = JSON.parse(sessionStorage.getItem(RECENT_KEY) || '[]');
            const updated = [book, ...stored.filter(b => b.id !== book.id)].slice(0, MAX_RECENT);
            sessionStorage.setItem(RECENT_KEY, JSON.stringify(updated));
            setRecentBooks(updated);
        } catch { /* ignore */ }
    };

    const handleBookClick = (book) => {
        if (!book.isPremium) {
            saveRecent(book);
            setReadingBook(book);
        } else {
            setSelectedBook(book);
            setShowAuth(true);
        }
    };

    const onAuthSuccess = () => {
        setShowAuth(false);
        saveRecent(selectedBook);
        setReadingBook(selectedBook);
    };

    // Filter + Search logic
    const filteredBooks = books.filter(book => {
        const matchesSearch =
            book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            book.author.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesFilter =
            activeFilter === 'all' ||
            (activeFilter === 'public' && !book.isPremium) ||
            (activeFilter === 'secured' && book.isPremium);
        return matchesSearch && matchesFilter;
    });

    const filterTabs = [
        { key: 'all', label: 'All Books', count: books.length },
        { key: 'public', label: 'Public', count: books.filter(b => !b.isPremium).length },
        { key: 'secured', label: 'Secured', count: books.filter(b => b.isPremium).length },
    ];

    // ── Reader View ───────────────────────────────────────────────────────────
    if (readingBook) {
        return (
            <div className="reader-overlay">
                <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={() => setReadingBook(null)}
                        style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                        <ChevronRight style={{ transform: 'rotate(180deg)' }} size={18} /> Back to Library
                    </button>
                    <div className="card" style={{ padding: '3rem' }}>
                        <div style={{ display: 'flex', gap: '2rem', marginBottom: '2.5rem', alignItems: 'flex-start' }}>
                            <div style={{ width: '120px', height: '170px', backgroundColor: '#1e293b', borderRadius: '10px', boxShadow: '0 8px 20px rgba(0,0,0,0.3)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative' }}>
                                <img
                                    src={readingBook.coverUrl}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    alt={readingBook.title}
                                    onError={e => { e.target.style.display = 'none'; }}
                                />
                                <div style={{ position: 'absolute', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                                    <BookOpen size={30} />
                                </div>
                            </div>
                            <div>
                                <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem', lineHeight: '1.2' }}>{readingBook.title}</h1>
                                <p style={{ color: 'var(--text-muted)', margin: '0 0 1rem 0', fontSize: '1.1rem' }}>by {readingBook.author}</p>
                                <span style={{
                                    background: 'rgba(16,185,129,0.15)', color: '#10b981',
                                    padding: '4px 12px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '800',
                                    display: 'inline-flex', alignItems: 'center', gap: '6px',
                                }}>
                                    <ShieldCheck size={12} />Access Granted to {user}
                                </span>
                            </div>
                        </div>
                        <hr style={{ opacity: 0.1, marginBottom: '2rem' }} />
                        <div className="reader-content" style={{ margin: 0, fontSize: '1.15rem', lineHeight: '1.9' }}>
                            {readingBook.content}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // ── Library View ──────────────────────────────────────────────────────────
    return (
        <div style={{ animation: 'fadeIn 0.5s ease-out' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2 style={{ margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '1.8rem' }}>
                        <BookOpen size={28} color="#f59e0b" /> Digital Lexicon
                    </h2>
                    <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.85rem' }}>
                        Biometric-secured vault ·{' '}
                        <span style={{ color: 'var(--accent)' }}>{books.filter(b => b.isPremium).length} locked</span>
                        {' '}·{' '}
                        <span style={{ color: '#10b981' }}>{books.filter(b => !b.isPremium).length} public</span>
                    </p>
                </div>
                <button
                    className="btn btn-secondary"
                    onClick={() => { sessionStorage.removeItem('lexivault_user'); navigate('/login'); }}
                    style={{ padding: '8px 16px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                    <LogOut size={15} /> Sign Out
                </button>
            </div>

            {/* Search + Filter Bar */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Search Input */}
                <div style={{ position: 'relative', flex: '1', minWidth: '200px' }}>
                    <Search size={16} style={{
                        position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)',
                        color: 'var(--text-muted)', pointerEvents: 'none',
                    }} />
                    <input
                        type="text"
                        placeholder="Search by title or author..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{
                            paddingLeft: '40px',
                            paddingRight: searchQuery ? '36px' : '14px',
                            margin: 0,
                        }}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            style={{
                                position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                                background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
                                display: 'flex', alignItems: 'center', padding: '2px',
                            }}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {/* Filter Tabs */}
                <div style={{ display: 'flex', gap: '0', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', padding: '3px' }}>
                    {filterTabs.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveFilter(tab.key)}
                            style={{
                                padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                                fontWeight: '700', fontSize: '0.78rem', whiteSpace: 'nowrap',
                                background: activeFilter === tab.key
                                    ? 'linear-gradient(135deg, #f59e0b, #d97706)'
                                    : 'transparent',
                                color: activeFilter === tab.key ? '#fff' : 'var(--text-muted)',
                                transition: 'all 0.25s',
                                display: 'flex', alignItems: 'center', gap: '5px',
                            }}
                        >
                            <Filter size={11} />
                            {tab.label}
                            <span style={{
                                background: activeFilter === tab.key ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                                borderRadius: '8px', padding: '1px 6px', fontSize: '0.7rem',
                            }}>
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Recently Viewed */}
            {recentBooks.length > 0 && !searchQuery && activeFilter === 'all' && (
                <div style={{ marginBottom: '2rem' }}>
                    <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                        <Clock size={14} /> Recently Viewed
                    </h4>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        {recentBooks.map(book => (
                            <div
                                key={book.id}
                                onClick={() => handleBookClick(book)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: '10px',
                                    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                                    borderRadius: '10px', padding: '8px 14px', cursor: 'pointer',
                                    transition: 'all 0.2s',
                                    flex: '1', minWidth: '160px', maxWidth: '260px',
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(245,158,11,0.1)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                            >
                                <div style={{ width: '36px', height: '50px', backgroundColor: '#1e293b', borderRadius: '6px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                                    <img
                                        src={book.coverUrl}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        alt={book.title}
                                        onError={e => { e.target.style.display = 'none'; }}
                                    />
                                    {!book.coverUrl && <BookOpen size={18} style={{ opacity: 0.4 }} />}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: '700', fontSize: '0.82rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {book.title}
                                    </div>
                                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                                        {book.isPremium ? '🔒 Secured' : '✓ Public'}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <hr style={{ opacity: 0.08, marginTop: '1.5rem' }} />
                </div>
            )}

            {/* Book Grid */}
            {loading ? (
                <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Loader2 size={32} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.5 }} />
                    Loading Library...
                </div>
            ) : filteredBooks.length === 0 ? (
                <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-muted)', animation: 'fadeIn 0.3s ease-out' }}>
                    <BookOpen size={40} style={{ display: 'block', margin: '0 auto 1rem', opacity: 0.3 }} />
                    <p style={{ margin: 0, fontWeight: '700' }}>No books found</p>
                    <p style={{ margin: '4px 0 0', fontSize: '0.85rem' }}>
                        {searchQuery ? `No results for "${searchQuery}"` : 'This category is empty'}
                    </p>
                    <button
                        onClick={() => { setSearchQuery(''); setActiveFilter('all'); }}
                        style={{ marginTop: '1rem', background: 'none', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '8px', color: 'var(--text-muted)', cursor: 'pointer', padding: '8px 18px', fontSize: '0.82rem' }}
                    >
                        Clear filters
                    </button>
                </div>
            ) : (
                <>
                    {searchQuery && (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: '1rem' }}>
                            {filteredBooks.length} result{filteredBooks.length !== 1 ? 's' : ''} for "<strong style={{ color: '#fff' }}>{searchQuery}</strong>"
                        </p>
                    )}
                    <div className="library-grid">
                        {filteredBooks.map(book => (
                            <div key={book.id} className="book-card" onClick={() => handleBookClick(book)}>
                                {book.isPremium && (
                                    <div className="premium-badge"><ShieldCheck size={12} /> SECURE</div>
                                )}
                                <div style={{ overflow: 'hidden', backgroundColor: '#1e293b', minHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <img
                                        src={book.coverUrl}
                                        className="book-cover"
                                        alt={book.title}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        onError={e => { e.target.style.display = 'none'; }}
                                    />
                                    <div style={{ position: 'absolute', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>
                                        <BookOpen size={40} style={{ marginBottom: '8px' }} />
                                        <p style={{ margin: 0, fontSize: '0.8rem' }}>No Cover</p>
                                    </div>
                                </div>
                                <div className="book-info">
                                    <div className="book-title">{book.title}</div>
                                    <div className="book-author">{book.author}</div>
                                    <div style={{ marginTop: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '0.7rem', color: book.isPremium ? 'var(--accent)' : '#10b981', fontWeight: '800', letterSpacing: '0.05em' }}>
                                            {book.isPremium ? '⬡ BIOMETRIC LOCK' : '✓ PUBLIC'}
                                        </span>
                                        {book.isPremium ? <Lock size={13} color="var(--accent)" /> : <ChevronRight size={13} color="#10b981" />}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {showAuth && (
                <BioAuthModal
                    onSuccess={onAuthSuccess}
                    onClose={() => setShowAuth(false)}
                    title={selectedBook?.title}
                />
            )}
        </div>
    );
};

// Inline Loader2 fallback if not from lucide
const Loader2 = ({ size = 20, style, className }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size} height={size}
        viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round"
        className={className}
        style={{ animation: 'spin 1s linear infinite', ...style }}
    >
        <line x1="12" y1="2" x2="12" y2="6" />
        <line x1="12" y1="18" x2="12" y2="22" />
        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
        <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
        <line x1="2" y1="12" x2="6" y2="12" />
        <line x1="18" y1="12" x2="22" y2="12" />
        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
        <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
    </svg>
);

export default Library;
