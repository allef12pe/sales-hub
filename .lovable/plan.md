

# Login Screen & Mock Auth System

## Overview
Build a Google Stitch-inspired login page with mock authentication for 7 roles, using a dark minimalist aesthetic. Authentication state persists via localStorage and exposes user roles app-wide via React Context.

## Visual Direction
Dark background (#0a0a0a / near-black), clean white typography, generous whitespace, rounded card with subtle border, Google-style button treatment. Inspired by the Stitch screenshot: minimal chrome, centered content, premium feel.

## Files to Create/Modify

### 1. Auth Context & Mock Data
**`src/contexts/AuthContext.tsx`**
- Define `User` type: `{ id, name, email, password, roles: string[] }`
- Hardcoded array of 7 mock users (all password: "123"):
  - sdr@email.com (SDR), closer@email.com (CLOSER), social.seller@email.com (SOCIAL_SELLER), sdr.lider@email.com (SDR_LEADER), closer.lider@email.com (CLOSER_LEADER), growth@email.com (GROWTH_LEADER), admin@email.com (ADMIN)
- `AuthProvider` wrapping the app with `login()`, `logout()`, `user`, `isAuthenticated`
- Persist to localStorage on login; restore on mount
- Expose role via context for future RBAC gating

### 2. Login Page
**`src/pages/Login.tsx`**
- Full-screen dark background matching Google Stitch aesthetic
- Centered card with:
  - App title/logo area ("Sales Hub" or similar branding)
  - Email input field (dark-styled)
  - Password input field
  - "Sign in" primary button
  - "Sign in with Google" mock button (shows toast: "Mock login only")
- Error toast on invalid credentials
- Redirect to `/dashboard` on success

### 3. Dashboard Placeholder
**`src/pages/Dashboard.tsx`**
- Minimal placeholder page showing logged-in user name and role
- Logout button
- Dark theme consistent with login

### 4. Protected Route Component
**`src/components/ProtectedRoute.tsx`**
- Wraps routes requiring authentication
- Redirects to `/login` if not authenticated

### 5. Theme & Styling Updates
**`src/index.css`**
- Update CSS variables for dark-first design system matching Google Stitch palette

### 6. App Router Updates
**`src/App.tsx`**
- Wrap app with `AuthProvider`
- Add routes: `/login`, `/dashboard`
- Root `/` redirects based on auth state
- Protected routes for `/dashboard`

## Technical Details

```text
Route Flow:
  / ──→ authenticated? ──→ /dashboard
                      └──→ /login

Auth State (localStorage):
  key: "sales_hub_user"
  value: JSON user object (without password)

Context Shape:
  { user, isAuthenticated, login(email, pwd), logout() }
```

## Acceptance Criteria Coverage
- Google Stitch dark minimalism applied to login screen
- All 7 users authenticate with password "123"
- Auth persists across page refresh via localStorage
- Wrong credentials trigger error toast
- Mock Google button shows notification
- User role exposed globally for future RBAC

