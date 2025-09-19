# 📚 QuizVerse — Gamified Quiz App for Learning & Engagement

**Developer:** Ng Chun Peng  
**Module:** CM3050 Mobile Development

---

## 🧾 Overview

**QuizVerse** is a mobile quiz application built with React Native and Supabase, designed to promote daily learning through gamified experiences. The app includes dynamic quiz sets, daily challenges, streak rewards, XP tracking, unlockable badges, and full user personalization features including theme and avatar customization.

---

## 🚀 Features

- 🔐 User authentication (Sign up, Login, Forgot password)
- 🧠 24 quiz categories with randomized quiz sets
- 🎯 Daily challenge module with balanced question difficulty
- 🧾 XP tracking, progress saving, and resume support
- 🏅 Badge system based on quiz completion, accuracy, streaks, and sharing
- 🎨 Customizable themes and avatars
- 📍 Auto-detected user location
- 🔔 Scheduled notifications (Demo set at 6 PM daily)

---

## 🛠️ Getting Started

### Option 1: Open in Expo Snack

🔗 **[Launch on Snack](https://snack.expo.dev/@cpng/quizverse)**  
📱 Scan the QR with **Expo Go** app to view it live on mobile.

### Option 2: Run Locally

1. Download the project from Snack or clone it into your machine.

2. Open terminal in the project folder:
   `npm install`

3. Start the project:
   `npm start`

4. Scan the QR using the Expo Go app to run directly on your mobile phone.

---

## 🧪 Demo Login Credentials

For testing purposes, you can log in using the following account:

- Email: `quizverse321@gmail.com`

- Password: `hello123`

---

## 📝 Notes

- **Supabase** is used for:

  - User authentication (Sign Up, Login, Forgot Password)
  - User profile storage and update
  - Quiz activity syncing (completion, XP, progress)

- **Open Trivia DB** is the primary data source for all quiz questions:  
  🔗 [https://opentdb.com/](https://opentdb.com/)

- **ZenQuotes.io API** is used to fetch a daily motivational quote shown on the result screen:  
  🔗 [https://zenquotes.io/](https://zenquotes.io/)

- **AsyncStorage** is used for:
  - Caching quiz data
  - Storing offline progress
  - Retaining user preferences (theme, sound, haptics)

---

## 📂 Folder Structure (Simplified)

```plaintext
├── assets/               # App icons, themes, quiz & category images
├── components/           # UI components (BadgeModal, QuizCard, etc.)
├── hooks/                # Custom React hooks (useQuiz, useLocation)
├── screens/              # App screens (Home, Quiz, Result, Settings)
├── utils/                # Helper logic (quizStats, theme context, Supabase helpers)
├── App.js                # App entry point
├── app.json              # Expo configuration
├── __tests__/
  ├── components          # Tests for individual reusable UI components
  ├── integration         # Tests for full screen flows and feature integration
  ├── utils               # Unit tests for utility logic and helper modules
```

---

## ✅ Testing Information

This project includes a comprehensive set of unit, component, and integration tests to ensure reliability, feature correctness, and UI consistency. However, due to limitations of Expo Snack, test files are not included in the Snack environment and cannot be run online.

🔬 How to Run Tests Locally
To execute all test suites:

- `npm install`
- `npm test`

This will run all test files located inside the __tests__ directory and print the summary to the console.