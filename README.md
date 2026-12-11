# StaySwift Frontend

![Frontend CI](https://github.com/pobbathi-vivek/stayswift-frontend/actions/workflows/ci.yml/badge.svg)

React web app for StaySwift, a multi-hotel booking system. It works with the [stayswift-backend](https://github.com/pobbathi-vivek/stayswift-backend) API.

## Features

- Register, log in and log out with JWT
- Browse hotels and view rooms
- Book rooms and manage your bookings
- Owner dashboard to manage hotels, rooms and bookings
- Admin page to create staff accounts
- Navigation that changes by role

## Tech stack

React, Vite, React Router, Axios, Tailwind CSS

## Run locally

**Prerequisites:** Node.js 20 or newer, and the backend running on port 8084.

1. Install packages:

   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and set the API address:

   ```
   VITE_API_URL=http://localhost:8084
   ```

3. Start the dev server:

   ```
   npm run dev
   ```

Open `http://localhost:5173`.

## Build

```
npm run build
```

## Notes

The login token is stored in `localStorage`. An axios interceptor adds it to every request and clears the login when the API returns 401.
