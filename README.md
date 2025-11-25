# QR-Code Timesheet System - Blek Eyes Security Service

A modern, comprehensive timesheet management system with QR code scanning capabilities for security guards.

## Features

- **QR Code Scanning**: Clock in/out using camera-based QR code scanning or manual entry
- **Timesheet Management**: View, search, filter, approve, reject, edit, and export timesheets
- **Guard Management**: Add, edit, delete, and print QR codes for security guards
- **Site Management**: Manage security sites and locations
- **Real-time Stats**: View today's hours, active guards, pending approvals, and missed check-ins
- **CSV Export**: Export filtered timesheets to CSV format
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **html5-qrcode** - QR code scanning
- **lucide-react** - Icon library

## Getting Started

### Prerequisites

- Node.js 16+ and npm/yarn installed

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

### Development

Start the development server:

```bash
npm run dev
```

The application will open automatically at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The build output will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## Usage

### QR Scanner

1. Navigate to the "QR Scanner" tab
2. Select a site location
3. Click "Start Camera" to scan QR codes or enter employee code manually
4. The system automatically detects clock in/out based on existing timesheets

### Timesheets

- View all timesheets with search and filter capabilities
- Click on any timesheet to view details
- Approve/reject pending timesheets
- Edit or delete existing timesheets
- Export filtered data to CSV

### Guards

- Add new security guards with unique employee codes
- Edit guard information
- Print QR codes for guard ID cards
- View which guards are currently clocked in

### Sites

- Add new security sites/locations
- Edit site information
- Delete unused sites

## Camera Requirements

- HTTPS connection or localhost (required for camera access)
- Modern browser with MediaDevices API support
- Camera permissions granted

## License

© 2025 Blek Eyes Security Service. All rights reserved.
