import React, { useState, useRef, useEffect } from 'react';
import {
  Clock,
  Users,
  MapPin,
  QrCode,
  Plus,
  Edit2,
  Trash2,
  X,
  Check,
  AlertCircle,
  Calendar,
  Download,
  Search,
  Camera,
  Building2,
  Shield,
  FileText,
  Eye,
  Printer
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

// Types
interface Guard {
  id: string;
  name: string;
  email: string;
  phone: string;
  qrCode: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

interface Site {
  id: string;
  name: string;
  address: string;
  qrCode: string;
  status: 'active' | 'inactive';
  createdAt: string;
}

interface TimesheetEntry {
  id: string;
  guardId: string;
  guardName: string;
  siteId: string;
  siteName: string;
  clockIn: string;
  clockOut: string | null;
  status: 'active' | 'completed';
  notes: string;
}

type TabType = 'scan' | 'timesheet' | 'guards' | 'sites';
type ModalType = 'addGuard' | 'editGuard' | 'addSite' | 'editSite' | 'viewTimesheet' | 'addTimesheet' | null;

// Generate unique ID
const generateId = () => Math.random().toString(36).substr(2, 9);

// Generate QR code value
const generateQRCode = (prefix: string) => `${prefix}-${generateId()}-${Date.now()}`;

// Sample data
const initialGuards: Guard[] = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john.smith@security.com',
    phone: '+1 (555) 123-4567',
    qrCode: 'GUARD-abc123-1699900000000',
    status: 'active',
    createdAt: '2024-01-15'
  },
  {
    id: '2',
    name: 'Sarah Johnson',
    email: 'sarah.j@security.com',
    phone: '+1 (555) 234-5678',
    qrCode: 'GUARD-def456-1699900000001',
    status: 'active',
    createdAt: '2024-02-20'
  },
  {
    id: '3',
    name: 'Mike Wilson',
    email: 'mike.w@security.com',
    phone: '+1 (555) 345-6789',
    qrCode: 'GUARD-ghi789-1699900000002',
    status: 'inactive',
    createdAt: '2024-03-10'
  }
];

const initialSites: Site[] = [
  {
    id: '1',
    name: 'Downtown Office Complex',
    address: '123 Main Street, Downtown',
    qrCode: 'SITE-xyz123-1699900000000',
    status: 'active',
    createdAt: '2024-01-10'
  },
  {
    id: '2',
    name: 'Industrial Park Warehouse',
    address: '456 Industrial Blvd, East Side',
    qrCode: 'SITE-uvw456-1699900000001',
    status: 'active',
    createdAt: '2024-02-15'
  },
  {
    id: '3',
    name: 'Shopping Mall Security',
    address: '789 Commerce Ave, West End',
    qrCode: 'SITE-rst789-1699900000002',
    status: 'active',
    createdAt: '2024-03-05'
  }
];

const initialTimesheets: TimesheetEntry[] = [
  {
    id: '1',
    guardId: '1',
    guardName: 'John Smith',
    siteId: '1',
    siteName: 'Downtown Office Complex',
    clockIn: '2024-11-13T08:00:00',
    clockOut: '2024-11-13T16:30:00',
    status: 'completed',
    notes: 'Regular shift'
  },
  {
    id: '2',
    guardId: '2',
    guardName: 'Sarah Johnson',
    siteId: '2',
    siteName: 'Industrial Park Warehouse',
    clockIn: '2024-11-13T22:00:00',
    clockOut: '2024-11-14T06:00:00',
    status: 'completed',
    notes: 'Night shift'
  },
  {
    id: '3',
    guardId: '1',
    guardName: 'John Smith',
    siteId: '3',
    siteName: 'Shopping Mall Security',
    clockIn: '2024-11-14T09:00:00',
    clockOut: null,
    status: 'active',
    notes: ''
  }
];

export default function TimesheetSystem() {
  // State
  const [activeTab, setActiveTab] = useState<TabType>('scan');
  const [guards, setGuards] = useState<Guard[]>(initialGuards);
  const [sites, setSites] = useState<Site[]>(initialSites);
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>(initialTimesheets);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedItem, setSelectedItem] = useState<Guard | Site | TimesheetEntry | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'success' | 'error'>('idle');
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  // Form states
  const [guardForm, setGuardForm] = useState<{ name: string; email: string; phone: string; status: 'active' | 'inactive' }>({ name: '', email: '', phone: '', status: 'active' });
  const [siteForm, setSiteForm] = useState<{ name: string; address: string; status: 'active' | 'inactive' }>({ name: '', address: '', status: 'active' });
  const [timesheetForm, setTimesheetForm] = useState({
    guardId: '',
    siteId: '',
    clockIn: '',
    clockOut: '',
    notes: ''
  });

  // Refs
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement>(null);

  // Cleanup scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Scanner functions
  const startScanner = async () => {
    if (!scannerContainerRef.current) return;

    try {
      setIsScanning(true);
      setScanStatus('scanning');
      setScanMessage('Initializing camera...');

      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          handleScanSuccess(decodedText);
          stopScanner();
        },
        () => {
          // QR code scanning in progress
        }
      );

      setScanMessage('Point camera at QR code');
    } catch (err) {
      console.error('Scanner error:', err);
      setScanStatus('error');
      setScanMessage('Failed to access camera. Please check permissions.');
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
  };

  const handleScanSuccess = (qrCode: string) => {
    // Check if it's a guard QR code
    const guard = guards.find(g => g.qrCode === qrCode);
    if (guard) {
      // Check for active timesheet
      const activeTimesheet = timesheets.find(
        t => t.guardId === guard.id && t.status === 'active'
      );

      if (activeTimesheet) {
        // Clock out
        setTimesheets(prev =>
          prev.map(t =>
            t.id === activeTimesheet.id
              ? { ...t, clockOut: new Date().toISOString(), status: 'completed' as const }
              : t
          )
        );
        setScanStatus('success');
        setScanMessage(`${guard.name} clocked out from ${activeTimesheet.siteName}`);
      } else {
        // Need to select a site for clock in
        setScanStatus('success');
        setScanMessage(`Guard: ${guard.name}. Please scan site QR to clock in.`);
      }
      return;
    }

    // Check if it's a site QR code
    const site = sites.find(s => s.qrCode === qrCode);
    if (site) {
      setScanStatus('success');
      setScanMessage(`Site: ${site.name}. Please scan guard QR to clock in.`);
      return;
    }

    setScanStatus('error');
    setScanMessage('Unknown QR code. Please try again.');
  };

  const resetScan = () => {
    setScanStatus('idle');
    setScanMessage('');
  };

  // CRUD Operations
  const handleAddGuard = () => {
    const newGuard: Guard = {
      id: generateId(),
      ...guardForm,
      qrCode: generateQRCode('GUARD'),
      createdAt: new Date().toISOString().split('T')[0]
    };
    setGuards(prev => [...prev, newGuard]);
    setModalType(null);
    setGuardForm({ name: '', email: '', phone: '', status: 'active' });
  };

  const handleEditGuard = () => {
    if (!selectedItem) return;
    setGuards(prev =>
      prev.map(g =>
        g.id === selectedItem.id ? { ...g, ...guardForm } : g
      )
    );
    setModalType(null);
    setSelectedItem(null);
    setGuardForm({ name: '', email: '', phone: '', status: 'active' });
  };

  const handleDeleteGuard = (id: string) => {
    if (confirm('Are you sure you want to delete this guard?')) {
      setGuards(prev => prev.filter(g => g.id !== id));
    }
  };

  const handleAddSite = () => {
    const newSite: Site = {
      id: generateId(),
      ...siteForm,
      qrCode: generateQRCode('SITE'),
      createdAt: new Date().toISOString().split('T')[0]
    };
    setSites(prev => [...prev, newSite]);
    setModalType(null);
    setSiteForm({ name: '', address: '', status: 'active' });
  };

  const handleEditSite = () => {
    if (!selectedItem) return;
    setSites(prev =>
      prev.map(s =>
        s.id === selectedItem.id ? { ...s, ...siteForm } : s
      )
    );
    setModalType(null);
    setSelectedItem(null);
    setSiteForm({ name: '', address: '', status: 'active' });
  };

  const handleDeleteSite = (id: string) => {
    if (confirm('Are you sure you want to delete this site?')) {
      setSites(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleAddTimesheet = () => {
    const guard = guards.find(g => g.id === timesheetForm.guardId);
    const site = sites.find(s => s.id === timesheetForm.siteId);

    if (!guard || !site) return;

    const newTimesheet: TimesheetEntry = {
      id: generateId(),
      guardId: timesheetForm.guardId,
      guardName: guard.name,
      siteId: timesheetForm.siteId,
      siteName: site.name,
      clockIn: timesheetForm.clockIn,
      clockOut: timesheetForm.clockOut || null,
      status: timesheetForm.clockOut ? 'completed' : 'active',
      notes: timesheetForm.notes
    };
    setTimesheets(prev => [...prev, newTimesheet]);
    setModalType(null);
    setTimesheetForm({ guardId: '', siteId: '', clockIn: '', clockOut: '', notes: '' });
  };

  const handleDeleteTimesheet = (id: string) => {
    if (confirm('Are you sure you want to delete this timesheet entry?')) {
      setTimesheets(prev => prev.filter(t => t.id !== id));
    }
  };

  const openEditGuard = (guard: Guard) => {
    setSelectedItem(guard);
    setGuardForm({
      name: guard.name,
      email: guard.email,
      phone: guard.phone,
      status: guard.status
    });
    setModalType('editGuard');
  };

  const openEditSite = (site: Site) => {
    setSelectedItem(site);
    setSiteForm({
      name: site.name,
      address: site.address,
      status: site.status
    });
    setModalType('editSite');
  };

  const openViewTimesheet = (timesheet: TimesheetEntry) => {
    setSelectedItem(timesheet);
    setModalType('viewTimesheet');
  };

  // Export function
  const exportTimesheets = () => {
    const headers = ['Guard', 'Site', 'Clock In', 'Clock Out', 'Status', 'Notes'];
    const rows = timesheets.map(t => [
      t.guardName,
      t.siteName,
      new Date(t.clockIn).toLocaleString(),
      t.clockOut ? new Date(t.clockOut).toLocaleString() : 'Active',
      t.status,
      t.notes
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheet-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filter functions
  const filteredGuards = guards.filter(g =>
    g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    g.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSites = sites.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTimesheets = timesheets.filter(t =>
    t.guardName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.siteName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Calculate hours worked
  const calculateHours = (clockIn: string, clockOut: string | null): string => {
    if (!clockOut) return 'In Progress';
    const diff = new Date(clockOut).getTime() - new Date(clockIn).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  // Print QR Code
  const printQRCode = (item: Guard | Site, type: 'guard' | 'site') => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const name = type === 'guard' ? (item as Guard).name : (item as Site).name;
    const subtitle = type === 'guard' ? (item as Guard).email : (item as Site).address;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Code - ${name}</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              font-family: Arial, sans-serif;
            }
            .container {
              text-align: center;
              padding: 20px;
            }
            h1 { margin: 0 0 10px; font-size: 24px; }
            p { margin: 0 0 20px; color: #666; }
            img { width: 200px; height: 200px; }
            .qr-value { font-size: 12px; color: #999; margin-top: 10px; word-break: break-all; max-width: 250px; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>${name}</h1>
            <p>${subtitle}</p>
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(item.qrCode)}" alt="QR Code" />
            <div class="qr-value">${item.qrCode}</div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Blekess</h1>
                <p className="text-xs text-slate-500">Timesheet System</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500 hidden sm:block">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto">
            {[
              { id: 'scan' as TabType, label: 'Scan QR', icon: QrCode },
              { id: 'timesheet' as TabType, label: 'Timesheet', icon: Clock },
              { id: 'guards' as TabType, label: 'Guards', icon: Users },
              { id: 'sites' as TabType, label: 'Sites', icon: Building2 }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setSearchTerm('');
                  if (tab.id !== 'scan') {
                    stopScanner();
                    resetScan();
                  }
                }}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Scan Tab */}
        {activeTab === 'scan' && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                  <Camera className="w-5 h-5 text-blue-600" />
                  QR Code Scanner
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Scan guard or site QR codes to clock in/out
                </p>
              </div>

              <div className="p-6">
                {/* Scanner Container */}
                <div
                  ref={scannerContainerRef}
                  className="relative bg-slate-900 rounded-xl overflow-hidden aspect-square mb-4"
                >
                  <div id="qr-reader" className="w-full h-full" />

                  {!isScanning && scanStatus === 'idle' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                      <QrCode className="w-16 h-16 mb-4 opacity-50" />
                      <p className="text-sm opacity-70">Camera preview will appear here</p>
                    </div>
                  )}

                  {scanStatus === 'success' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-green-500/90 text-white">
                      <Check className="w-16 h-16 mb-4" />
                      <p className="text-lg font-medium">Success!</p>
                    </div>
                  )}

                  {scanStatus === 'error' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-500/90 text-white">
                      <AlertCircle className="w-16 h-16 mb-4" />
                      <p className="text-lg font-medium">Error</p>
                    </div>
                  )}
                </div>

                {/* Status Message */}
                {scanMessage && (
                  <div
                    className={`p-4 rounded-xl mb-4 ${
                      scanStatus === 'success'
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : scanStatus === 'error'
                        ? 'bg-red-50 text-red-700 border border-red-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}
                  >
                    <p className="text-sm font-medium">{scanMessage}</p>
                  </div>
                )}

                {/* Scanner Controls */}
                <div className="flex gap-3">
                  {!isScanning ? (
                    <button
                      onClick={startScanner}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-blue-700 transition-colors"
                    >
                      <Camera className="w-5 h-5" />
                      Start Scanner
                    </button>
                  ) : (
                    <button
                      onClick={stopScanner}
                      className="flex-1 flex items-center justify-center gap-2 bg-slate-600 text-white py-3 px-4 rounded-xl font-medium hover:bg-slate-700 transition-colors"
                    >
                      <X className="w-5 h-5" />
                      Stop Scanner
                    </button>
                  )}

                  {(scanStatus === 'success' || scanStatus === 'error') && (
                    <button
                      onClick={resetScan}
                      className="flex items-center justify-center gap-2 bg-slate-100 text-slate-700 py-3 px-4 rounded-xl font-medium hover:bg-slate-200 transition-colors"
                    >
                      <QrCode className="w-5 h-5" />
                      Scan Again
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {timesheets.filter(t => t.status === 'active').length}
                    </p>
                    <p className="text-xs text-slate-500">Active Shifts</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-slate-900">
                      {guards.filter(g => g.status === 'active').length}
                    </p>
                    <p className="text-xs text-slate-500">Active Guards</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timesheet Tab */}
        {activeTab === 'timesheet' && (
          <div>
            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search timesheets..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setModalType('addTimesheet')}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Entry
                </button>
                <button
                  onClick={exportTimesheets}
                  className="flex items-center gap-2 bg-slate-100 text-slate-700 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-200 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>

            {/* Timesheet Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Guard
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Site
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Clock In
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Clock Out
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Hours
                      </th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTimesheets.map(entry => (
                      <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <Users className="w-4 h-4 text-blue-600" />
                            </div>
                            <span className="text-sm font-medium text-slate-900">{entry.guardName}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600">{entry.siteName}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600">
                            {new Date(entry.clockIn).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm text-slate-600">
                            {entry.clockOut ? new Date(entry.clockOut).toLocaleString() : '—'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-sm font-medium text-slate-900">
                            {calculateHours(entry.clockIn, entry.clockOut)}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              entry.status === 'active'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {entry.status === 'active' ? 'Active' : 'Completed'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openViewTimesheet(entry)}
                              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteTimesheet(entry.id)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredTimesheets.length === 0 && (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-slate-500">No timesheet entries found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Guards Tab */}
        {activeTab === 'guards' && (
          <div>
            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search guards..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => setModalType('addGuard')}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Guard
              </button>
            </div>

            {/* Guards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGuards.map(guard => (
                <div
                  key={guard.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                        {guard.name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{guard.name}</h3>
                        <p className="text-sm text-slate-500">{guard.email}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        guard.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {guard.status}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      {guard.phone}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      Joined {guard.createdAt}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => openEditGuard(guard)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => printQRCode(guard, 'guard')}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      QR
                    </button>
                    <button
                      onClick={() => handleDeleteGuard(guard.id)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredGuards.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No guards found</p>
              </div>
            )}
          </div>
        )}

        {/* Sites Tab */}
        {activeTab === 'sites' && (
          <div>
            {/* Header Actions */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search sites..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button
                onClick={() => setModalType('addSite')}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Site
              </button>
            </div>

            {/* Sites Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSites.map(site => (
                <div
                  key={site.id}
                  className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900">{site.name}</h3>
                        <p className="text-sm text-slate-500 line-clamp-1">{site.address}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        site.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {site.status}
                    </span>
                    <span className="text-xs text-slate-400">Added {site.createdAt}</span>
                  </div>

                  <div className="flex items-center gap-2 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => openEditSite(site)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => printQRCode(site, 'site')}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                    >
                      <Printer className="w-4 h-4" />
                      QR
                    </button>
                    <button
                      onClick={() => handleDeleteSite(site.id)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredSites.length === 0 && (
              <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">No sites found</p>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {modalType && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            {/* Add Guard Modal */}
            {modalType === 'addGuard' && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Add New Guard</h2>
                  <button
                    onClick={() => setModalType(null)}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                    <input
                      type="text"
                      value={guardForm.name}
                      onChange={e => setGuardForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter guard name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={guardForm.email}
                      onChange={e => setGuardForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="guard@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={guardForm.phone}
                      onChange={e => setGuardForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={guardForm.status}
                      onChange={e => setGuardForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 p-6 border-t border-slate-100">
                  <button
                    onClick={() => setModalType(null)}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddGuard}
                    disabled={!guardForm.name || !guardForm.email}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Guard
                  </button>
                </div>
              </>
            )}

            {/* Edit Guard Modal */}
            {modalType === 'editGuard' && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Edit Guard</h2>
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                    <input
                      type="text"
                      value={guardForm.name}
                      onChange={e => setGuardForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={guardForm.email}
                      onChange={e => setGuardForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={guardForm.phone}
                      onChange={e => setGuardForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={guardForm.status}
                      onChange={e => setGuardForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 p-6 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEditGuard}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </>
            )}

            {/* Add Site Modal */}
            {modalType === 'addSite' && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Add New Site</h2>
                  <button
                    onClick={() => setModalType(null)}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Site Name</label>
                    <input
                      type="text"
                      value={siteForm.name}
                      onChange={e => setSiteForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter site name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                    <textarea
                      value={siteForm.address}
                      onChange={e => setSiteForm(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      rows={3}
                      placeholder="Enter site address"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={siteForm.status}
                      onChange={e => setSiteForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 p-6 border-t border-slate-100">
                  <button
                    onClick={() => setModalType(null)}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddSite}
                    disabled={!siteForm.name || !siteForm.address}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Site
                  </button>
                </div>
              </>
            )}

            {/* Edit Site Modal */}
            {modalType === 'editSite' && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Edit Site</h2>
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Site Name</label>
                    <input
                      type="text"
                      value={siteForm.name}
                      onChange={e => setSiteForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                    <textarea
                      value={siteForm.address}
                      onChange={e => setSiteForm(prev => ({ ...prev, address: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      rows={3}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                    <select
                      value={siteForm.status}
                      onChange={e => setSiteForm(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-3 p-6 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEditSite}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors"
                  >
                    Save Changes
                  </button>
                </div>
              </>
            )}

            {/* View Timesheet Modal */}
            {modalType === 'viewTimesheet' && selectedItem && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Timesheet Details</h2>
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Users className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Guard</p>
                      <p className="font-medium text-slate-900">{(selectedItem as TimesheetEntry).guardName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                    <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Site</p>
                      <p className="font-medium text-slate-900">{(selectedItem as TimesheetEntry).siteName}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl">
                      <p className="text-sm text-slate-500 mb-1">Clock In</p>
                      <p className="font-medium text-slate-900">
                        {new Date((selectedItem as TimesheetEntry).clockIn).toLocaleString()}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl">
                      <p className="text-sm text-slate-500 mb-1">Clock Out</p>
                      <p className="font-medium text-slate-900">
                        {(selectedItem as TimesheetEntry).clockOut
                          ? new Date((selectedItem as TimesheetEntry).clockOut!).toLocaleString()
                          : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-xl">
                    <p className="text-sm text-slate-500 mb-1">Total Hours</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {calculateHours(
                        (selectedItem as TimesheetEntry).clockIn,
                        (selectedItem as TimesheetEntry).clockOut
                      )}
                    </p>
                  </div>
                  {(selectedItem as TimesheetEntry).notes && (
                    <div className="p-4 bg-slate-50 rounded-xl">
                      <p className="text-sm text-slate-500 mb-1">Notes</p>
                      <p className="text-slate-900">{(selectedItem as TimesheetEntry).notes}</p>
                    </div>
                  )}
                </div>
                <div className="p-6 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setModalType(null);
                      setSelectedItem(null);
                    }}
                    className="w-full py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </>
            )}

            {/* Add Timesheet Modal */}
            {modalType === 'addTimesheet' && (
              <>
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <h2 className="text-lg font-semibold text-slate-900">Add Timesheet Entry</h2>
                  <button
                    onClick={() => setModalType(null)}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Guard</label>
                    <select
                      value={timesheetForm.guardId}
                      onChange={e => setTimesheetForm(prev => ({ ...prev, guardId: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a guard</option>
                      {guards.filter(g => g.status === 'active').map(guard => (
                        <option key={guard.id} value={guard.id}>{guard.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Site</label>
                    <select
                      value={timesheetForm.siteId}
                      onChange={e => setTimesheetForm(prev => ({ ...prev, siteId: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a site</option>
                      {sites.filter(s => s.status === 'active').map(site => (
                        <option key={site.id} value={site.id}>{site.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Clock In</label>
                    <input
                      type="datetime-local"
                      value={timesheetForm.clockIn}
                      onChange={e => setTimesheetForm(prev => ({ ...prev, clockIn: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Clock Out (Optional)</label>
                    <input
                      type="datetime-local"
                      value={timesheetForm.clockOut}
                      onChange={e => setTimesheetForm(prev => ({ ...prev, clockOut: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                    <textarea
                      value={timesheetForm.notes}
                      onChange={e => setTimesheetForm(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      rows={2}
                      placeholder="Optional notes..."
                    />
                  </div>
                </div>
                <div className="flex gap-3 p-6 border-t border-slate-100">
                  <button
                    onClick={() => setModalType(null)}
                    className="flex-1 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddTimesheet}
                    disabled={!timesheetForm.guardId || !timesheetForm.siteId || !timesheetForm.clockIn}
                    className="flex-1 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add Entry
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
