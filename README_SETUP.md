# QR-Code Timesheet System - Setup Instructions

## Project Overview
This is a comprehensive QR-Code based timesheet management system for BLEK EYES SECURITY SERVICE. It allows security guards to clock in/out using QR codes or manual entry, with full management capabilities for timesheets, guards, and sites.

## Features
- ✅ QR Code scanning (camera or manual entry)
- ✅ Timesheet management (create, view, edit, approve/reject, delete)
- ✅ Guard management (add, edit, delete, print QR codes)
- ✅ Site management (add, edit, delete)
- ✅ Real-time statistics dashboard
- ✅ CSV export functionality
- ✅ Responsive design with Tailwind CSS

## Installation

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

The application will open automatically at `http://localhost:3000`

### 3. Build for Production
```bash
npm run build
```

### 4. Preview Production Build
```bash
npm run preview
```

## Usage

### QR Scanner Tab
1. Select a site from the dropdown
2. Either:
   - Click "Start Camera" to scan QR codes with your device camera
   - Enter employee code manually (e.g., BE-SEC-0001) and click "Scan"
3. System automatically detects clock-in or clock-out based on current status

### Timesheets Tab
- View all timesheets with search and filter capabilities
- Add manual timesheets
- Edit existing timesheets
- Approve/reject pending timesheets
- Export timesheets to CSV
- Delete timesheets

### Guards Tab
- View all guards
- Add new guards with employee codes
- Edit guard information
- Print QR codes for guards (opens print dialog)
- Delete guards
- Search guards by name, code, or QR

### Sites Tab
- View all sites
- Add new sites with addresses
- Edit site information
- Delete sites

## Technologies Used
- **React 18** - UI Framework
- **TypeScript** - Type Safety
- **Vite** - Build Tool
- **Tailwind CSS** - Styling
- **html5-qrcode** - QR Code Scanning
- **lucide-react** - Icons

## Camera Access
- Requires HTTPS or localhost for camera access
- Modern browsers with WebRTC support
- Manual QR code entry available as fallback

## Default Data
The system comes with sample data:
- 3 guards (BE-SEC-0001, BE-SEC-0002, BE-SEC-0003)
- 3 sites (Site A, Site B, Site C)
- Sample timesheets

## Notes
- All data is stored in component state (localStorage integration can be added)
- QR codes are generated using an external API service
- Print functionality requires popup permissions

## Future Enhancements
- Backend API integration
- Database persistence
- User authentication & roles
- Advanced reporting
- Mobile app version
- Geolocation tracking
- Photo capture on clock-in/out
