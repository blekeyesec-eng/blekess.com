# QR-Code Timesheet System

A comprehensive React TypeScript application for managing guard timesheets using QR code scanning or manual entry.

## Features

- **QR Code Scanning**: Clock in/out guards using QR code scanning via camera
- **Manual Entry**: Support for manual QR code entry
- **Timesheet Management**: View, add, edit, approve, reject, delete, and export timesheets
- **Guard Management**: Add, edit, delete guards and print QR codes
- **Site Management**: Add, edit, delete sites
- **Real-time Statistics**: Track active guards, pending timesheets, and total hours
- **Search & Filter**: Search timesheets and guards, filter by status

## Tech Stack

- React 18
- TypeScript
- Vite
- html5-qrcode (QR code scanning)
- lucide-react (Icons)

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Usage

1. **Scan QR Code**: Navigate to the "Scan QR" tab, select a site, and scan a guard's QR code to clock in/out
2. **Manage Timesheets**: View all timesheets, approve/reject pending entries, or manually add/edit timesheets
3. **Manage Guards**: Add new guards (QR codes are auto-generated), edit guard information, or print QR codes
4. **Manage Sites**: Add, edit, or delete sites where guards work

## Project Structure

```
/workspace
├── src/
│   ├── TimesheetSystem.tsx  # Main component
│   ├── App.tsx              # App entry point
│   ├── main.tsx             # React DOM renderer
│   └── index.css           # Global styles
├── index.html              # HTML template
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript config
└── vite.config.ts          # Vite config
```

## Notes

- Camera permissions are required for QR code scanning
- Data is stored in component state (mock data) - consider integrating with a backend for production use
- QR codes are generated automatically when adding new guards