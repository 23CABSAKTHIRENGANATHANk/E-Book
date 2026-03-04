from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import os, json
from datetime import datetime

app = Flask(__name__)
CORS(app)

basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'ebooks.sqlite')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

# ─── Models ────────────────────────────────────────────────────────────────────

class Admin(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    face_descriptor = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {"id": self.id, "username": self.username, "faceDescriptor": json.loads(self.face_descriptor)}

class Book(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    author = db.Column(db.String(100))
    cover_url = db.Column(db.Text)
    content = db.Column(db.Text)
    is_premium = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {"id": self.id, "title": self.title, "author": self.author,
                "coverUrl": self.cover_url, "content": self.content, "isPremium": self.is_premium}

# ─── Seed Data ─────────────────────────────────────────────────────────────────

SEED_BOOKS = [
    ("The Cyber Frontier", "A. Turing", "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400&q=80",
     "In the digital age, data is the new currency. This encrypted volume explores the frontier where silicon meets soul, uncovering how technology reshapes human identity, governance, and the very fabric of civilization. Access is a privilege, not a right.", True),
    ("Neural Networks 101", "G. Hinton", "https://images.unsplash.com/photo-1509228468518-180dd48227b2?w=400&q=80",
     "Deep learning begins with a simple idea: what if machines could learn like the human brain? This guide demystifies layers, weights, and backpropagation in plain language. A foundational text for every aspiring AI engineer.", False),
    ("Quantum Horizons", "R. Feynman", "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&q=80",
     "Reality is stranger than fiction. Quantum mechanics challenges our intuition at every turn — particles exist in multiple states, entanglement defies distance, and observation collapses possibility into fact. Dive into the universe at its smallest scale.", True),
    ("The Silent Algorithm", "N. Chomsky", "https://images.unsplash.com/photo-1516616370751-86d6bd8b0651?w=400&q=80",
     "Language, power, and computation converge in this landmark investigation of how algorithms now shape public discourse, political outcomes, and the way we understand truth. A must-read for the information age.", True),
    ("Biohacking Tomorrow", "C. Venter", "https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=400&q=80",
     "The human genome is no longer destiny — it is code waiting to be rewritten. Explore CRISPR, synthetic biology, and the ethical frontier of designer humans. Who owns your DNA in the algorithmic century?", True),
    ("Dark Data", "D. Hand", "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=400&q=80",
     "Every database has shadows. Dark data — the information collected but never analysed — holds secrets that could transform industries. This volume is an investigator's guide to the hidden 80% of all data ever recorded.", False),
    ("Cryptography Unmasked", "B. Schneier", "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=400&q=80",
     "Encryption is the armour of the digital world. From Caesar's cipher to post-quantum cryptography, this definitive guide traces the arms race between code-makers and code-breakers across three millennia. Biometric access required.", True),
    ("The Ethics of AI", "S. Russell", "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=400&q=80",
     "As artificial intelligence grows more powerful, its alignment with human values becomes the defining challenge of our era. This seminal work proposes a framework for beneficial AI — intelligent machines that defer to human preferences.", False),
    ("Silicon Valley Decoded", "W. Isaacson", "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&q=80",
     "Inside the garages, dorm rooms, and pitch meetings that birthed trillion-dollar empires, this chronicle reveals the obsessions, rivalries, and breakthroughs behind the greatest wealth creation in history. Restricted circulation.", True),
    ("Space & Code", "E. Musk", "https://images.unsplash.com/photo-1454789548928-9efd52dc4031?w=400&q=80",
     "Two frontiers converge: the software revolution and the conquest of space. This vision document explores multiplanetary civilisation, rocket algorithms, and the open-source future of human expansion beyond Earth.", True),
]

with app.app_context():
    db.create_all()
    if Admin.query.count() == 0:
        db.session.add(Admin(username="admin", password="admin123"))
    if Book.query.count() == 0:
        for t, a, c, content, p in SEED_BOOKS:
            db.session.add(Book(title=t, author=a, cover_url=c, content=content, is_premium=p))
    db.session.commit()

# ─── Auth Routes ───────────────────────────────────────────────────────────────

@app.route('/api/auth/admin-login', methods=['POST'])
def admin_login():
    data = request.json
    admin = Admin.query.filter_by(username=data.get('username', 'admin'),
                                  password=data.get('password')).first()
    if admin:
        return jsonify({"success": True, "username": admin.username})
    return jsonify({"error": "Invalid admin credentials"}), 401

@app.route('/api/auth/face-login', methods=['POST'])
def face_login():
    """Accepts faceDescriptor and returns matched username or error."""
    data = request.json
    descriptor_in = data.get('faceDescriptor', [])
    users = User.query.all()
    if not users:
        return jsonify({"error": "No registered users found"}), 404

    import numpy as np
    query = np.array(descriptor_in)
    best_user, best_dist = None, 9999

    for u in users:
        stored = np.array(json.loads(u.face_descriptor))
        dist = float(np.linalg.norm(query - stored))
        if dist < best_dist:
            best_dist = dist
            best_user = u

    THRESHOLD = 0.55
    if best_dist < THRESHOLD:
        return jsonify({"success": True, "username": best_user.username, "distance": best_dist})
    return jsonify({"error": "Face not recognised"}), 401

# ─── User Routes ───────────────────────────────────────────────────────────────

@app.route('/api/users', methods=['GET', 'POST'])
def manage_users():
    if request.method == 'POST':
        data = request.json
        if User.query.filter_by(username=data['username']).first():
            return jsonify({"error": "Username already exists"}), 400
        db.session.add(User(username=data['username'], face_descriptor=json.dumps(data['faceDescriptor'])))
        db.session.commit()
        return jsonify({"message": "User registered"}), 201
    return jsonify([u.to_dict() for u in User.query.all()])

@app.route('/api/users/<int:user_id>', methods=['DELETE'])
def delete_user(user_id):
    u = User.query.get(user_id)
    if u:
        db.session.delete(u)
        db.session.commit()
        return jsonify({"message": "User deleted"})
    return jsonify({"error": "Not found"}), 404

# ─── Book Routes ───────────────────────────────────────────────────────────────

@app.route('/api/books', methods=['GET', 'POST'])
def manage_books():
    if request.method == 'POST':
        d = request.json
        db.session.add(Book(title=d['title'], author=d.get('author', 'Unknown'),
                            cover_url=d.get('coverUrl', ''), content=d.get('content', ''),
                            is_premium=d.get('isPremium', True)))
        db.session.commit()
        return jsonify({"message": "Book added"}), 201
    return jsonify([b.to_dict() for b in Book.query.all()])


@app.route('/api/books/<int:book_id>', methods=['PUT', 'DELETE'])
def book_detail(book_id):
    b = Book.query.get(book_id)
    if not b:
        return jsonify({"error": "Book not found"}), 404

    if request.method == 'PUT':
        d = request.json
        b.title      = d.get('title',     b.title)
        b.author     = d.get('author',    b.author)
        b.cover_url  = d.get('coverUrl',  b.cover_url)
        b.content    = d.get('content',   b.content)
        b.is_premium = d.get('isPremium', b.is_premium)
        db.session.commit()
        return jsonify({"message": "Book updated", "book": b.to_dict()})

    # DELETE
    db.session.delete(b)
    db.session.commit()
    return jsonify({"message": "Book deleted"})

if __name__ == '__main__':
    app.run(port=5000, debug=True)

