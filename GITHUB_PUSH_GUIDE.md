# How to Push Your Project to GitHub

## ✅ Image Fix Summary
Your image loading issues have been fixed:
- Added placeholder backgrounds for missing covers
- Images now display gracefully even if external URLs fail to load
- Dark placeholders (`#1e293b`) with icons appear when images are unavailable

---

## 📋 Step-by-Step GitHub Push Instructions

### **1️⃣ Initialize Git Repository (First Time Only)**
```powershell
cd c:\Users\sakth\Downloads\E-Book
git init
```

### **2️⃣ Create `.gitignore` File**
Create a file named `.gitignore` in your project root with:
```
node_modules/
.venv/
__pycache__/
*.pyc
.env
.DS_Store
.vscode
mongodb_data/
*.sqlite
*.log
dist/
build/
.idea/
```

### **3️⃣ Stage All Files**
```powershell
git add .
```

### **4️⃣ Initial Commit**
```powershell
git commit -m "Initial commit: E-Book library with biometric authentication"
```

### **5️⃣ Create GitHub Repository**
1. Go to https://github.com/new
2. Enter repository name: `e-book-library` (or your preferred name)
3. Choose **Public** or **Private**
4. **Do NOT** initialize with README, .gitignore, or license
5. Click **Create Repository**

### **6️⃣ Add Remote and Push**
```powershell
git remote add origin https://github.com/YOUR_USERNAME/e-book-library.git
git branch -M main
git push -u origin main
```
**Replace `YOUR_USERNAME` with your actual GitHub username**

---

## 📝 Create a Professional README.md

Create a `README.md` file in your project root:

```markdown
# 📚 LexiVault - Biometric E-Book Library

A secure, biometric-authenticated digital library with facial recognition for user access control.

## 🎯 Features

- **Facial Recognition Login** - Secure biometric authentication
- **Encrypted Book Access** - Premium books require face authentication
- **Public Library** - Free public access books
- **Admin Panel** - Manage books and users
- **Attendance Tracking** - Track user access logs
- **Real-time Updates** - SQLite & MongoDB databases

## 🛠 Tech Stack

### Frontend
- React with Vite
- TensorFlow.js (Face API)
- Lucide React Icons
- Axios HTTP client

### Backend
- Node.js (Employee Management)
- Python Flask (Book Management & Authentication)
- SQLite & MongoDB databases
- CORS enabled

## 📦 Installation

### Prerequisites
- Node.js 16+
- Python 3.8+
- npm or yarn

### Setup

1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/e-book-library.git
cd e-book-library
```

2. Install Frontend Dependencies
```bash
cd "program file\frontend"
npm install
cd ../..
```

3. Install Backend Dependencies
```bash
cd "program file\backend"
npm install
cd ../..
```

4. Setup Python Backend
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r "program file\python_backend\requirements.txt"
```

## 🚀 Running the Application

### Windows
```batch
start.bat
```

### Manual Start (All 3 services needed):

**Terminal 1 - Frontend (Vite Dev Server)**
```bash
cd "program file\frontend"
npm run dev
```

**Terminal 2 - Node.js Backend**
```bash
cd "program file\backend"
npm start
```

**Terminal 3 - Python Backend**
```bash
python -m venv .venv
.venv\Scripts\activate
cd "program file\python_backend"
python app.py
```

## 📖 Usage

1. **Frontend**: http://localhost:5173
2. **Node API**: http://localhost:3001
3. **Python API**: http://localhost:5000

### Default Credentials
- Admin Username: `admin`
- Admin Password: `admin123`

## 🔐 Key Endpoints

### Authentication
- `POST /api/auth/admin-login` - Admin login
- `POST /api/auth/face-login` - Facial recognition login

### Books
- `GET /api/books` - List all books
- `POST /api/books` - Add new book
- `PUT /api/books/<id>` - Update book
- `DELETE /api/books/<id>` - Delete book

### Users
- `GET /api/users` - List enrolled users
- `POST /api/users` - Enroll new user
- `DELETE /api/users/<id>` - Remove user

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## ✨ Features Coming Soon

- Two-factor authentication
- Book recommendations
- Dark mode toggle
- Multi-language support
- Mobile app (React Native)

---

**Made with ❤️ by Your Name**
```

### **7️⃣ Update README and Push**
```powershell
git add README.md
git commit -m "Add comprehensive README documentation"
git push
```

---

## 🔄 Ongoing GitHub Workflows

### **After Making Changes**
```powershell
git status                           # See what changed
git add .                           # Stage all changes
git commit -m "Describe your changes"
git push origin main                # Push to GitHub
```

### **Working with Branches (Recommended)**
```powershell
# Create a new feature branch
git checkout -b feature/new-feature

# Make your changes, then commit
git add .
git commit -m "Add new feature"

# Push branch to GitHub
git push origin feature/new-feature

# Create Pull Request on GitHub
# Merge after review
```

### **Pulling Latest Changes**
```powershell
git pull origin main
```

---

## ⚠️ Important Notes

### **Don't Commit:**
- `node_modules/` (add to .gitignore)
- `__pycache__/` (Python cache)
- `.venv/` (Virtual environment)
- `mongodb_data/` (Database files)
- `.env` files (Contains secrets)
- `*.sqlite` files (Local database)

### **Security:**
- Never commit API keys or passwords
- Use environment variables for secrets
- Create `.env` file (not tracked) for local development

---

## 🎓 Useful Git Commands

| Command | Purpose |
|---------|---------|
| `git log --oneline` | View commit history |
| `git diff` | See what changed |
| `git reset HEAD~1` | Undo last commit |
| `git stash` | Temporarily save changes |
| `git clone <url>` | Clone a repository |

---

## 💡 Pro Tips

1. **Use meaningful commit messages** - "Fixed image loading" not "update"
2. **Commit frequently** - Small commits are easier to track
3. **Use branches** - Keep main branch clean
4. **Write good README** - People need to understand your project
5. **Keep dependencies updated** - Regular maintenance prevents bugs

---

**Happy coding! 🚀**
```
