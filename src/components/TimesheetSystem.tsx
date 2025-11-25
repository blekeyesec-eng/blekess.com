import { useState, useRef, useEffect } from 'react';
import {
  QrCode,
  Clock,
  Users,
  Building2,
  Plus,
  Search,
  Download,
  Printer,
  Edit2,
  Trash2,
  X,
  Camera,
  CameraOff,
  AlertCircle,
  MapPin,
  Shield,
  RefreshCw,
  LogIn,
  LogOut,
  FileText
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

// Types
interface Site {
  id: string;
  name: string;
  address: string;
  createdAt: string;
}

interface Guard {
  id: string;
  name: string;
  email: string;
  phone: string;
  qrCode: string;
  siteId: string;
  createdAt: string;
}

interface Timesheet {
  id: string;
  guardId: string;
  siteId: string;
  clockIn: string;
  clockOut: string | null;
  hoursWorked: number | null;
  status: 'active' | 'completed';
}

interface ScanResult {
  success: boolean;
  message: string;
  type: 'clock-in' | 'clock-out' | 'error';
  guardName?: string;
  siteName?: string;
}

// Sample data
const initialSites: Site[] = [
  { id: 'site-1', name: 'Downtown Mall', address: '123 Main Street, Downtown', createdAt: '2024-01-15' },
  { id: 'site-2', name: 'Tech Park Tower', address: '456 Innovation Drive', createdAt: '2024-01-20' },
  { id: 'site-3', name: 'Harbor Warehouse', address: '789 Port Road, Harbor District', createdAt: '2024-02-01' },
];

const initialGuards: Guard[] = [
  { id: 'guard-1', name: 'John Smith', email: 'john.smith@blekeyes.com', phone: '555-0101', qrCode: 'BLEK-G001', siteId: 'site-1', createdAt: '2024-01-16' },
  { id: 'guard-2', name: 'Maria Garcia', email: 'maria.garcia@blekeyes.com', phone: '555-0102', qrCode: 'BLEK-G002', siteId: 'site-1', createdAt: '2024-01-17' },
  { id: 'guard-3', name: 'James Wilson', email: 'james.wilson@blekeyes.com', phone: '555-0103', qrCode: 'BLEK-G003', siteId: 'site-2', createdAt: '2024-01-22' },
  { id: 'guard-4', name: 'Sarah Chen', email: 'sarah.chen@blekeyes.com', phone: '555-0104', qrCode: 'BLEK-G004', siteId: 'site-2', createdAt: '2024-01-25' },
  { id: 'guard-5', name: 'Michael Brown', email: 'michael.brown@blekeyes.com', phone: '555-0105', qrCode: 'BLEK-G005', siteId: 'site-3', createdAt: '2024-02-02' },
];

const initialTimesheets: Timesheet[] = [
  { id: 'ts-1', guardId: 'guard-1', siteId: 'site-1', clockIn: '2024-11-25T08:00:00', clockOut: '2024-11-25T16:00:00', hoursWorked: 8, status: 'completed' },
  { id: 'ts-2', guardId: 'guard-2', siteId: 'site-1', clockIn: '2024-11-25T09:00:00', clockOut: '2024-11-25T17:00:00', hoursWorked: 8, status: 'completed' },
  { id: 'ts-3', guardId: 'guard-3', siteId: 'site-2', clockIn: '2024-11-25T07:30:00', clockOut: null, hoursWorked: null, status: 'active' },
];

// Theme colors
const theme = {
  cardBg: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  accent: '#0d9488',
  accentHover: '#0f766e',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  bgSecondary: '#f1f5f9',
};

export default function TimesheetSystem() {
  // State
  const [activeTab, setActiveTab] = useState<'scanner' | 'timesheets' | 'guards' | 'sites'>('scanner');
  const [sites, setSites] = useState<Site[]>(initialSites);
  const [guards, setGuards] = useState<Guard[]>(initialGuards);
  const [timesheets, setTimesheets] = useState<Timesheet[]>(initialTimesheets);
  
  // Scanner state
  const [isScanning, setIsScanning] = useState(false);
  const [manualQRCode, setManualQRCode] = useState('');
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerRef = useRef<HTMLDivElement>(null);
  
  // Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSite, setFilterSite] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  
  // Modal state
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  const [showAddGuardModal, setShowAddGuardModal] = useState(false);
  const [showEditGuardModal, setShowEditGuardModal] = useState(false);
  const [showAddSiteModal, setShowAddSiteModal] = useState(false);
  const [showEditSiteModal, setShowEditSiteModal] = useState(false);
  const [showAddTimesheetModal, setShowAddTimesheetModal] = useState(false);
  const [selectedTimesheet, setSelectedTimesheet] = useState<Timesheet | null>(null);
  const [selectedGuard, setSelectedGuard] = useState<Guard | null>(null);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  
  // Form state
  const [newGuard, setNewGuard] = useState({ name: '', email: '', phone: '', siteId: '' });
  const [newSite, setNewSite] = useState({ name: '', address: '' });
  const [newTimesheet, setNewTimesheet] = useState({ guardId: '', siteId: '', clockIn: '', clockOut: '' });

  // QR Scanner functions
  const startCamera = async () => {
    try {
      if (!scannerContainerRef.current) return;
      
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;
      
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => handleScan(decodedText),
        () => {}
      );
      
      setIsScanning(true);
    } catch (err) {
      console.error('Camera error:', err);
      setScanResult({
        success: false,
        message: 'Failed to access camera. Please check permissions or use manual entry.',
        type: 'error'
      });
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error('Error stopping camera:', err);
      }
    }
    setIsScanning(false);
  };

  const findGuardByQRCode = (qrCode: string): Guard | undefined => {
    return guards.find(g => g.qrCode.toLowerCase() === qrCode.toLowerCase());
  };

  const isGuardClockedIn = (guardId: string): Timesheet | undefined => {
    return timesheets.find(ts => ts.guardId === guardId && ts.status === 'active');
  };

  const handleScan = (qrCode: string) => {
    const guard = findGuardByQRCode(qrCode);
    
    if (!guard) {
      setScanResult({
        success: false,
        message: `QR Code "${qrCode}" not recognized. Please check the code and try again.`,
        type: 'error'
      });
      return;
    }

    const site = sites.find(s => s.id === guard.siteId);
    const activeTimesheet = isGuardClockedIn(guard.id);

    if (activeTimesheet) {
      // Clock out
      const clockOut = new Date().toISOString();
      const clockIn = new Date(activeTimesheet.clockIn);
      const hoursWorked = Math.round((new Date(clockOut).getTime() - clockIn.getTime()) / (1000 * 60 * 60) * 100) / 100;

      setTimesheets(prev => prev.map(ts => 
        ts.id === activeTimesheet.id 
          ? { ...ts, clockOut, hoursWorked, status: 'completed' as const }
          : ts
      ));

      setScanResult({
        success: true,
        message: `Successfully clocked out! Hours worked: ${hoursWorked.toFixed(2)}`,
        type: 'clock-out',
        guardName: guard.name,
        siteName: site?.name
      });
    } else {
      // Clock in
      const newTimesheet: Timesheet = {
        id: `ts-${Date.now()}`,
        guardId: guard.id,
        siteId: guard.siteId,
        clockIn: new Date().toISOString(),
        clockOut: null,
        hoursWorked: null,
        status: 'active'
      };

      setTimesheets(prev => [...prev, newTimesheet]);

      setScanResult({
        success: true,
        message: 'Successfully clocked in!',
        type: 'clock-in',
        guardName: guard.name,
        siteName: site?.name
      });
    }

    // Clear manual input after successful scan
    setManualQRCode('');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualQRCode.trim()) {
      handleScan(manualQRCode.trim());
    }
  };

  // CRUD operations
  const handleAddGuard = (e: React.FormEvent) => {
    e.preventDefault();
    const guard: Guard = {
      id: `guard-${Date.now()}`,
      ...newGuard,
      qrCode: `BLEK-G${String(guards.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setGuards(prev => [...prev, guard]);
    setNewGuard({ name: '', email: '', phone: '', siteId: '' });
    setShowAddGuardModal(false);
  };

  const handleEditGuard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuard) return;
    setGuards(prev => prev.map(g => g.id === selectedGuard.id ? selectedGuard : g));
    setShowEditGuardModal(false);
    setSelectedGuard(null);
  };

  const handleDeleteGuard = (guardId: string) => {
    if (confirm('Are you sure you want to delete this guard?')) {
      setGuards(prev => prev.filter(g => g.id !== guardId));
      setTimesheets(prev => prev.filter(ts => ts.guardId !== guardId));
    }
  };

  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    const site: Site = {
      id: `site-${Date.now()}`,
      ...newSite,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setSites(prev => [...prev, site]);
    setNewSite({ name: '', address: '' });
    setShowAddSiteModal(false);
  };

  const handleEditSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSite) return;
    setSites(prev => prev.map(s => s.id === selectedSite.id ? selectedSite : s));
    setShowEditSiteModal(false);
    setSelectedSite(null);
  };

  const handleDeleteSite = (siteId: string) => {
    if (confirm('Are you sure you want to delete this site? All associated guards and timesheets will also be affected.')) {
      setSites(prev => prev.filter(s => s.id !== siteId));
    }
  };

  const handleAddTimesheet = (e: React.FormEvent) => {
    e.preventDefault();
    const clockIn = new Date(newTimesheet.clockIn);
    const clockOut = newTimesheet.clockOut ? new Date(newTimesheet.clockOut) : null;
    const hoursWorked = clockOut ? Math.round((clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60) * 100) / 100 : null;

    const timesheet: Timesheet = {
      id: `ts-${Date.now()}`,
      guardId: newTimesheet.guardId,
      siteId: newTimesheet.siteId,
      clockIn: clockIn.toISOString(),
      clockOut: clockOut?.toISOString() || null,
      hoursWorked,
      status: clockOut ? 'completed' : 'active'
    };
    setTimesheets(prev => [...prev, timesheet]);
    setNewTimesheet({ guardId: '', siteId: '', clockIn: '', clockOut: '' });
    setShowAddTimesheetModal(false);
  };

  const handleDeleteTimesheet = (timesheetId: string) => {
    if (confirm('Are you sure you want to delete this timesheet entry?')) {
      setTimesheets(prev => prev.filter(ts => ts.id !== timesheetId));
    }
  };

  // Export function
  const handleExportTimesheets = () => {
    const headers = ['Guard Name', 'Site', 'Clock In', 'Clock Out', 'Hours Worked', 'Status'];
    const rows = filteredTimesheets.map(ts => {
      const guard = guards.find(g => g.id === ts.guardId);
      const site = sites.find(s => s.id === ts.siteId);
      return [
        guard?.name || 'Unknown',
        site?.name || 'Unknown',
        new Date(ts.clockIn).toLocaleString(),
        ts.clockOut ? new Date(ts.clockOut).toLocaleString() : 'Active',
        ts.hoursWorked?.toFixed(2) || '-',
        ts.status
      ];
    });

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Print QR code
  const handlePrintQR = (guard: Guard) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const site = sites.find(s => s.id === guard.siteId);
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code - ${guard.name}</title>
        <style>
          body { font-family: Arial, sans-serif; text-align: center; padding: 40px; }
          .qr-container { border: 2px solid #000; padding: 30px; display: inline-block; }
          .guard-name { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .site-name { font-size: 18px; color: #666; margin-bottom: 20px; }
          .qr-code { font-size: 48px; font-family: monospace; font-weight: bold; padding: 20px; border: 3px dashed #0d9488; margin: 20px 0; }
          .instructions { font-size: 14px; color: #888; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="qr-container">
          <div class="guard-name">${guard.name}</div>
          <div class="site-name">${site?.name || 'No Site Assigned'}</div>
          <div class="qr-code">${guard.qrCode}</div>
          <div class="instructions">Scan this code to clock in/out</div>
        </div>
        <script>window.print(); window.close();</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Filtered data
  const filteredTimesheets = timesheets.filter(ts => {
    const guard = guards.find(g => g.id === ts.guardId);
    const matchesSearch = guard?.name.toLowerCase().includes(searchTerm.toLowerCase()) || false;
    const matchesSite = filterSite === 'all' || ts.siteId === filterSite;
    const matchesStatus = filterStatus === 'all' || ts.status === filterStatus;
    const matchesDate = !dateFilter || ts.clockIn.startsWith(dateFilter);
    return matchesSearch && matchesSite && matchesStatus && matchesDate;
  });

  const filteredGuards = guards.filter(g => {
    const matchesSearch = g.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      g.qrCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSite = filterSite === 'all' || g.siteId === filterSite;
    return matchesSearch && matchesSite;
  });

  const filteredSites = sites.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Cleanup scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  // Tab content components
  const renderScanner = () => (
    <div className="space-y-6">
      {/* Scan Result Banner */}
      {scanResult && (
        <div
          className={`p-4 rounded-xl flex items-start gap-3 ${
            scanResult.success
              ? scanResult.type === 'clock-in'
                ? 'bg-emerald-50 border border-emerald-200'
                : 'bg-amber-50 border border-amber-200'
              : 'bg-red-50 border border-red-200'
          }`}
        >
          <div className={`p-2 rounded-lg ${
            scanResult.success
              ? scanResult.type === 'clock-in'
                ? 'bg-emerald-100'
                : 'bg-amber-100'
              : 'bg-red-100'
          }`}>
            {scanResult.success ? (
              scanResult.type === 'clock-in' ? (
                <LogIn className="w-5 h-5 text-emerald-600" />
              ) : (
                <LogOut className="w-5 h-5 text-amber-600" />
              )
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
          </div>
          <div className="flex-1">
            <h4 className={`font-semibold ${
              scanResult.success
                ? scanResult.type === 'clock-in'
                  ? 'text-emerald-800'
                  : 'text-amber-800'
                : 'text-red-800'
            }`}>
              {scanResult.success ? (scanResult.type === 'clock-in' ? 'Clock In Successful' : 'Clock Out Successful') : 'Scan Failed'}
            </h4>
            {scanResult.guardName && (
              <p className="text-sm text-slate-600 mt-1">
                <span className="font-medium">{scanResult.guardName}</span>
                {scanResult.siteName && <span className="text-slate-400"> • {scanResult.siteName}</span>}
              </p>
            )}
            <p className="text-sm text-slate-600 mt-1">{scanResult.message}</p>
          </div>
          <button
            onClick={() => setScanResult(null)}
            className="p-1 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Camera Scanner */}
        <div style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }} className="rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg flex items-center gap-2" style={{ color: theme.text }}>
              <Camera className="w-5 h-5" style={{ color: theme.accent }} />
              Camera Scanner
            </h3>
            <button
              onClick={isScanning ? stopCamera : startCamera}
              className="px-4 py-2 rounded-lg font-medium text-white flex items-center gap-2 transition-all"
              style={{ background: isScanning ? theme.error : theme.accent }}
            >
              {isScanning ? (
                <>
                  <CameraOff className="w-4 h-4" />
                  Stop
                </>
              ) : (
                <>
                  <Camera className="w-4 h-4" />
                  Start
                </>
              )}
            </button>
          </div>
          <div
            ref={scannerContainerRef}
            id="qr-reader"
            className="w-full rounded-lg overflow-hidden"
            style={{ 
              minHeight: '300px', 
              background: theme.bgSecondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {!isScanning && (
              <div className="text-center p-8">
                <QrCode className="w-16 h-16 mx-auto mb-4" style={{ color: theme.textMuted }} />
                <p style={{ color: theme.textSecondary }}>Click "Start" to activate camera</p>
              </div>
            )}
          </div>
        </div>

        {/* Manual Entry */}
        <div style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }} className="rounded-xl p-6">
          <h3 className="font-semibold text-lg flex items-center gap-2 mb-4" style={{ color: theme.text }}>
            <QrCode className="w-5 h-5" style={{ color: theme.accent }} />
            Manual Entry
          </h3>
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: theme.textSecondary }}>
                QR Code
              </label>
              <input
                type="text"
                value={manualQRCode}
                onChange={(e) => setManualQRCode(e.target.value)}
                placeholder="Enter QR code (e.g., BLEK-G001)"
                className="w-full px-4 py-3 rounded-lg text-sm"
                style={{ 
                  border: `1px solid ${theme.border}`,
                  background: theme.cardBg,
                  color: theme.text
                }}
              />
            </div>
            <button
              type="submit"
              disabled={!manualQRCode.trim()}
              className="w-full py-3 rounded-lg font-medium text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: theme.accent }}
            >
              Submit QR Code
            </button>
          </form>

          {/* Quick Actions */}
          <div className="mt-6 pt-6" style={{ borderTop: `1px solid ${theme.border}` }}>
            <h4 className="text-sm font-medium mb-3" style={{ color: theme.textSecondary }}>
              Currently Clocked In
            </h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {timesheets.filter(ts => ts.status === 'active').map(ts => {
                const guard = guards.find(g => g.id === ts.guardId);
                const site = sites.find(s => s.id === ts.siteId);
                return (
                  <div
                    key={ts.id}
                    className="flex items-center justify-between p-3 rounded-lg"
                    style={{ background: theme.bgSecondary }}
                  >
                    <div>
                      <p className="font-medium text-sm" style={{ color: theme.text }}>{guard?.name}</p>
                      <p className="text-xs" style={{ color: theme.textMuted }}>{site?.name}</p>
                    </div>
                    <button
                      onClick={() => guard && handleScan(guard.qrCode)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-all"
                      style={{ background: theme.warning }}
                    >
                      Clock Out
                    </button>
                  </div>
                );
              })}
              {timesheets.filter(ts => ts.status === 'active').length === 0 && (
                <p className="text-sm text-center py-4" style={{ color: theme.textMuted }}>
                  No guards currently clocked in
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Guards', value: timesheets.filter(ts => ts.status === 'active').length, icon: Shield, color: theme.success },
          { label: 'Total Sites', value: sites.length, icon: Building2, color: theme.accent },
          { label: 'Total Guards', value: guards.length, icon: Users, color: theme.warning },
          { label: "Today's Entries", value: timesheets.filter(ts => ts.clockIn.startsWith(new Date().toISOString().split('T')[0])).length, icon: Clock, color: theme.error }
        ].map((stat, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl"
            style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg" style={{ background: `${stat.color}15` }}>
                <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
              </div>
              <div>
                <p className="text-2xl font-bold" style={{ color: theme.text }}>{stat.value}</p>
                <p className="text-xs" style={{ color: theme.textMuted }}>{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTimesheets = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: theme.textMuted }} />
            <input
              type="text"
              placeholder="Search by guard name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
        </div>
        <select
          value={filterSite}
          onChange={(e) => setFilterSite(e.target.value)}
          className="px-4 py-2.5 rounded-lg text-sm min-w-[150px]"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
        >
          <option value="all">All Sites</option>
          {sites.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2.5 rounded-lg text-sm min-w-[130px]"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-4 py-2.5 rounded-lg text-sm"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
        />
        <button
          onClick={() => { setSearchTerm(''); setFilterSite('all'); setFilterStatus('all'); setDateFilter(''); }}
          className="p-2.5 rounded-lg transition-colors hover:bg-slate-100"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg }}
        >
          <RefreshCw className="w-4 h-4" style={{ color: theme.textSecondary }} />
        </button>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={() => setShowAddTimesheetModal(true)}
          className="px-4 py-2 rounded-lg font-medium text-white flex items-center gap-2"
          style={{ background: theme.accent }}
        >
          <Plus className="w-4 h-4" />
          Add Entry
        </button>
        <button
          onClick={handleExportTimesheets}
          className="px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.textSecondary }}
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${theme.border}`, background: theme.cardBg }}>
        <table className="w-full">
          <thead>
            <tr style={{ background: theme.bgSecondary }}>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Guard</th>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Site</th>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Clock In</th>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Clock Out</th>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Hours</th>
              <th className="text-left px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Status</th>
              <th className="text-right px-4 py-3 text-sm font-semibold" style={{ color: theme.textSecondary }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTimesheets.map(ts => {
              const guard = guards.find(g => g.id === ts.guardId);
              const site = sites.find(s => s.id === ts.siteId);
              return (
                <tr key={ts.id} className="border-t hover:bg-slate-50 transition-colors" style={{ borderColor: theme.border }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium" style={{ background: `${theme.accent}15`, color: theme.accent }}>
                        {guard?.name.charAt(0) || '?'}
                      </div>
                      <span className="font-medium text-sm" style={{ color: theme.text }}>{guard?.name || 'Unknown'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm" style={{ color: theme.textSecondary }}>{site?.name || 'Unknown'}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: theme.text }}>{new Date(ts.clockIn).toLocaleString()}</td>
                  <td className="px-4 py-3 text-sm" style={{ color: theme.text }}>{ts.clockOut ? new Date(ts.clockOut).toLocaleString() : '-'}</td>
                  <td className="px-4 py-3 text-sm font-mono" style={{ color: theme.text }}>{ts.hoursWorked?.toFixed(2) || '-'}</td>
                  <td className="px-4 py-3">
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-medium"
                      style={{
                        background: ts.status === 'active' ? `${theme.success}15` : `${theme.textMuted}15`,
                        color: ts.status === 'active' ? theme.success : theme.textSecondary
                      }}
                    >
                      {ts.status === 'active' ? 'Active' : 'Completed'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => { setSelectedTimesheet(ts); setShowTimesheetModal(true); }}
                        className="p-2 rounded-lg transition-colors hover:bg-slate-100"
                      >
                        <FileText className="w-4 h-4" style={{ color: theme.textSecondary }} />
                      </button>
                      <button
                        onClick={() => handleDeleteTimesheet(ts.id)}
                        className="p-2 rounded-lg transition-colors hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" style={{ color: theme.error }} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredTimesheets.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <Clock className="w-12 h-12 mx-auto mb-3" style={{ color: theme.textMuted }} />
                  <p style={{ color: theme.textSecondary }}>No timesheet entries found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderGuards = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: theme.textMuted }} />
            <input
              type="text"
              placeholder="Search guards..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
        </div>
        <select
          value={filterSite}
          onChange={(e) => setFilterSite(e.target.value)}
          className="px-4 py-2.5 rounded-lg text-sm min-w-[150px]"
          style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
        >
          <option value="all">All Sites</option>
          {sites.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Add Button */}
      <button
        onClick={() => setShowAddGuardModal(true)}
        className="px-4 py-2 rounded-lg font-medium text-white flex items-center gap-2"
        style={{ background: theme.accent }}
      >
        <Plus className="w-4 h-4" />
        Add Guard
      </button>

      {/* Guards Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredGuards.map(guard => {
          const site = sites.find(s => s.id === guard.siteId);
          const isClockedIn = isGuardClockedIn(guard.id);
          return (
            <div
              key={guard.id}
              className="rounded-xl p-4"
              style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-semibold" style={{ background: `${theme.accent}15`, color: theme.accent }}>
                    {guard.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-semibold" style={{ color: theme.text }}>{guard.name}</h4>
                    <p className="text-sm" style={{ color: theme.textMuted }}>{site?.name || 'No Site'}</p>
                  </div>
                </div>
                {isClockedIn && (
                  <span className="px-2 py-1 rounded-full text-xs font-medium" style={{ background: `${theme.success}15`, color: theme.success }}>
                    Active
                  </span>
                )}
              </div>

              <div className="space-y-2 mb-4">
                <p className="text-sm flex items-center gap-2" style={{ color: theme.textSecondary }}>
                  <QrCode className="w-4 h-4" />
                  <span className="font-mono">{guard.qrCode}</span>
                </p>
                <p className="text-sm flex items-center gap-2" style={{ color: theme.textSecondary }}>
                  <span className="truncate">{guard.email}</span>
                </p>
                <p className="text-sm flex items-center gap-2" style={{ color: theme.textSecondary }}>
                  {guard.phone}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-4" style={{ borderTop: `1px solid ${theme.border}` }}>
                <button
                  onClick={() => handlePrintQR(guard)}
                  className="flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                  style={{ background: theme.bgSecondary, color: theme.textSecondary }}
                >
                  <Printer className="w-4 h-4" />
                  Print QR
                </button>
                <button
                  onClick={() => { setSelectedGuard(guard); setShowEditGuardModal(true); }}
                  className="p-2 rounded-lg transition-colors hover:bg-slate-100"
                >
                  <Edit2 className="w-4 h-4" style={{ color: theme.textSecondary }} />
                </button>
                <button
                  onClick={() => handleDeleteGuard(guard.id)}
                  className="p-2 rounded-lg transition-colors hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" style={{ color: theme.error }} />
                </button>
              </div>
            </div>
          );
        })}
        {filteredGuards.length === 0 && (
          <div className="col-span-full text-center py-12">
            <Users className="w-12 h-12 mx-auto mb-3" style={{ color: theme.textMuted }} />
            <p style={{ color: theme.textSecondary }}>No guards found</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderSites = () => (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex gap-3 items-center">
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: theme.textMuted }} />
            <input
              type="text"
              placeholder="Search sites..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
        </div>
      </div>

      {/* Add Button */}
      <button
        onClick={() => setShowAddSiteModal(true)}
        className="px-4 py-2 rounded-lg font-medium text-white flex items-center gap-2"
        style={{ background: theme.accent }}
      >
        <Plus className="w-4 h-4" />
        Add Site
      </button>

      {/* Sites List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSites.map(site => {
          const siteGuards = guards.filter(g => g.siteId === site.id);
          const activeGuards = siteGuards.filter(g => isGuardClockedIn(g.id));
          return (
            <div
              key={site.id}
              className="rounded-xl p-5"
              style={{ background: theme.cardBg, border: `1px solid ${theme.border}` }}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: `${theme.accent}15` }}>
                    <Building2 className="w-6 h-6" style={{ color: theme.accent }} />
                  </div>
                  <div>
                    <h4 className="font-semibold" style={{ color: theme.text }}>{site.name}</h4>
                    <p className="text-sm flex items-center gap-1" style={{ color: theme.textMuted }}>
                      <MapPin className="w-3 h-3" />
                      {site.address}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <div className="text-center">
                  <p className="text-2xl font-bold" style={{ color: theme.text }}>{siteGuards.length}</p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>Guards</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold" style={{ color: theme.success }}>{activeGuards.length}</p>
                  <p className="text-xs" style={{ color: theme.textMuted }}>Active</p>
                </div>
                <div className="text-center">
                  <p className="text-xs" style={{ color: theme.textMuted }}>Created</p>
                  <p className="text-sm font-medium" style={{ color: theme.textSecondary }}>{site.createdAt}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4" style={{ borderTop: `1px solid ${theme.border}` }}>
                <button
                  onClick={() => { setSelectedSite(site); setShowEditSiteModal(true); }}
                  className="flex-1 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 transition-colors"
                  style={{ background: theme.bgSecondary, color: theme.textSecondary }}
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteSite(site.id)}
                  className="p-2 rounded-lg transition-colors hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" style={{ color: theme.error }} />
                </button>
              </div>
            </div>
          );
        })}
        {filteredSites.length === 0 && (
          <div className="col-span-full text-center py-12">
            <Building2 className="w-12 h-12 mx-auto mb-3" style={{ color: theme.textMuted }} />
            <p style={{ color: theme.textSecondary }}>No sites found</p>
          </div>
        )}
      </div>
    </div>
  );

  // Modals
  const Modal = ({ show, onClose, title, children }: { show: boolean; onClose: () => void; title: string; children: React.ReactNode }) => {
    if (!show) return null;
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="w-full max-w-md rounded-2xl shadow-2xl" style={{ background: theme.cardBg }}>
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: theme.border }}>
            <h3 className="font-semibold text-lg" style={{ color: theme.text }}>{title}</h3>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <X className="w-5 h-5" style={{ color: theme.textMuted }} />
            </button>
          </div>
          <div className="p-4">{children}</div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-2 p-1 rounded-xl" style={{ background: theme.bgSecondary }}>
        {[
          { id: 'scanner', label: 'QR Scanner', icon: QrCode },
          { id: 'timesheets', label: 'Timesheets', icon: Clock },
          { id: 'guards', label: 'Guards', icon: Users },
          { id: 'sites', label: 'Sites', icon: Building2 }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id as typeof activeTab); setSearchTerm(''); setFilterSite('all'); setFilterStatus('all'); }}
            className={`flex-1 py-2.5 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all ${
              activeTab === tab.id ? 'shadow-sm' : ''
            }`}
            style={{
              background: activeTab === tab.id ? theme.cardBg : 'transparent',
              color: activeTab === tab.id ? theme.accent : theme.textSecondary
            }}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'scanner' && renderScanner()}
      {activeTab === 'timesheets' && renderTimesheets()}
      {activeTab === 'guards' && renderGuards()}
      {activeTab === 'sites' && renderSites()}

      {/* Modals */}
      <Modal show={showTimesheetModal} onClose={() => { setShowTimesheetModal(false); setSelectedTimesheet(null); }} title="Timesheet Details">
        {selectedTimesheet && (
          <div className="space-y-4">
            <div>
              <p className="text-sm" style={{ color: theme.textMuted }}>Guard</p>
              <p className="font-medium" style={{ color: theme.text }}>{guards.find(g => g.id === selectedTimesheet.guardId)?.name || 'Unknown'}</p>
            </div>
            <div>
              <p className="text-sm" style={{ color: theme.textMuted }}>Site</p>
              <p className="font-medium" style={{ color: theme.text }}>{sites.find(s => s.id === selectedTimesheet.siteId)?.name || 'Unknown'}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm" style={{ color: theme.textMuted }}>Clock In</p>
                <p className="font-medium" style={{ color: theme.text }}>{new Date(selectedTimesheet.clockIn).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm" style={{ color: theme.textMuted }}>Clock Out</p>
                <p className="font-medium" style={{ color: theme.text }}>{selectedTimesheet.clockOut ? new Date(selectedTimesheet.clockOut).toLocaleString() : '-'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm" style={{ color: theme.textMuted }}>Hours Worked</p>
                <p className="font-medium font-mono" style={{ color: theme.text }}>{selectedTimesheet.hoursWorked?.toFixed(2) || '-'}</p>
              </div>
              <div>
                <p className="text-sm" style={{ color: theme.textMuted }}>Status</p>
                <span
                  className="inline-block px-2.5 py-1 rounded-full text-xs font-medium"
                  style={{
                    background: selectedTimesheet.status === 'active' ? `${theme.success}15` : `${theme.textMuted}15`,
                    color: selectedTimesheet.status === 'active' ? theme.success : theme.textSecondary
                  }}
                >
                  {selectedTimesheet.status === 'active' ? 'Active' : 'Completed'}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal show={showAddGuardModal} onClose={() => { setShowAddGuardModal(false); setNewGuard({ name: '', email: '', phone: '', siteId: '' }); }} title="Add New Guard">
        <form onSubmit={handleAddGuard} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Name</label>
            <input
              type="text"
              required
              value={newGuard.name}
              onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Email</label>
            <input
              type="email"
              required
              value={newGuard.email}
              onChange={(e) => setNewGuard({ ...newGuard, email: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Phone</label>
            <input
              type="tel"
              required
              value={newGuard.phone}
              onChange={(e) => setNewGuard({ ...newGuard, phone: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Assigned Site</label>
            <select
              required
              value={newGuard.siteId}
              onChange={(e) => setNewGuard({ ...newGuard, siteId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            >
              <option value="">Select a site...</option>
              {sites.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg font-medium text-white"
            style={{ background: theme.accent }}
          >
            Add Guard
          </button>
        </form>
      </Modal>

      <Modal show={showEditGuardModal} onClose={() => { setShowEditGuardModal(false); setSelectedGuard(null); }} title="Edit Guard">
        {selectedGuard && (
          <form onSubmit={handleEditGuard} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Name</label>
              <input
                type="text"
                required
                value={selectedGuard.name}
                onChange={(e) => setSelectedGuard({ ...selectedGuard, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Email</label>
              <input
                type="email"
                required
                value={selectedGuard.email}
                onChange={(e) => setSelectedGuard({ ...selectedGuard, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Phone</label>
              <input
                type="tel"
                required
                value={selectedGuard.phone}
                onChange={(e) => setSelectedGuard({ ...selectedGuard, phone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Assigned Site</label>
              <select
                required
                value={selectedGuard.siteId}
                onChange={(e) => setSelectedGuard({ ...selectedGuard, siteId: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              >
                {sites.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>QR Code</label>
              <input
                type="text"
                disabled
                value={selectedGuard.qrCode}
                className="w-full px-4 py-2.5 rounded-lg text-sm font-mono"
                style={{ border: `1px solid ${theme.border}`, background: theme.bgSecondary, color: theme.textMuted }}
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg font-medium text-white"
              style={{ background: theme.accent }}
            >
              Save Changes
            </button>
          </form>
        )}
      </Modal>

      <Modal show={showAddSiteModal} onClose={() => { setShowAddSiteModal(false); setNewSite({ name: '', address: '' }); }} title="Add New Site">
        <form onSubmit={handleAddSite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Site Name</label>
            <input
              type="text"
              required
              value={newSite.name}
              onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Address</label>
            <input
              type="text"
              required
              value={newSite.address}
              onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg font-medium text-white"
            style={{ background: theme.accent }}
          >
            Add Site
          </button>
        </form>
      </Modal>

      <Modal show={showEditSiteModal} onClose={() => { setShowEditSiteModal(false); setSelectedSite(null); }} title="Edit Site">
        {selectedSite && (
          <form onSubmit={handleEditSite} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Site Name</label>
              <input
                type="text"
                required
                value={selectedSite.name}
                onChange={(e) => setSelectedSite({ ...selectedSite, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Address</label>
              <input
                type="text"
                required
                value={selectedSite.address}
                onChange={(e) => setSelectedSite({ ...selectedSite, address: e.target.value })}
                className="w-full px-4 py-2.5 rounded-lg text-sm"
                style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg font-medium text-white"
              style={{ background: theme.accent }}
            >
              Save Changes
            </button>
          </form>
        )}
      </Modal>

      <Modal show={showAddTimesheetModal} onClose={() => { setShowAddTimesheetModal(false); setNewTimesheet({ guardId: '', siteId: '', clockIn: '', clockOut: '' }); }} title="Add Timesheet Entry">
        <form onSubmit={handleAddTimesheet} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Guard</label>
            <select
              required
              value={newTimesheet.guardId}
              onChange={(e) => {
                const guard = guards.find(g => g.id === e.target.value);
                setNewTimesheet({ ...newTimesheet, guardId: e.target.value, siteId: guard?.siteId || '' });
              }}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            >
              <option value="">Select a guard...</option>
              {guards.map(g => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Site</label>
            <select
              required
              value={newTimesheet.siteId}
              onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            >
              <option value="">Select a site...</option>
              {sites.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Clock In</label>
            <input
              type="datetime-local"
              required
              value={newTimesheet.clockIn}
              onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: theme.textSecondary }}>Clock Out (optional)</label>
            <input
              type="datetime-local"
              value={newTimesheet.clockOut}
              onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
              className="w-full px-4 py-2.5 rounded-lg text-sm"
              style={{ border: `1px solid ${theme.border}`, background: theme.cardBg, color: theme.text }}
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-lg font-medium text-white"
            style={{ background: theme.accent }}
          >
            Add Entry
          </button>
        </form>
      </Modal>
    </div>
  );
}
