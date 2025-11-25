import React, { useState, useEffect, useRef } from 'react';
import { Camera, Clock, Users, MapPin, FileText, QrCode, Download, Plus, Edit2, Trash2, X, Check, AlertCircle, Printer } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

type ScanAction = 'in' | 'out';

type TimesheetStatus = 'pending' | 'approved' | 'rejected';

interface Timesheet {
  id: string;
  guardId: string;
  guardName: string;
  siteId: string;
  siteName: string;
  clockIn: Date;
  clockOut?: Date;
  totalHours?: number;
  status: TimesheetStatus;
  notes?: string;
}

interface Guard {
  id: string;
  name: string;
  employeeId: string;
  phone: string;
  email: string;
  qrCode: string;
  active: boolean;
}

interface Site {
  id: string;
  name: string;
  location: string;
  qrCode: string;
  active: boolean;
}

const TimesheetSystem: React.FC = () => {
  // Main state
  const [currentView, setCurrentView] = useState<'scan' | 'timesheets' | 'guards' | 'sites'>('scan');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string>('');
  const [scanAction, setScanAction] = useState<ScanAction>('in');
  
  // Data states
  const [timesheetsList, setTimesheetsList] = useState<Timesheet[]>([]);
  const [guardsList, setGuardsList] = useState<Guard[]>([
    {
      id: '1',
      name: 'John Smith',
      employeeId: 'EMP001',
      phone: '555-0101',
      email: 'john@example.com',
      qrCode: 'GUARD-001',
      active: true
    },
    {
      id: '2',
      name: 'Sarah Johnson',
      employeeId: 'EMP002',
      phone: '555-0102',
      email: 'sarah@example.com',
      qrCode: 'GUARD-002',
      active: true
    }
  ]);
  const [sitesList, setSitesList] = useState<Site[]>([
    {
      id: '1',
      name: 'Main Office',
      location: '123 Business St',
      qrCode: 'SITE-001',
      active: true
    },
    {
      id: '2',
      name: 'Warehouse A',
      location: '456 Industrial Ave',
      qrCode: 'SITE-002',
      active: true
    }
  ]);

  // Modal states
  const [showGuardModal, setShowGuardModal] = useState(false);
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  const [editingGuard, setEditingGuard] = useState<Guard | null>(null);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [editingTimesheet, setEditingTimesheet] = useState<Timesheet | null>(null);

  // Form states
  const [guardForm, setGuardForm] = useState({
    name: '',
    employeeId: '',
    phone: '',
    email: ''
  });
  const [siteForm, setSiteForm] = useState({
    name: '',
    location: ''
  });
  const [timesheetForm, setTimesheetForm] = useState({
    guardId: '',
    siteId: '',
    clockIn: '',
    clockOut: '',
    notes: ''
  });

  // Filter states
  const [timesheetFilter, setTimesheetFilter] = useState({
    status: 'all' as TimesheetStatus | 'all',
    guardId: 'all',
    siteId: 'all',
    dateFrom: '',
    dateTo: ''
  });

  // Ref for QR scanner
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraError, setCameraError] = useState<string>('');

  // Camera functions
  const startCamera = async () => {
    try {
      setCameraError('');
      setScanning(true);
      
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader");
      }

      const config = { fps: 10, qrbox: { width: 250, height: 250 } };
      
      await scannerRef.current.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          handleScan(decodedText);
        },
        (_errorMessage) => {
          // Ignore scanning errors (these are frequent)
        }
      );
    } catch (err) {
      console.error("Camera error:", err);
      setCameraError("Unable to access camera. Please ensure camera permissions are granted.");
      setScanning(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current && scanning) {
      try {
        await scannerRef.current.stop();
        setScanning(false);
      } catch (err) {
        console.error("Error stopping camera:", err);
      }
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Handle QR scan
  const handleScan = (decodedText: string) => {
    setScanResult(decodedText);
    
    // Determine if it's a guard or site QR code
    const isGuardQR = decodedText.startsWith('GUARD-');
    const isSiteQR = decodedText.startsWith('SITE-');

    if (isGuardQR || isSiteQR) {
      // Find the guard or site
      const guard = guardsList.find(g => g.qrCode === decodedText);
      const site = sitesList.find(s => s.qrCode === decodedText);

      if (guard || site) {
        // Check for existing active timesheet for this guard
        const activeTimesheet = timesheetsList.find(
          t => !t.clockOut && (guard ? t.guardId === guard.id : false)
        );

        if (scanAction === 'in' && !activeTimesheet && guard) {
          // Need to scan site next
          alert('Guard scanned. Please scan the site QR code to complete clock-in.');
        } else if (scanAction === 'in' && !activeTimesheet && site) {
          // Need guard info - for demo, we'll use the first guard
          alert('Site scanned. Please scan your guard QR code to complete clock-in.');
        } else if (scanAction === 'out' && activeTimesheet) {
          // Clock out
          const updatedTimesheet: Timesheet = {
            ...activeTimesheet,
            clockOut: new Date(),
            totalHours: calculateHours(activeTimesheet.clockIn, new Date())
          };
          
          setTimesheetsList(prev => 
            prev.map(t => t.id === activeTimesheet.id ? updatedTimesheet : t)
          );
          
          alert(`Clocked out successfully! Total hours: ${updatedTimesheet.totalHours?.toFixed(2)}`);
          stopCamera();
        } else {
          alert('Scan completed. Please scan both guard and site QR codes to clock in.');
        }
      } else {
        alert('QR code not recognized. Please register this code first.');
      }
    }
  };

  // Calculate hours between two dates
  const calculateHours = (start: Date, end: Date): number => {
    const diff = end.getTime() - start.getTime();
    return diff / (1000 * 60 * 60);
  };

  // Guard management
  const handleSaveGuard = () => {
    if (!guardForm.name || !guardForm.employeeId) {
      alert('Please fill in required fields');
      return;
    }

    if (editingGuard) {
      setGuardsList(prev => prev.map(g => 
        g.id === editingGuard.id 
          ? { ...g, ...guardForm }
          : g
      ));
    } else {
      const newGuard: Guard = {
        id: Date.now().toString(),
        ...guardForm,
        qrCode: `GUARD-${Date.now()}`,
        active: true
      };
      setGuardsList(prev => [...prev, newGuard]);
    }

    resetGuardForm();
  };

  const handleEditGuard = (guard: Guard) => {
    setEditingGuard(guard);
    setGuardForm({
      name: guard.name,
      employeeId: guard.employeeId,
      phone: guard.phone,
      email: guard.email
    });
    setShowGuardModal(true);
  };

  const handleDeleteGuard = (id: string) => {
    if (confirm('Are you sure you want to delete this guard?')) {
      setGuardsList(prev => prev.filter(g => g.id !== id));
    }
  };

  const resetGuardForm = () => {
    setGuardForm({ name: '', employeeId: '', phone: '', email: '' });
    setEditingGuard(null);
    setShowGuardModal(false);
  };

  // Site management
  const handleSaveSite = () => {
    if (!siteForm.name || !siteForm.location) {
      alert('Please fill in required fields');
      return;
    }

    if (editingSite) {
      setSitesList(prev => prev.map(s => 
        s.id === editingSite.id 
          ? { ...s, ...siteForm }
          : s
      ));
    } else {
      const newSite: Site = {
        id: Date.now().toString(),
        ...siteForm,
        qrCode: `SITE-${Date.now()}`,
        active: true
      };
      setSitesList(prev => [...prev, newSite]);
    }

    resetSiteForm();
  };

  const handleEditSite = (site: Site) => {
    setEditingSite(site);
    setSiteForm({
      name: site.name,
      location: site.location
    });
    setShowSiteModal(true);
  };

  const handleDeleteSite = (id: string) => {
    if (confirm('Are you sure you want to delete this site?')) {
      setSitesList(prev => prev.filter(s => s.id !== id));
    }
  };

  const resetSiteForm = () => {
    setSiteForm({ name: '', location: '' });
    setEditingSite(null);
    setShowSiteModal(false);
  };

  // Timesheet management
  const handleSaveTimesheet = () => {
    if (!timesheetForm.guardId || !timesheetForm.siteId || !timesheetForm.clockIn) {
      alert('Please fill in required fields');
      return;
    }

    const guard = guardsList.find(g => g.id === timesheetForm.guardId);
    const site = sitesList.find(s => s.id === timesheetForm.siteId);

    if (!guard || !site) {
      alert('Invalid guard or site');
      return;
    }

    const clockIn = new Date(timesheetForm.clockIn);
    const clockOut = timesheetForm.clockOut ? new Date(timesheetForm.clockOut) : undefined;
    const totalHours = clockOut ? calculateHours(clockIn, clockOut) : undefined;

    if (editingTimesheet) {
      const updatedTimesheet: Timesheet = {
        ...editingTimesheet,
        guardId: timesheetForm.guardId,
        guardName: guard.name,
        siteId: timesheetForm.siteId,
        siteName: site.name,
        clockIn,
        clockOut,
        totalHours,
        notes: timesheetForm.notes
      };
      
      setTimesheetsList(prev => prev.map(t => 
        t.id === editingTimesheet.id ? updatedTimesheet : t
      ));
    } else {
      const newTimesheet: Timesheet = {
        id: Date.now().toString(),
        guardId: timesheetForm.guardId,
        guardName: guard.name,
        siteId: timesheetForm.siteId,
        siteName: site.name,
        clockIn,
        clockOut,
        totalHours,
        status: 'pending',
        notes: timesheetForm.notes
      };
      
      setTimesheetsList(prev => [...prev, newTimesheet]);
    }

    resetTimesheetForm();
  };

  const handleEditTimesheet = (timesheet: Timesheet) => {
    setEditingTimesheet(timesheet);
    setTimesheetForm({
      guardId: timesheet.guardId,
      siteId: timesheet.siteId,
      clockIn: timesheet.clockIn.toISOString().slice(0, 16),
      clockOut: timesheet.clockOut ? timesheet.clockOut.toISOString().slice(0, 16) : '',
      notes: timesheet.notes || ''
    });
    setShowTimesheetModal(true);
  };

  const handleDeleteTimesheet = (id: string) => {
    if (confirm('Are you sure you want to delete this timesheet entry?')) {
      setTimesheetsList(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleApproveTimesheet = (id: string) => {
    setTimesheetsList(prev => prev.map(t => 
      t.id === id ? { ...t, status: 'approved' as TimesheetStatus } : t
    ));
  };

  const handleRejectTimesheet = (id: string) => {
    setTimesheetsList(prev => prev.map(t => 
      t.id === id ? { ...t, status: 'rejected' as TimesheetStatus } : t
    ));
  };

  const resetTimesheetForm = () => {
    setTimesheetForm({ guardId: '', siteId: '', clockIn: '', clockOut: '', notes: '' });
    setEditingTimesheet(null);
    setShowTimesheetModal(false);
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Guard Name', 'Site Name', 'Clock In', 'Clock Out', 'Total Hours', 'Status', 'Notes'];
    const rows = filteredTimesheets.map(t => [
      t.guardName,
      t.siteName,
      t.clockIn.toLocaleString(),
      t.clockOut?.toLocaleString() || 'Active',
      t.totalHours?.toFixed(2) || 'N/A',
      t.status,
      t.notes || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  // Print QR code
  const handlePrintQR = (qrCode: string, title: string) => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrCode}`;
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print QR Code - ${title}</title>
            <style>
              body { 
                display: flex; 
                flex-direction: column; 
                align-items: center; 
                justify-content: center; 
                height: 100vh; 
                margin: 0;
                font-family: Arial, sans-serif;
              }
              h2 { margin-bottom: 20px; }
              img { border: 2px solid #000; padding: 20px; }
              p { margin-top: 20px; font-size: 18px; font-weight: bold; }
            </style>
          </head>
          <body>
            <h2>${title}</h2>
            <img src="${qrUrl}" alt="QR Code" />
            <p>${qrCode}</p>
            <script>
              window.onload = function() {
                setTimeout(() => {
                  window.print();
                }, 500);
              }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  // Filter timesheets
  const filteredTimesheets = timesheetsList.filter(t => {
    if (timesheetFilter.status !== 'all' && t.status !== timesheetFilter.status) return false;
    if (timesheetFilter.guardId !== 'all' && t.guardId !== timesheetFilter.guardId) return false;
    if (timesheetFilter.siteId !== 'all' && t.siteId !== timesheetFilter.siteId) return false;
    if (timesheetFilter.dateFrom && new Date(t.clockIn) < new Date(timesheetFilter.dateFrom)) return false;
    if (timesheetFilter.dateTo && new Date(t.clockIn) > new Date(timesheetFilter.dateTo)) return false;
    return true;
  });

  // Calculate statistics
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  
  const todayTimesheets = timesheetsList.filter(t => new Date(t.clockIn) >= todayStart);
  const totalHoursToday = todayTimesheets.reduce((sum, t) => sum + (t.totalHours || 0), 0);
  const activeGuards = todayTimesheets.filter(t => !t.clockOut).length;
  const pendingApproval = timesheetsList.filter(t => t.status === 'pending').length;
  const missedCheckins = guardsList.filter(g => {
    const hasCheckin = todayTimesheets.some(t => t.guardId === g.id);
    return g.active && !hasCheckin;
  }).length;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 shadow-lg">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Clock className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">Blek Eyes Security</h1>
              <p className="text-sm text-blue-100">QR Timesheet Management System</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm">{new Date().toLocaleDateString()}</p>
            <p className="text-xs text-blue-100">{new Date().toLocaleTimeString()}</p>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white shadow-md">
        <div className="container mx-auto px-4">
          <div className="flex space-x-1">
            <button
              onClick={() => setCurrentView('scan')}
              className={`flex items-center space-x-2 px-6 py-3 font-medium transition-colors ${
                currentView === 'scan'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <QrCode className="w-5 h-5" />
              <span>Scan QR</span>
            </button>
            <button
              onClick={() => setCurrentView('timesheets')}
              className={`flex items-center space-x-2 px-6 py-3 font-medium transition-colors ${
                currentView === 'timesheets'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <FileText className="w-5 h-5" />
              <span>Timesheets</span>
            </button>
            <button
              onClick={() => setCurrentView('guards')}
              className={`flex items-center space-x-2 px-6 py-3 font-medium transition-colors ${
                currentView === 'guards'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <Users className="w-5 h-5" />
              <span>Guards</span>
            </button>
            <button
              onClick={() => setCurrentView('sites')}
              className={`flex items-center space-x-2 px-6 py-3 font-medium transition-colors ${
                currentView === 'sites'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-blue-600'
              }`}
            >
              <MapPin className="w-5 h-5" />
              <span>Sites</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto p-4">
        {/* Dashboard Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Today's Hours</p>
                <p className="text-2xl font-bold text-blue-600">{totalHoursToday.toFixed(1)}</p>
              </div>
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Active Guards</p>
                <p className="text-2xl font-bold text-green-600">{activeGuards}</p>
              </div>
              <Users className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Pending Approval</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingApproval}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm">Missed Check-ins</p>
                <p className="text-2xl font-bold text-red-600">{missedCheckins}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-red-600" />
            </div>
          </div>
        </div>

        {/* QR Scanner View */}
        {currentView === 'scan' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-4">QR Code Scanner</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Scan Action
              </label>
              <div className="flex space-x-4">
                <button
                  onClick={() => setScanAction('in')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                    scanAction === 'in'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Clock In
                </button>
                <button
                  onClick={() => setScanAction('out')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                    scanAction === 'out'
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Clock Out
                </button>
              </div>
            </div>

            <div className="mb-4">
              <div id="qr-reader" className="w-full max-w-md mx-auto mb-4"></div>
              
              {cameraError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                  <p className="flex items-center">
                    <AlertCircle className="w-5 h-5 mr-2" />
                    {cameraError}
                  </p>
                </div>
              )}

              <div className="flex justify-center space-x-4">
                {!scanning ? (
                  <button
                    onClick={startCamera}
                    className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Camera className="w-5 h-5" />
                    <span>Start Camera</span>
                  </button>
                ) : (
                  <button
                    onClick={stopCamera}
                    className="bg-red-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-red-700 flex items-center space-x-2"
                  >
                    <X className="w-5 h-5" />
                    <span>Stop Camera</span>
                  </button>
                )}
              </div>
            </div>

            {scanResult && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                <p className="font-medium">Last Scanned: {scanResult}</p>
              </div>
            )}

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                <li>Select "Clock In" or "Clock Out"</li>
                <li>Click "Start Camera" to enable QR scanning</li>
                <li>Scan your guard QR code</li>
                <li>Scan the site QR code</li>
                <li>Confirm the entry</li>
              </ol>
            </div>
          </div>
        )}

        {/* Timesheets View */}
        {currentView === 'timesheets' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Timesheet Records</h2>
              <div className="flex space-x-2">
                <button
                  onClick={handleExportCSV}
                  className="bg-green-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-green-700 flex items-center space-x-2"
                >
                  <Download className="w-5 h-5" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={() => setShowTimesheetModal(true)}
                  className="bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Plus className="w-5 h-5" />
                  <span>Add Manual Entry</span>
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
              <select
                value={timesheetFilter.status}
                onChange={(e) => setTimesheetFilter(prev => ({ ...prev, status: e.target.value as any }))}
                className="border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
              <select
                value={timesheetFilter.guardId}
                onChange={(e) => setTimesheetFilter(prev => ({ ...prev, guardId: e.target.value }))}
                className="border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="all">All Guards</option>
                {guardsList.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              <select
                value={timesheetFilter.siteId}
                onChange={(e) => setTimesheetFilter(prev => ({ ...prev, siteId: e.target.value }))}
                className="border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value="all">All Sites</option>
                {sitesList.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <input
                type="date"
                value={timesheetFilter.dateFrom}
                onChange={(e) => setTimesheetFilter(prev => ({ ...prev, dateFrom: e.target.value }))}
                className="border border-gray-300 rounded-lg px-3 py-2"
                placeholder="From Date"
              />
              <input
                type="date"
                value={timesheetFilter.dateTo}
                onChange={(e) => setTimesheetFilter(prev => ({ ...prev, dateTo: e.target.value }))}
                className="border border-gray-300 rounded-lg px-3 py-2"
                placeholder="To Date"
              />
            </div>

            {/* Timesheet Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Guard</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Site</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Clock In</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Clock Out</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hours</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTimesheets.map((timesheet) => (
                    <tr key={timesheet.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {timesheet.guardName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {timesheet.siteName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {timesheet.clockIn.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {timesheet.clockOut ? timesheet.clockOut.toLocaleString() : 
                          <span className="text-green-600 font-medium">Active</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {timesheet.totalHours ? timesheet.totalHours.toFixed(2) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          timesheet.status === 'approved' ? 'bg-green-100 text-green-800' :
                          timesheet.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {timesheet.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {timesheet.status === 'pending' && (
                            <>
                              <button
                                onClick={() => handleApproveTimesheet(timesheet.id)}
                                className="text-green-600 hover:text-green-900"
                                title="Approve"
                              >
                                <Check className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleRejectTimesheet(timesheet.id)}
                                className="text-red-600 hover:text-red-900"
                                title="Reject"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleEditTimesheet(timesheet)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Edit"
                          >
                            <Edit2 className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => handleDeleteTimesheet(timesheet.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredTimesheets.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No timesheet records found
                </div>
              )}
            </div>
          </div>
        )}

        {/* Guards View */}
        {currentView === 'guards' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Security Guards</h2>
              <button
                onClick={() => setShowGuardModal(true)}
                className="bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Add Guard</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {guardsList.map((guard) => (
                <div key={guard.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{guard.name}</h3>
                      <p className="text-sm text-gray-500">{guard.employeeId}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      guard.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {guard.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="space-y-1 text-sm text-gray-600 mb-3">
                    <p>📞 {guard.phone}</p>
                    <p>📧 {guard.email}</p>
                    <p className="font-mono text-xs bg-gray-100 p-1 rounded">QR: {guard.qrCode}</p>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handlePrintQR(guard.qrCode, guard.name)}
                      className="flex-1 bg-purple-600 text-white py-2 px-3 rounded hover:bg-purple-700 flex items-center justify-center space-x-1"
                    >
                      <Printer className="w-4 h-4" />
                      <span className="text-sm">Print QR</span>
                    </button>
                    <button
                      onClick={() => handleEditGuard(guard)}
                      className="bg-blue-600 text-white py-2 px-3 rounded hover:bg-blue-700"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteGuard(guard.id)}
                      className="bg-red-600 text-white py-2 px-3 rounded hover:bg-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sites View */}
        {currentView === 'sites' && (
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Sites</h2>
              <button
                onClick={() => setShowSiteModal(true)}
                className="bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700 flex items-center space-x-2"
              >
                <Plus className="w-5 h-5" />
                <span>Add Site</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sitesList.map((site) => (
                <div key={site.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{site.name}</h3>
                      <p className="text-sm text-gray-500">{site.location}</p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      site.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {site.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  
                  <div className="mb-3">
                    <p className="font-mono text-xs bg-gray-100 p-2 rounded">QR: {site.qrCode}</p>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handlePrintQR(site.qrCode, site.name)}
                      className="flex-1 bg-purple-600 text-white py-2 px-3 rounded hover:bg-purple-700 flex items-center justify-center space-x-1"
                    >
                      <Printer className="w-4 h-4" />
                      <span className="text-sm">Print QR</span>
                    </button>
                    <button
                      onClick={() => handleEditSite(site)}
                      className="bg-blue-600 text-white py-2 px-3 rounded hover:bg-blue-700"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSite(site.id)}
                      className="bg-red-600 text-white py-2 px-3 rounded hover:bg-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Guard Modal */}
      {showGuardModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                {editingGuard ? 'Edit Guard' : 'Add New Guard'}
              </h3>
              <button onClick={resetGuardForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={guardForm.name}
                  onChange={(e) => setGuardForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="John Smith"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employee ID *
                </label>
                <input
                  type="text"
                  value={guardForm.employeeId}
                  onChange={(e) => setGuardForm(prev => ({ ...prev, employeeId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="EMP001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone
                </label>
                <input
                  type="tel"
                  value={guardForm.phone}
                  onChange={(e) => setGuardForm(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="555-0101"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={guardForm.email}
                  onChange={(e) => setGuardForm(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="john@example.com"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleSaveGuard}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700"
                >
                  {editingGuard ? 'Update' : 'Create'}
                </button>
                <button
                  onClick={resetGuardForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Site Modal */}
      {showSiteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                {editingSite ? 'Edit Site' : 'Add New Site'}
              </h3>
              <button onClick={resetSiteForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Site Name *
                </label>
                <input
                  type="text"
                  value={siteForm.name}
                  onChange={(e) => setSiteForm(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="Main Office"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location *
                </label>
                <input
                  type="text"
                  value={siteForm.location}
                  onChange={(e) => setSiteForm(prev => ({ ...prev, location: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="123 Business St"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleSaveSite}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700"
                >
                  {editingSite ? 'Update' : 'Create'}
                </button>
                <button
                  onClick={resetSiteForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timesheet Modal */}
      {showTimesheetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">
                {editingTimesheet ? 'Edit Timesheet' : 'Add Manual Entry'}
              </h3>
              <button onClick={resetTimesheetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Guard *
                </label>
                <select
                  value={timesheetForm.guardId}
                  onChange={(e) => setTimesheetForm(prev => ({ ...prev, guardId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">Select Guard</option>
                  {guardsList.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Site *
                </label>
                <select
                  value={timesheetForm.siteId}
                  onChange={(e) => setTimesheetForm(prev => ({ ...prev, siteId: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">Select Site</option>
                  {sitesList.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Clock In *
                </label>
                <input
                  type="datetime-local"
                  value={timesheetForm.clockIn}
                  onChange={(e) => setTimesheetForm(prev => ({ ...prev, clockIn: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Clock Out
                </label>
                <input
                  type="datetime-local"
                  value={timesheetForm.clockOut}
                  onChange={(e) => setTimesheetForm(prev => ({ ...prev, clockOut: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={timesheetForm.notes}
                  onChange={(e) => setTimesheetForm(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  rows={3}
                  placeholder="Optional notes..."
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleSaveTimesheet}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-blue-700"
                >
                  {editingTimesheet ? 'Update' : 'Create'}
                </button>
                <button
                  onClick={resetTimesheetForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimesheetSystem;
