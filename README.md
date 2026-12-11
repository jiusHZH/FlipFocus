# FlipFocus

CS385FZ Mobile Application Development — Final Project (2026–2027 S1).

## Project Description

**FlipFocus** is a minimalist personal study timer and focus companion mobile application designed for university students. It combines a physical "flip phone face-down to focus" interaction with visual emotional rewards: each completed focus session grows a subject-specific plant on the user's personal 2.5D knowledge planet, where tapping any plant revisits the study reflection note from that session.

### Planned Core Modules

1. **User Authentication (`Auth`)**: Email/password registration, login, input validation, and secure token persistence.
2. **Flip-to-Focus Timer (`Focus`)**: Subject & target duration selection, face-down orientation detection, grace-period warning when picked up early, completion feedback, and post-session reflection notes.
3. **Virtual Knowledge Planet (`Planet`)**: Lightweight 2.5D planet view rendering plants earned from past focus sessions, with interactive reflection history and milestone visual stages.
4. **Subjects & Goals (`Subjects`)**: Dedicated non-auth CRUD form for creating, editing, and deleting study subjects with theme colors, weekly duration targets, and assigned plant species.
5. **Stats & Logs (`Stats & Logs`)**: Aggregated focus duration, completion rate, per-subject breakdown charts, and editable/deletable session history.

## Tech Stack

- **Frontend (Mobile Client)**: React Native with Expo (navigation, device sensors, haptics, keep-awake, secure token storage)
- **Backend (RESTful API)**: To be finalized and initialized (e.g., Node.js/Express or FastAPI with JWT authentication and input validation)
- **Database**: Persistent SQL or NoSQL database storing `Users`, `Subjects`, and `FocusSessions`

## Repository Structure

```text
FlipFocus/
├── .gitignore
└── README.md
```

> Planned layout as development progresses: `mobile/` (Expo React Native app), `server/` (backend API & database), and `docs/` (screenshots, demo assets, and documentation).

## Installation & Running Instructions

Setup and run commands for both the backend server and the Expo mobile client will be added here once the application scaffolds are initialized.

## Screenshots & Video Demo

- **App Screenshots**: To be added upon UI implementation.
- **Video Demo (1–3 minutes)**: To be recorded and linked/packaged for final submission.
