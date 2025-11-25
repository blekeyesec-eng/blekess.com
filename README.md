# Blek Eyes Security - QR Timesheet System

A comprehensive timesheet management system for security guards using QR code scanning technology. This web application enables security personnel to clock in and out by scanning QR codes, while providing administrators with tools to manage guards, sites, and timesheet records.

## Features

- **QR Code Scanning**: Guards can clock in/out by scanning their personal QR codes and site QR codes
- **Real-time Dashboard**: View live statistics including active guards, total hours, pending approvals, and missed check-ins
- **Guard Management**: Add, edit, and manage security guard profiles with printable QR codes
- **Site Management**: Maintain a database of security sites with location tracking and QR codes
- **Timesheet Management**: View, filter, edit, approve, and reject timesheet entries
- **CSV Export**: Export timesheet data for payroll and reporting purposes
- **Manual Entry**: Add timesheet entries manually when needed
- **Status Tracking**: Track timesheet approval status (pending, approved, rejected)

## Technology Stack

- **React 18** - Modern UI library
- **TypeScript** - Type-safe JavaScript
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **html5-qrcode** - QR code scanning library
- **Lucide React** - Beautiful icon library

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn package manager
- A modern web browser with camera access for QR scanning

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd workspace
```

2. Install dependencies:
```bash
npm install
```

## Running the Application

### Development Mode

Start the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Production Build

Build the application for production:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

## Usage Guide

### For Security Guards

1. **Clock In**:
   - Navigate to the "Scan QR" tab
   - Select "Clock In"
   - Click "Start Camera"
   - Scan your personal guard QR code
   - Scan the site QR code
   - Confirm the entry

2. **Clock Out**:
   - Navigate to the "Scan QR" tab
   - Select "Clock Out"
   - Click "Start Camera"
   - Scan your personal guard QR code
   - System will automatically calculate total hours worked

### For Administrators

1. **Managing Guards**:
   - Go to the "Guards" tab
   - Click "Add Guard" to create new guard profiles
   - Fill in guard details (name, employee ID, phone, email)
   - Click "Print QR" to generate and print the guard's unique QR code
   - Use Edit/Delete buttons to modify guard information

2. **Managing Sites**:
   - Go to the "Sites" tab
   - Click "Add Site" to register new locations
   - Enter site name and location
   - Click "Print QR" to generate site QR codes
   - Post the QR code at the site location

3. **Managing Timesheets**:
   - Go to the "Timesheets" tab
   - Use filters to search by status, guard, site, or date range
   - Approve or reject pending entries
   - Edit entries if corrections are needed
   - Click "Export CSV" to download timesheet data
   - Use "Add Manual Entry" for entries that weren't scanned

## Project Structure

```
/workspace
├── src/
│   ├── components/
│   │   └── TimesheetSystem.tsx    # Main application component
│   ├── App.tsx                     # Root component
│   ├── main.tsx                    # Application entry point
│   └── index.css                   # Global styles with Tailwind
├── public/                         # Static assets
├── index.html                      # HTML template
├── package.json                    # Dependencies and scripts
├── tsconfig.json                   # TypeScript configuration
├── vite.config.ts                  # Vite configuration
├── tailwind.config.js              # Tailwind CSS configuration
└── postcss.config.js               # PostCSS configuration
```

## Camera Permissions

The QR scanning feature requires camera access. When prompted by your browser:
1. Click "Allow" to grant camera permissions
2. If denied, you can enable it in your browser settings
3. For mobile devices, ensure the browser has camera permissions in your device settings

## Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (iOS 11+)
- Opera: Full support

## Security Notes

- All data is stored in browser memory (no backend by default)
- QR codes are generated using unique identifiers
- Consider implementing authentication for production use
- Add database integration for persistent data storage

## Development

### Linting

Run ESLint to check code quality:
```bash
npm run lint
```

### Type Checking

TypeScript type checking is run automatically during build:
```bash
npm run build
```

## Future Enhancements

- Backend API integration for persistent data storage
- User authentication and role-based access control
- Mobile app version
- Push notifications for missed check-ins
- GPS location verification
- Shift scheduling integration
- Advanced reporting and analytics
- Biometric verification
- Multi-language support

## Troubleshooting

### Camera Not Working
- Ensure browser has permission to access camera
- Check that you're using HTTPS (required for camera access in most browsers)
- Try a different browser
- Restart your browser/device

### QR Code Not Scanning
- Ensure adequate lighting
- Hold device steady
- Clean camera lens
- Ensure QR code is clear and not damaged

### Build Errors
- Delete `node_modules` and run `npm install` again
- Clear npm cache: `npm cache clean --force`
- Ensure you're using Node.js v16 or higher

## Support

For issues, questions, or feature requests, please contact the development team or open an issue in the repository.

## License

Copyright © 2025 Blek Eyes Security. All rights reserved.