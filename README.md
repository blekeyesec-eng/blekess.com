# QR-Code Timesheet System - BLEK EYES SECURITY SERVICE

A modern, feature-rich timesheet management system with QR code scanning for clock in/out functionality.

## Features

- **QR Code Scanning**: Clock in/out using QR code scanning via camera or manual entry
- **Guard Management**: Add, edit, and manage security guard profiles with QR codes
- **Site Management**: Manage multiple security site locations
- **Timesheet Management**: Track hours, approve/reject timesheets, and export data
- **Real-time Statistics**: View live dashboard with total hours, active guards, and pending approvals
- **Print QR Codes**: Generate and print QR code ID cards for guards
- **Export Data**: Export timesheets to CSV for reporting

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **html5-qrcode** - QR code scanning functionality
- **lucide-react** - Modern icon library

## Getting Started

### Installation

```bash
# Install dependencies
npm install
```

### Development

```bash
# Start development server
npm run dev
```

The application will be available at `http://localhost:5173`

### Build

```bash
# Build for production
npm run build
```

### Preview Production Build

```bash
# Preview production build
npm run preview
```

## Usage

### Clock In/Out

1. Navigate to the "QR Scanner" tab
2. Select the site location from the dropdown
3. Either:
   - Click "Start Camera" to scan a QR code
   - Or manually enter the employee code (e.g., BE-SEC-0001)
4. The system automatically detects if it's a clock in or clock out based on existing timesheet entries

### Managing Guards

1. Go to the "Guards" tab
2. Click "Add Guard" to create a new guard profile
3. Enter guard name and employee code
4. Set status (Active/Inactive)
5. Use the "Print QR Code" button to generate a printable QR code ID card

### Managing Sites

1. Go to the "Sites" tab
2. Click "Add Site" to create a new security site
3. Enter site name and address
4. Edit or delete sites as needed

### Managing Timesheets

1. Navigate to the "Timesheets" tab
2. View all timesheet entries
3. Filter by status (All, Approved, Pending, Rejected)
4. Search by guard name, site, or date
5. Approve or reject pending timesheets
6. Export data to CSV for reporting

## Default Guards

The system comes with 3 default guards for testing:
- John Doe (BE-SEC-0001)
- Jane Smith (BE-SEC-0002)
- Mike Johnson (BE-SEC-0003)

## Camera Permissions

For QR code scanning to work, you need to:
1. Use HTTPS or localhost
2. Allow camera permissions in your browser
3. Ensure your device has a working camera

If camera access is not available, you can always use manual entry of employee codes.

## License

Proprietary - BLEK EYES SECURITY SERVICE

## Support

For support, please contact BLEK EYES SECURITY SERVICE.