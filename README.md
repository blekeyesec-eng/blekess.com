# QR-Code Timesheet System

A comprehensive QR-Code based timesheet management system for **BLEK EYES SECURITY SERVICE**. This system allows security guards to clock in/out using QR codes (via camera or manual entry) with complete management capabilities for timesheets, guards, and sites.

## 🚀 Features

- **QR Code Scanning**: Camera-based scanning or manual code entry
- **Timesheet Management**: Create, view, edit, approve/reject, and delete timesheets
- **Guard Management**: Add, edit, delete guards, and print QR code badges
- **Site Management**: Manage security site locations
- **Real-time Dashboard**: Live statistics and monitoring
- **CSV Export**: Export timesheets for reporting
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## 📋 Prerequisites

- Node.js 18+ and npm

## ⚙️ Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

   The application will automatically open at `http://localhost:3000`

3. **Build for production:**
   ```bash
   npm run build
   ```

4. **Preview production build:**
   ```bash
   npm run preview
   ```

## 📖 Usage

### QR Scanner Tab
1. Select a site from the dropdown
2. **Option A:** Click "Start Camera" to scan QR codes with your device camera
3. **Option B:** Enter employee code manually (e.g., `BE-SEC-0001`) and click "Scan"
4. System automatically handles clock-in or clock-out based on current status

### Timesheets Tab
- View all timesheets with search and filtering
- Add manual timesheets
- Edit existing entries
- Approve/reject pending timesheets
- Export data to CSV
- Delete records

### Guards Tab
- View all security guards
- Add new guards with employee codes
- Edit guard information and status
- **Print QR codes** for ID badges (opens print dialog)
- Search by name, code, or QR
- Delete guards

### Sites Tab
- View all security sites
- Add new site locations with addresses
- Edit site information
- Delete sites

## 🛠️ Technologies

- **React 18** - UI Framework
- **TypeScript** - Type Safety
- **Vite** - Build Tool & Dev Server
- **Tailwind CSS** - Styling
- **html5-qrcode** - QR Code Scanning Library
- **lucide-react** - Icon Library

## 📱 Camera Access

- Requires **HTTPS** or **localhost** for camera access
- Works with modern browsers supporting WebRTC
- Manual QR code entry available as fallback

## 📊 Sample Data

The system includes sample data to get started:
- **Guards**: 3 pre-configured guards (BE-SEC-0001, BE-SEC-0002, BE-SEC-0003)
- **Sites**: 3 security locations
- **Timesheets**: Sample timesheet entries

## 🔐 Data Storage

Currently, all data is stored in component state (in-memory). To persist data:
- Add localStorage integration
- Connect to a backend API
- Integrate with a database

## 🖨️ QR Code Printing

- Uses external QR code generation API
- Generates printable ID badges with guard information
- Requires popup permissions in browser

## 🚧 Future Enhancements

- Backend API integration with database
- User authentication & role-based access control
- Advanced reporting and analytics
- Mobile app (React Native)
- Geolocation tracking for clock-in/out
- Photo capture on attendance
- Email notifications
- Multi-language support
- Dark mode
- Offline support with PWA

## 📝 License

Private - BLEK EYES SECURITY SERVICE

## 🤝 Support

For support and questions, contact your system administrator.

---

**Built with ❤️ for BLEK EYES SECURITY SERVICE**
