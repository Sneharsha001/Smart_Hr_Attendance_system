# Contributing to HR Smart Attendance System

Thank you for your interest in contributing! This document outlines the process and guidelines for contributing to this project.

## 🚀 Getting Started

1. **Fork** the repository
2. **Clone** your fork locally
3. **Create** a feature branch
4. **Make** your changes
5. **Test** thoroughly
6. **Submit** a Pull Request

## 📋 Development Setup

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)
- Git

### Backend Setup
```bash
cd BACKEND
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your MongoDB URI
python sample_seed.py
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd FRONTEND
npm install
cp .env.example .env
npm run dev
```

## 🎯 Types of Contributions

### 🐛 Bug Fixes
- Fix incorrect business logic
- Resolve API contract mismatches
- Address UI/UX issues

### ✨ New Features
- Additional analytics endpoints
- Enhanced UI components
- Export/import functionality
- Notification system

### 📝 Documentation
- Improve README
- Add code comments
- Create tutorials
- Update API docs

### 🔧 Refactoring
- Code organization improvements
- Performance optimizations
- Type safety enhancements

## 🔨 Code Style Guidelines

### Backend (Python)
- Follow **PEP 8** style guide
- Use **type hints** on all functions
- Write **Pydantic models** for all request/response bodies
- Keep helper functions pure and testable
- Business logic in helpers, not endpoints

### Frontend (TypeScript/React)
- Run `npm run lint` and `npm run typecheck` before committing
- Use **functional components** with hooks
- Avoid `any` — use proper TypeScript interfaces
- Follow existing component patterns
- Use Tailwind CSS utility classes

### Git Commits
- Use **conventional commits**: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- Keep commits atomic (one logical change per commit)
- Write clear, descriptive commit messages

## ✅ Before Submitting a PR

### Backend Checklist
- [ ] All 12 endpoints still pass (`python -c "import requests; ..."`)
- [ ] No regression in business rules (R1-R10)
- [ ] New endpoints follow OpenAPI contract
- [ ] MongoDB indexes created for new queries
- [ ] Error handling consistent (404, 409, 422, 503)

### Frontend Checklist
- [ ] `npm run typecheck` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` succeeds
- [ ] No console errors in browser
- [ ] Responsive at 360px, 768px, 1024px, 1440px, 1920px
- [ ] Loading, empty, and error states work

### General
- [ ] Updated documentation (README, API docs if endpoints changed)
- [ ] No secrets or credentials in code
- [ ] `.env` files not committed
- [ ] Changelog updated (if applicable)

## 🧪 Testing

### Backend
```bash
cd BACKEND
python -c "
import requests
# Run the test script from BACKEND/README.md
"
```

### Frontend
```bash
cd FRONTEND
npm run typecheck
npm run lint
npm run build
```

### Manual Testing
- Test all 6 pages end-to-end
- Verify CORS works between frontend and backend
- Test with different screen sizes
- Verify error handling (network errors, validation errors)

## 📦 Pull Request Process

1. **Title:** Clear, descriptive title following conventional commits
2. **Description:** Explain what changed, why, and how to test
3. **Screenshots:** Include for UI changes
4. **Review:** Address reviewer feedback promptly
5. **Merge:** Squash and merge after approval

## 🏷️ Labels

| Label | Purpose |
|-------|---------|
| `bug` | Something isn't working |
| `enhancement` | New feature or improvement |
| `documentation` | Documentation updates |
| `good first issue` | Good for newcomers |
| `help wanted` | Extra attention needed |
| `backend` | Backend-specific changes |
| `frontend` | Frontend-specific changes |

## 🤝 Code of Conduct

This project follows the [Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). By participating, you agree to uphold this code.

## 📞 Questions?

- Open a [GitHub Discussion](https://github.com/your-username/hr-smart-attendance-system/discussions)
- Check existing [Issues](https://github.com/your-username/hr-smart-attendance-system/issues)
- Review the [Integration Report](INTEGRATION_REPORT.md) for architecture details

---

Thank you for contributing! 🎉