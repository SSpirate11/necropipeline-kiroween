# NecroPipeline Dashboard 🎃

A spooky Halloween-themed dashboard for monitoring and managing pipeline resurrections.

## Features

- 🎨 **Dark Halloween Theme**: Purple and orange color scheme with spooky fonts (Creepster, Nosifer)
- ⚰️ **Animated Icons**: Tombstone cracking, ghost floating, and spell-casting effects
- 📊 **Real-time Updates**: WebSocket connection for live status updates
- 📈 **Statistics Panel**: Track total failures, resurrections, success rate, and average fix time
- 🏆 **Leaderboard**: See the most haunted repositories with themed badges
- 🔊 **Spooky Audio**: Optional background music with mute/unmute control
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Getting Started

### Install Dependencies

```bash
npm install
```

### Development Server

```bash
npm run dev
```

The dashboard will be available at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Configuration

The dashboard connects to the NecroPipeline backend API:

- **API Base URL**: `http://localhost:3000/api`
- **WebSocket URL**: `ws://localhost:3000`

To change these, update the constants in `src/App.tsx`.

## Components

- **Header**: Spooky title with animated coffin icons
- **FailureList**: Displays all pipeline failures with status indicators
- **FailureCard**: Individual failure card with animations based on status
- **Statistics**: Dashboard showing key metrics and failure type breakdown
- **Leaderboard**: Rankings of repositories by resurrection count
- **AudioPlayer**: Background music player with mute control

## Animations

- **Tombstone Crack**: Plays when a pipeline is being resurrected
- **Ghost Float**: Appears on failed resurrections
- **Spell Cast**: Radial glow effect during fix generation
- **Float**: Gentle up/down animation for icons
- **Pulse**: Breathing effect for active processes

## Theme Colors

- Background Dark: `#1a1a1a`
- Background Darker: `#0d0d0d`
- Card Background: `#2a2a2a`
- Purple: `#8b5cf6`
- Orange: `#f97316`
- Green: `#10b981`
- Red: `#ef4444`

## Fonts

- **Creepster**: Main spooky title font
- **Nosifer**: Subtitle and accent font
- **Arial**: Body text fallback

Fonts are loaded from Google Fonts in `index.html`.
