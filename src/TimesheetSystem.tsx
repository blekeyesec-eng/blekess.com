import { useState, useRef, useEffect } from 'react';
import { 
  QrCode, Clock, Users, MapPin, Search, Plus, Edit, Trash2, 
  Check, X, Download, Printer, Camera, XCircle, AlertCircle 
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

type ScanAction = 'clockIn' | 'clockOut';

type TimesheetStatus = 'pending' | 'approved' | 'rejected';

interface Timesheet {
  id: string;
  guardId: string;
  guardName: string;
  siteId: string;
  siteName: string;
  date: string;
  clockIn: string;
  clockOut: string | null;
  hours: number;
  status: TimesheetStatus;
}

interface Guard {
  id: string;
  name: string;
  qrCode: string;
  phone: string;
  email: string;
}

interface Site {
  id: string;
  name: string;
  address: string;
}

const TimesheetSystem = () => {
  const [view, setView] = useState<'scan' | 'timesheets' | 'guards' | 'sites'>('scan');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string>('');
  const [siteId, setSiteId] = useState<string>('');
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scanContainerRef = useRef<HTMLDivElement>(null);

  // Mock data
  const [timesheetsList, setTimesheetsList] = useState<Timesheet[]>([
    {
      id: '1',
      guardId: '1',
      guardName: 'John Doe',
      siteId: '1',
      siteName: 'Office Building A',
      date: '2024-01-15',
      clockIn: '08:00',
      clockOut: '17:00',
      hours: 9,
      status: 'approved'
    },
    {
      id: '2',
      guardId: '2',
      guardName: 'Jane Smith',
      siteId: '2',
      siteName: 'Warehouse B',
      date: '2024-01-15',
      clockIn: '09:00',
      clockOut: null,
      hours: 0,
      status: 'pending'
    }
  ]);

  const [guardsList, setGuardsList] = useState<Guard[]>([
    { id: '1', name: 'John Doe', qrCode: 'GUARD001', phone: '555-0101', email: 'john@example.com' },
    { id: '2', name: 'Jane Smith', qrCode: 'GUARD002', phone: '555-0102', email: 'jane@example.com' },
    { id: '3', name: 'Bob Johnson', qrCode: 'GUARD003', phone: '555-0103', email: 'bob@example.com' }
  ]);

  const [sitesList, setSitesList] = useState<Site[]>([
    { id: '1', name: 'Office Building A', address: '123 Main St' },
    { id: '2', name: 'Warehouse B', address: '456 Industrial Ave' },
    { id: '3', name: 'Retail Store C', address: '789 Commerce Blvd' }
  ]);

  // Search and filter states
  const [timesheetSearch, setTimesheetSearch] = useState('');
  const [guardSearch, setGuardSearch] = useState('');
  const [timesheetFilter, setTimesheetFilter] = useState<TimesheetStatus | 'all'>('all');

  // Modal states
  const [showAddGuard, setShowAddGuard] = useState(false);
  const [showEditGuard, setShowEditGuard] = useState(false);
  const [showAddSite, setShowAddSite] = useState(false);
  const [showEditSite, setShowEditSite] = useState(false);
  const [showAddTimesheet, setShowAddTimesheet] = useState(false);
  const [showEditTimesheet, setShowEditTimesheet] = useState(false);
  const [editingGuard, setEditingGuard] = useState<Guard | null>(null);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [editingTimesheet, setEditingTimesheet] = useState<Timesheet | null>(null);

  // Form states
  const [newGuard, setNewGuard] = useState({ name: '', phone: '', email: '' });
  const [newSite, setNewSite] = useState({ name: '', address: '' });
  const [newTimesheet, setNewTimesheet] = useState({ 
    guardId: '', siteId: '', date: '', clockIn: '', clockOut: '' 
  });

  const findGuardByQRCode = (qrCode: string): Guard | undefined => {
    return guardsList.find(guard => guard.qrCode === qrCode);
  };

  const isGuardClockedIn = (guardId: string): boolean => {
    const today = new Date().toISOString().split('T')[0];
    return timesheetsList.some(
      ts => ts.guardId === guardId && 
            ts.date === today && 
            ts.clockIn && 
            !ts.clockOut
    );
  };

  const calculateHours = (clockIn: string, clockOut: string | null): number => {
    if (!clockOut) return 0;
    const [inHour, inMin] = clockIn.split(':').map(Number);
    const [outHour, outMin] = clockOut.split(':').map(Number);
    const inMinutes = inHour * 60 + inMin;
    const outMinutes = outHour * 60 + outMin;
    return Math.round((outMinutes - inMinutes) / 60 * 10) / 10;
  };

  const handleScan = async (action: ScanAction) => {
    if (!qrCode.trim()) {
      alert('Please enter or scan a QR code');
      return;
    }

    if (!siteId) {
      alert('Please select a site');
      return;
    }

    setIsProcessingScan(true);
    const guard = findGuardByQRCode(qrCode.trim());

    if (!guard) {
      alert('Guard not found');
      setIsProcessingScan(false);
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const now = new Date().toTimeString().slice(0, 5);

    if (action === 'clockIn') {
      if (isGuardClockedIn(guard.id)) {
        alert('Guard is already clocked in');
        setIsProcessingScan(false);
        return;
      }

      const newTimesheet: Timesheet = {
        id: Date.now().toString(),
        guardId: guard.id,
        guardName: guard.name,
        siteId: siteId,
        siteName: sitesList.find(s => s.id === siteId)?.name || '',
        date: today,
        clockIn: now,
        clockOut: null,
        hours: 0,
        status: 'pending'
      };

      setTimesheetsList([...timesheetsList, newTimesheet]);
      alert(`Clocked in: ${guard.name} at ${now}`);
    } else {
      const timesheet = timesheetsList.find(
        ts => ts.guardId === guard.id && ts.date === today && !ts.clockOut
      );

      if (!timesheet) {
        alert('No active clock-in found');
        setIsProcessingScan(false);
        return;
      }

      const updatedTimesheets = timesheetsList.map(ts =>
        ts.id === timesheet.id
          ? { ...ts, clockOut: now, hours: calculateHours(ts.clockIn, now) }
          : ts
      );

      setTimesheetsList(updatedTimesheets);
      alert(`Clocked out: ${guard.name} at ${now}`);
    }

    setQrCode('');
    setIsProcessingScan(false);
  };

  const startCamera = async () => {
    try {
      setScannerError(null);
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          qrCodeSuccessCallback: (decodedText) => {
            setQrCode(decodedText);
            stopCamera();
          },
          fps: 10
        },
        (errorMessage) => {
          // Ignore scanning errors
        }
      );

      setScanning(true);
    } catch (err: any) {
      setScannerError(err.message || 'Failed to start camera');
      setScanning(false);
    }
  };

  const stopCamera = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().then(() => {
        scannerRef.current?.clear();
        scannerRef.current = null;
        setScanning(false);
      }).catch(() => {
        scannerRef.current = null;
        setScanning(false);
      });
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const calculateStats = () => {
    const today = new Date().toISOString().split('T')[0];
    const todayTimesheets = timesheetsList.filter(ts => ts.date === today);
    const active = todayTimesheets.filter(ts => !ts.clockOut).length;
    const pending = timesheetsList.filter(ts => ts.status === 'pending').length;
    const totalHours = todayTimesheets.reduce((sum, ts) => sum + ts.hours, 0);

    return { active, pending, totalHours };
  };

  const handleExportTimesheets = () => {
    const headers = ['ID', 'Guard', 'Site', 'Date', 'Clock In', 'Clock Out', 'Hours', 'Status'];
    const rows = timesheetsList.map(ts => [
      ts.id,
      ts.guardName,
      ts.siteName,
      ts.date,
      ts.clockIn,
      ts.clockOut || '',
      ts.hours.toString(),
      ts.status
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleApproveTimesheet = (id: string) => {
    setTimesheetsList(timesheetsList.map(ts =>
      ts.id === id ? { ...ts, status: 'approved' } : ts
    ));
  };

  const handleRejectTimesheet = (id: string) => {
    setTimesheetsList(timesheetsList.map(ts =>
      ts.id === id ? { ...ts, status: 'rejected' } : ts
    ));
  };

  const handleAddGuard = () => {
    if (!newGuard.name || !newGuard.phone || !newGuard.email) {
      alert('Please fill all fields');
      return;
    }

    const qrCode = `GUARD${String(guardsList.length + 1).padStart(3, '0')}`;
    const guard: Guard = {
      id: Date.now().toString(),
      ...newGuard,
      qrCode
    };

    setGuardsList([...guardsList, guard]);
    setNewGuard({ name: '', phone: '', email: '' });
    setShowAddGuard(false);
  };

  const handleEditGuard = (guard: Guard) => {
    setEditingGuard(guard);
    setNewGuard({ name: guard.name, phone: guard.phone, email: guard.email });
    setShowEditGuard(true);
  };

  const handleUpdateGuard = () => {
    if (!editingGuard || !newGuard.name || !newGuard.phone || !newGuard.email) {
      alert('Please fill all fields');
      return;
    }

    setGuardsList(guardsList.map(g =>
      g.id === editingGuard.id
        ? { ...g, ...newGuard }
        : g
    ));

    setEditingGuard(null);
    setNewGuard({ name: '', phone: '', email: '' });
    setShowEditGuard(false);
  };

  const handleDeleteGuard = (id: string) => {
    if (confirm('Are you sure you want to delete this guard?')) {
      setGuardsList(guardsList.filter(g => g.id !== id));
      setTimesheetsList(timesheetsList.filter(ts => ts.guardId !== id));
    }
  };

  const handleAddSite = () => {
    if (!newSite.name || !newSite.address) {
      alert('Please fill all fields');
      return;
    }

    const site: Site = {
      id: Date.now().toString(),
      ...newSite
    };

    setSitesList([...sitesList, site]);
    setNewSite({ name: '', address: '' });
    setShowAddSite(false);
  };

  const handleEditSite = (site: Site) => {
    setEditingSite(site);
    setNewSite({ name: site.name, address: site.address });
    setShowEditSite(true);
  };

  const handleUpdateSite = () => {
    if (!editingSite || !newSite.name || !newSite.address) {
      alert('Please fill all fields');
      return;
    }

    setSitesList(sitesList.map(s =>
      s.id === editingSite.id
        ? { ...s, ...newSite }
        : s
    ));

    setEditingSite(null);
    setNewSite({ name: '', address: '' });
    setShowEditSite(false);
  };

  const handleDeleteSite = (id: string) => {
    if (confirm('Are you sure you want to delete this site?')) {
      setSitesList(sitesList.filter(s => s.id !== id));
      setTimesheetsList(timesheetsList.filter(ts => ts.siteId !== id));
    }
  };

  const handleAddTimesheet = () => {
    if (!newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.date || !newTimesheet.clockIn) {
      alert('Please fill all required fields');
      return;
    }

    const guard = guardsList.find(g => g.id === newTimesheet.guardId);
    const site = sitesList.find(s => s.id === newTimesheet.siteId);

    if (!guard || !site) {
      alert('Invalid guard or site');
      return;
    }

    const timesheet: Timesheet = {
      id: Date.now().toString(),
      guardId: guard.id,
      guardName: guard.name,
      siteId: site.id,
      siteName: site.name,
      date: newTimesheet.date,
      clockIn: newTimesheet.clockIn,
      clockOut: newTimesheet.clockOut || null,
      hours: calculateHours(newTimesheet.clockIn, newTimesheet.clockOut || null),
      status: 'pending'
    };

    setTimesheetsList([...timesheetsList, timesheet]);
    setNewTimesheet({ guardId: '', siteId: '', date: '', clockIn: '', clockOut: '' });
    setShowAddTimesheet(false);
  };

  const handleEditTimesheet = (timesheet: Timesheet) => {
    setEditingTimesheet(timesheet);
    setNewTimesheet({
      guardId: timesheet.guardId,
      siteId: timesheet.siteId,
      date: timesheet.date,
      clockIn: timesheet.clockIn,
      clockOut: timesheet.clockOut || ''
    });
    setShowEditTimesheet(true);
  };

  const handleUpdateTimesheet = () => {
    if (!editingTimesheet || !newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.date || !newTimesheet.clockIn) {
      alert('Please fill all required fields');
      return;
    }

    const guard = guardsList.find(g => g.id === newTimesheet.guardId);
    const site = sitesList.find(s => s.id === newTimesheet.siteId);

    if (!guard || !site) {
      alert('Invalid guard or site');
      return;
    }

    setTimesheetsList(timesheetsList.map(ts =>
      ts.id === editingTimesheet.id
        ? {
            ...ts,
            guardId: guard.id,
            guardName: guard.name,
            siteId: site.id,
            siteName: site.name,
            date: newTimesheet.date,
            clockIn: newTimesheet.clockIn,
            clockOut: newTimesheet.clockOut || null,
            hours: calculateHours(newTimesheet.clockIn, newTimesheet.clockOut || null)
          }
        : ts
    ));

    setEditingTimesheet(null);
    setNewTimesheet({ guardId: '', siteId: '', date: '', clockIn: '', clockOut: '' });
    setShowEditTimesheet(false);
  };

  const handleDeleteTimesheet = (id: string) => {
    if (confirm('Are you sure you want to delete this timesheet?')) {
      setTimesheetsList(timesheetsList.filter(ts => ts.id !== id));
    }
  };

  const handlePrintQR = (guard: Guard) => {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>QR Code - ${guard.name}</title></head>
          <body style="text-align: center; padding: 20px; font-family: Arial;">
            <h2>${guard.name}</h2>
            <p>QR Code: ${guard.qrCode}</p>
            <div id="qrcode"></div>
            <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
            <script>
              QRCode.toCanvas(document.getElementById('qrcode'), '${guard.qrCode}', {
                width: 300,
                margin: 2
              }, function (error) {
                if (error) console.error(error);
              });
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const stats = calculateStats();
  const filteredTimesheets = timesheetsList.filter(ts => {
    const matchesSearch = timesheetSearch === '' || 
      ts.guardName.toLowerCase().includes(timesheetSearch.toLowerCase()) ||
      ts.siteName.toLowerCase().includes(timesheetSearch.toLowerCase());
    const matchesFilter = timesheetFilter === 'all' || ts.status === timesheetFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredGuards = guardsList.filter(g =>
    guardSearch === '' || 
    g.name.toLowerCase().includes(guardSearch.toLowerCase()) ||
    g.qrCode.toLowerCase().includes(guardSearch.toLowerCase())
  );

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px'
    }}>
      <div style={{
        maxWidth: '1400px',
        margin: '0 auto',
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '30px',
          textAlign: 'center'
        }}>
          <h1 style={{ margin: 0, fontSize: '32px', fontWeight: 'bold' }}>
            QR-Code Timesheet System
          </h1>
          <p style={{ margin: '10px 0 0', opacity: 0.9 }}>
            Guard Management & Time Tracking
          </p>
        </div>

        {/* Navigation Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '2px solid #e5e7eb',
          background: '#f9fafb'
        }}>
          {[
            { id: 'scan', label: 'Scan QR', icon: QrCode },
            { id: 'timesheets', label: 'Timesheets', icon: Clock },
            { id: 'guards', label: 'Guards', icon: Users },
            { id: 'sites', label: 'Sites', icon: MapPin }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => {
                setView(id as any);
                stopCamera();
              }}
              style={{
                flex: 1,
                padding: '15px 20px',
                border: 'none',
                background: view === id ? 'white' : 'transparent',
                color: view === id ? '#667eea' : '#6b7280',
                fontWeight: view === id ? '600' : '400',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                borderBottom: view === id ? '3px solid #667eea' : '3px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ padding: '30px' }}>
          {/* Scan View */}
          {view === 'scan' && (
            <div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px',
                marginBottom: '30px'
              }}>
                <div style={{
                  background: '#f0f9ff',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '2px solid #0ea5e9'
                }}>
                  <h3 style={{ marginTop: 0, color: '#0369a1' }}>Clock In</h3>
                  <button
                    onClick={() => handleScan('clockIn')}
                    disabled={isProcessingScan}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: isProcessingScan ? 'not-allowed' : 'pointer',
                      opacity: isProcessingScan ? 0.6 : 1
                    }}
                  >
                    {isProcessingScan ? 'Processing...' : 'Clock In'}
                  </button>
                </div>

                <div style={{
                  background: '#fef2f2',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '2px solid #ef4444'
                }}>
                  <h3 style={{ marginTop: 0, color: '#991b1b' }}>Clock Out</h3>
                  <button
                    onClick={() => handleScan('clockOut')}
                    disabled={isProcessingScan}
                    style={{
                      width: '100%',
                      padding: '12px',
                      background: '#ef4444',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      fontSize: '16px',
                      fontWeight: '600',
                      cursor: isProcessingScan ? 'not-allowed' : 'pointer',
                      opacity: isProcessingScan ? 0.6 : 1
                    }}
                  >
                    {isProcessingScan ? 'Processing...' : 'Clock Out'}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  Select Site
                </label>
                <select
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '16px'
                  }}
                >
                  <option value="">Select a site</option>
                  {sitesList.map(site => (
                    <option key={site.id} value={site.id}>{site.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                  QR Code
                </label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <input
                    type="text"
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="Enter QR code or scan"
                    style={{
                      flex: 1,
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '16px'
                    }}
                  />
                  <button
                    onClick={scanning ? stopCamera : startCamera}
                    style={{
                      padding: '10px 20px',
                      background: scanning ? '#ef4444' : '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    {scanning ? <XCircle size={20} /> : <Camera size={20} />}
                    {scanning ? 'Stop' : 'Scan'}
                  </button>
                </div>
              </div>

              {scannerError && (
                <div style={{
                  padding: '12px',
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '6px',
                  color: '#991b1b',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <AlertCircle size={20} />
                  {scannerError}
                </div>
              )}

              <div
                id="qr-reader"
                ref={scanContainerRef}
                style={{
                  width: '100%',
                  maxWidth: '500px',
                  margin: '0 auto',
                  display: scanning ? 'block' : 'none'
                }}
              />
            </div>
          )}

          {/* Timesheets View */}
          {view === 'timesheets' && (
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '15px'
              }}>
                <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ position: 'relative' }}>
                    <Search style={{
                      position: 'absolute',
                      left: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#9ca3af'
                    }} size={20} />
                    <input
                      type="text"
                      placeholder="Search timesheets..."
                      value={timesheetSearch}
                      onChange={(e) => setTimesheetSearch(e.target.value)}
                      style={{
                        padding: '10px 10px 10px 40px',
                        border: '1px solid #d1d5db',
                        borderRadius: '6px',
                        fontSize: '16px',
                        width: '250px'
                      }}
                    />
                  </div>
                  <select
                    value={timesheetFilter}
                    onChange={(e) => setTimesheetFilter(e.target.value as any)}
                    style={{
                      padding: '10px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '16px'
                    }}
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={handleExportTimesheets}
                    style={{
                      padding: '10px 20px',
                      background: '#10b981',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Download size={18} />
                    Export CSV
                  </button>
                  <button
                    onClick={() => setShowAddTimesheet(true)}
                    style={{
                      padding: '10px 20px',
                      background: '#667eea',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Plus size={18} />
                    Add Timesheet
                  </button>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '15px',
                marginBottom: '30px'
              }}>
                <div style={{
                  background: '#f0f9ff',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '1px solid #bae6fd'
                }}>
                  <div style={{ color: '#0369a1', fontSize: '14px', marginBottom: '5px' }}>Active Today</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#0c4a6e' }}>{stats.active}</div>
                </div>
                <div style={{
                  background: '#fefce8',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '1px solid #fde047'
                }}>
                  <div style={{ color: '#854d0e', fontSize: '14px', marginBottom: '5px' }}>Pending</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#713f12' }}>{stats.pending}</div>
                </div>
                <div style={{
                  background: '#f0fdf4',
                  padding: '20px',
                  borderRadius: '8px',
                  border: '1px solid #86efac'
                }}>
                  <div style={{ color: '#166534', fontSize: '14px', marginBottom: '5px' }}>Total Hours Today</div>
                  <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#14532d' }}>{stats.totalHours.toFixed(1)}h</div>
                </div>
              </div>

              <div style={{
                overflowX: 'auto',
                border: '1px solid #e5e7eb',
                borderRadius: '8px'
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Guard</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Site</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Date</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Clock In</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Clock Out</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Hours</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Status</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTimesheets.map(ts => (
                      <tr key={ts.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <td style={{ padding: '12px' }}>{ts.guardName}</td>
                        <td style={{ padding: '12px' }}>{ts.siteName}</td>
                        <td style={{ padding: '12px' }}>{ts.date}</td>
                        <td style={{ padding: '12px' }}>{ts.clockIn}</td>
                        <td style={{ padding: '12px' }}>{ts.clockOut || '-'}</td>
                        <td style={{ padding: '12px' }}>{ts.hours}h</td>
                        <td style={{ padding: '12px' }}>
                          <span style={{
                            padding: '4px 12px',
                            borderRadius: '12px',
                            fontSize: '12px',
                            fontWeight: '600',
                            background: ts.status === 'approved' ? '#d1fae5' : ts.status === 'rejected' ? '#fee2e2' : '#fef3c7',
                            color: ts.status === 'approved' ? '#065f46' : ts.status === 'rejected' ? '#991b1b' : '#92400e'
                          }}>
                            {ts.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {ts.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => handleApproveTimesheet(ts.id)}
                                  style={{
                                    padding: '4px 8px',
                                    background: '#10b981',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                  }}
                                  title="Approve"
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  onClick={() => handleRejectTimesheet(ts.id)}
                                  style={{
                                    padding: '4px 8px',
                                    background: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                  }}
                                  title="Reject"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleEditTimesheet(ts)}
                              style={{
                                padding: '4px 8px',
                                background: '#667eea',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                              }}
                              title="Edit"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteTimesheet(ts.id)}
                              style={{
                                padding: '4px 8px',
                                background: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                              }}
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredTimesheets.length === 0 && (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                    No timesheets found
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Guards View */}
          {view === 'guards' && (
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '15px'
              }}>
                <div style={{ position: 'relative' }}>
                  <Search style={{
                    position: 'absolute',
                    left: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#9ca3af'
                  }} size={20} />
                  <input
                    type="text"
                    placeholder="Search guards..."
                    value={guardSearch}
                    onChange={(e) => setGuardSearch(e.target.value)}
                    style={{
                      padding: '10px 10px 10px 40px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '16px',
                      width: '300px'
                    }}
                  />
                </div>
                <button
                  onClick={() => setShowAddGuard(true)}
                  style={{
                    padding: '10px 20px',
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Plus size={18} />
                  Add Guard
                </button>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '20px'
              }}>
                {filteredGuards.map(guard => (
                  <div
                    key={guard.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '20px',
                      background: 'white'
                    }}
                  >
                    <div style={{ marginBottom: '15px' }}>
                      <h3 style={{ margin: '0 0 5px', fontSize: '20px' }}>{guard.name}</h3>
                      <div style={{ color: '#6b7280', fontSize: '14px' }}>QR: {guard.qrCode}</div>
                    </div>
                    <div style={{ marginBottom: '15px', fontSize: '14px' }}>
                      <div style={{ marginBottom: '5px' }}>📞 {guard.phone}</div>
                      <div>📧 {guard.email}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => handlePrintQR(guard)}
                        style={{
                          padding: '8px 16px',
                          background: '#10b981',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '14px'
                        }}
                      >
                        <Printer size={16} />
                        Print QR
                      </button>
                      <button
                        onClick={() => handleEditGuard(guard)}
                        style={{
                          padding: '8px 16px',
                          background: '#667eea',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '14px'
                        }}
                      >
                        <Edit size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteGuard(guard.id)}
                        style={{
                          padding: '8px 16px',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '14px'
                        }}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {filteredGuards.length === 0 && (
                <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                  No guards found
                </div>
              )}
            </div>
          )}

          {/* Sites View */}
          {view === 'sites' && (
            <div>
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginBottom: '20px'
              }}>
                <button
                  onClick={() => setShowAddSite(true)}
                  style={{
                    padding: '10px 20px',
                    background: '#667eea',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Plus size={18} />
                  Add Site
                </button>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '20px'
              }}>
                {sitesList.map(site => (
                  <div
                    key={site.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      padding: '20px',
                      background: 'white'
                    }}
                  >
                    <h3 style={{ margin: '0 0 10px', fontSize: '20px' }}>{site.name}</h3>
                    <div style={{ color: '#6b7280', fontSize: '14px', marginBottom: '15px' }}>
                      📍 {site.address}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleEditSite(site)}
                        style={{
                          padding: '8px 16px',
                          background: '#667eea',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '14px'
                        }}
                      >
                        <Edit size={16} />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteSite(site.id)}
                        style={{
                          padding: '8px 16px',
                          background: '#ef4444',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '14px'
                        }}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {sitesList.length === 0 && (
                <div style={{ padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
                  No sites found
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Guard Modal */}
      {showAddGuard && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '500px'
          }}>
            <h2 style={{ marginTop: 0 }}>Add Guard</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Name</label>
              <input
                type="text"
                value={newGuard.name}
                onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Phone</label>
              <input
                type="text"
                value={newGuard.phone}
                onChange={(e) => setNewGuard({ ...newGuard, phone: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Email</label>
              <input
                type="email"
                value={newGuard.email}
                onChange={(e) => setNewGuard({ ...newGuard, email: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowAddGuard(false);
                  setNewGuard({ name: '', phone: '', email: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddGuard}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Guard Modal */}
      {showEditGuard && editingGuard && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '500px'
          }}>
            <h2 style={{ marginTop: 0 }}>Edit Guard</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Name</label>
              <input
                type="text"
                value={newGuard.name}
                onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Phone</label>
              <input
                type="text"
                value={newGuard.phone}
                onChange={(e) => setNewGuard({ ...newGuard, phone: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Email</label>
              <input
                type="email"
                value={newGuard.email}
                onChange={(e) => setNewGuard({ ...newGuard, email: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowEditGuard(false);
                  setEditingGuard(null);
                  setNewGuard({ name: '', phone: '', email: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateGuard}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Site Modal */}
      {showAddSite && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '500px'
          }}>
            <h2 style={{ marginTop: 0 }}>Add Site</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Name</label>
              <input
                type="text"
                value={newSite.name}
                onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Address</label>
              <input
                type="text"
                value={newSite.address}
                onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowAddSite(false);
                  setNewSite({ name: '', address: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddSite}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Site Modal */}
      {showEditSite && editingSite && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '500px'
          }}>
            <h2 style={{ marginTop: 0 }}>Edit Site</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Name</label>
              <input
                type="text"
                value={newSite.name}
                onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Address</label>
              <input
                type="text"
                value={newSite.address}
                onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowEditSite(false);
                  setEditingSite(null);
                  setNewSite({ name: '', address: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateSite}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Timesheet Modal */}
      {showAddTimesheet && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '600px'
          }}>
            <h2 style={{ marginTop: 0 }}>Add Timesheet</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Guard</label>
              <select
                value={newTimesheet.guardId}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              >
                <option value="">Select guard</option>
                {guardsList.map(guard => (
                  <option key={guard.id} value={guard.id}>{guard.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Site</label>
              <select
                value={newTimesheet.siteId}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              >
                <option value="">Select site</option>
                {sitesList.map(site => (
                  <option key={site.id} value={site.id}>{site.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Date</label>
              <input
                type="date"
                value={newTimesheet.date}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, date: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Clock In</label>
              <input
                type="time"
                value={newTimesheet.clockIn}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Clock Out (optional)</label>
              <input
                type="time"
                value={newTimesheet.clockOut}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowAddTimesheet(false);
                  setNewTimesheet({ guardId: '', siteId: '', date: '', clockIn: '', clockOut: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleAddTimesheet}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Timesheet Modal */}
      {showEditTimesheet && editingTimesheet && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '30px',
            width: '90%',
            maxWidth: '600px'
          }}>
            <h2 style={{ marginTop: 0 }}>Edit Timesheet</h2>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Guard</label>
              <select
                value={newTimesheet.guardId}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              >
                <option value="">Select guard</option>
                {guardsList.map(guard => (
                  <option key={guard.id} value={guard.id}>{guard.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Site</label>
              <select
                value={newTimesheet.siteId}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              >
                <option value="">Select site</option>
                {sitesList.map(site => (
                  <option key={site.id} value={site.id}>{site.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Date</label>
              <input
                type="date"
                value={newTimesheet.date}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, date: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Clock In</label>
              <input
                type="time"
                value={newTimesheet.clockIn}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Clock Out (optional)</label>
              <input
                type="time"
                value={newTimesheet.clockOut}
                onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '16px'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowEditTimesheet(false);
                  setEditingTimesheet(null);
                  setNewTimesheet({ guardId: '', siteId: '', date: '', clockIn: '', clockOut: '' });
                }}
                style={{
                  padding: '10px 20px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateTimesheet}
                style={{
                  padding: '10px 20px',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimesheetSystem;
