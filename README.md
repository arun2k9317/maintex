# Maintex

A B2B2C facility-management mobile app built with **Expo (Expo Router)**, **React Native**, and **TypeScript**.

The app currently runs entirely on **dummy JSON data** with state managed through the **Context API**. The service layer (`src/services/api.ts`) mimics an async backend so screens can be wired to a real PostgreSQL API later by swapping that one file.

## Getting started

```bash
npm install
npx expo start
```

Then press `a` (Android), `i` (iOS), or `w` (web), or scan the QR code with Expo Go.

## Demo logins

Every demo account uses the password **`maintex123`**. The login screen also has quick-fill chips for each role.

| Role       | Email                            |
| ---------- | -------------------------------- |
| Admin      | `admin@maintex.com`              |
| Caretaker  | `caretaker.green@maintex.com`    |
| Resident   | `sneha@greenmeadows.com`         |
| Technician | `manoj.tech@maintex.com`         |

Login routes each user to a role-specific tab dashboard.

## Roles & capabilities

- **Admin** — master dashboard, assign requests to technicians, CRUD services, view staff & communities, monthly reports.
- **Caretaker / Association** — community dashboard, manage residents, raise requests, consolidated reports.
- **Resident** — raise requests from the AMC catalog, track live status, see assigned technician.
- **Technician** — daily task list, update status, attach post-work photos (`expo-image-picker`), capture a digital signature (`react-native-signature-canvas`) to close a task.

## Project structure

```
src/
  app/                     # Expo Router (file-based routes)
    _layout.tsx            # Root stack + AuthProvider + route guard
    index.tsx              # Login screen (role-based routing)
    (admin)/               # Admin tab group
    (caretaker)/           # Caretaker tab group
    (resident)/            # Resident tab group
    (technician)/          # Technician tab group
    request/[id].tsx       # Shared request detail (assign / track / complete)
  components/              # Reusable UI kit (Screen, Card, Button, Badge, ...)
  constants/theme.ts       # Monochrome design tokens
  context/AuthContext.tsx  # Auth state via Context API
  hooks/                   # useTheme, useAsync
  services/api.ts          # Simulated backend over the dummy data
  types/index.ts           # Domain interfaces
  data/                    # Dummy JSON fixtures
```

## Data model

See `src/types/index.ts` for the full contract: `User` (Admin/Caretaker/Resident/Technician), `Community`, `Service`, `ServiceRequest`, and `WorkLog`. The JSON files in `src/data` conform to these types and are the seed for the eventual PostgreSQL schema.

## Design

Monochromatic, minimalist grayscale theme with light/dark support. Status and priority are communicated through pill weight/fill rather than colour to stay on-brand.
