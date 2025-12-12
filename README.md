# Expense Manager

A mobile-first expense management application built with React, Vite, and Tailwind CSS.

## Tech Stack

- **React 19** - UI library
- **Vite 7** - Build tool and development server
- **Tailwind CSS 4** - Utility-first CSS framework
- **PostCSS** - CSS processing
- **Autoprefixer** - Browser compatibility

## Features

- 📱 Mobile-first responsive design
- 💰 Expense tracking
- ⚖️ Settlement management
- 💳 Payment processing
- 🧾 Receipt management
- 🎨 Modern UI with Tailwind CSS
- ⚡ Fast development with Vite HMR
- 🔒 Safe area insets for notched devices

## Getting Started

### Prerequisites

- Node.js 16+ and npm

### Installation

Install dependencies:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The app will open automatically in your browser at `http://localhost:3000`.

### Build

Create a production build:

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview

Preview the production build locally:

```bash
npm preview
```

## Project Structure

```
.
├── src/
│   ├── App.jsx           # Main application component
│   ├── main.jsx          # Application entry point
│   └── index.css         # Global styles and Tailwind directives
├── index.html            # HTML entry point
├── vite.config.js        # Vite configuration
├── tailwind.config.js    # Tailwind CSS configuration
├── postcss.config.js     # PostCSS configuration
└── package.json          # Project dependencies and scripts
```

## Design System

### Colors

- **Primary**: Blue tones (50-900)
- **Secondary**: Purple tones (50-900)
- **Success**: Green (#10b981)
- **Warning**: Amber (#f59e0b)
- **Error**: Red (#ef4444)

### Typography

Mobile-optimized font sizes from `xs` (0.75rem) to `4xl` (2.25rem) with appropriate line heights.

### Spacing

Includes safe area insets for mobile devices with notches or rounded corners.

## Components

The app includes placeholder sections for:

- **Expenses**: Track and manage expenses
- **Settlement**: View settlement details
- **Payments**: Record and view payment history
- **Receipts**: Upload and manage receipts

## License

ISC
