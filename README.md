# QR-Code Timesheet System

A comprehensive React TypeScript application for managing guard timesheets using QR code scanning technology.

## Features

- **QR Code Scanning**: Clock in/out guards using QR code scanning with camera support or manual entry
- **Timesheet Management**: View, create, edit, and delete timesheets with approval/rejection workflow
- **Guard Management**: CRUD operations for guards with QR code generation and printing
- **Site Management**: Manage work sites with addresses
- **Export Functionality**: Export timesheets to CSV format
- **Statistics Dashboard**: View timesheet statistics (total, approved, pending, rejected)
- **Search & Filter**: Search timesheets by guard or site, filter by status

## Tech Stack

- React 18
- TypeScript
- Vite
- HTML5-QRCode library for QR scanning
- Lucide React for icons

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to the URL shown in the terminal (typically `http://localhost:5173`)

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Usage

### QR Code Scanning

1. Navigate to the "Scanner" tab
2. Click "Clock In" or "Clock Out" to select the action
3. Click "Start Camera" to begin scanning QR codes
4. Alternatively, manually enter the QR code in the text field

### Managing Guards

1. Go to the "Guards" tab
2. Click "Add Guard" to create a new guard
3. Use the edit/delete buttons to manage existing guards
4. Click the printer icon to print a guard's QR code

### Managing Sites

1. Go to the "Sites" tab
2. Click "Add Site" to create a new work site
3. Use the edit/delete buttons to manage existing sites

### Managing Timesheets

1. Go to the "Timesheets" tab
2. View all timesheets in the table
3. Use search and filter to find specific timesheets
4. Click "Add Timesheet" to manually create a timesheet
5. Approve/reject pending timesheets
6. Export timesheets to CSV using the "Export CSV" button

## Notes

- Camera access requires HTTPS or localhost (secure context)
- QR codes are generated automatically for guards using the format: `GUARD_{EMPLOYEE_CODE}`
- Timesheets are stored in local component state (consider adding backend integration for production)

## License

MIT