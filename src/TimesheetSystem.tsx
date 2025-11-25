import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { 
  Clock, 
  Search, 
  Filter, 
  Download, 
  Plus, 
  Edit, 
  Trash2, 
  X, 
  QrCode,
  User,
  MapPin,
  Calendar,
  CheckCircle2,
  XCircle
} from 'lucide-react';

// TypeScript Interfaces
interface Timesheet {
  id: string;
  guardId: string;
  guardName: string;
  siteId: string;
  siteName: string;
  clockIn: string;
  clockOut: string | null;
  status: TimesheetStatus;
  date: string;
}

interface Guard {
  id: string;
  name: string;
  qrCode: string;
}

interface Site {
  id: string;
  name: string;
  address: string;
}

type TimesheetStatus = 'active' | 'completed';
type ScanAction = 'clock-in' | 'clock-out';

const TimesheetSystem: React.FC = () => {
  // State Management
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [guards, setGuards] = useState<Guard[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [activeTab, setActiveTab] = useState<'timesheets' | 'guards' | 'sites'>('timesheets');
  
  // Timesheet filters
  const [timesheetSearch, setTimesheetSearch] = useState('');
  const [timesheetFilter, setTimesheetFilter] = useState<'all' | 'active' | 'completed'>('all');
  
  // Guard filters
  const [guardSearch, setGuardSearch] = useState('');
  
  // Modals
  const [showAddTimesheet, setShowAddTimesheet] = useState(false);
  const [showAddGuard, setShowAddGuard] = useState(false);
  const [showAddSite, setShowAddSite] = useState(false);
  const [showEditTimesheet, setShowEditTimesheet] = useState(false);
  const [showEditGuard, setShowEditGuard] = useState(false);
  const [showEditSite, setShowEditSite] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [showQRCode, setShowQRCode] = useState(false);
  
  // Form states
  const [editingTimesheet, setEditingTimesheet] = useState<Timesheet | null>(null);
  const [editingGuard, setEditingGuard] = useState<Guard | null>(null);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [selectedGuardForQR, setSelectedGuardForQR] = useState<Guard | null>(null);
  const [scanAction, setScanAction] = useState<ScanAction>('clock-in');
  
  // Form inputs
  const [newTimesheet, setNewTimesheet] = useState({
    guardId: '',
    siteId: '',
    clockIn: '',
    clockOut: ''
  });
  const [newGuard, setNewGuard] = useState({ name: '' });
  const [newSite, setNewSite] = useState({ name: '', address: '' });
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const qrReaderRef = useRef<HTMLDivElement>(null);

  // Initialize with sample data
  useEffect(() => {
    const sampleGuards: Guard[] = [
      { id: '1', name: 'John Doe', qrCode: 'GUARD-001' },
      { id: '2', name: 'Jane Smith', qrCode: 'GUARD-002' },
    ];
    const sampleSites: Site[] = [
      { id: '1', name: 'Main Office', address: '123 Main St' },
      { id: '2', name: 'Warehouse', address: '456 Industrial Ave' },
    ];
    setGuards(sampleGuards);
    setSites(sampleSites);
  }, []);

  // QR Code Scanner
  useEffect(() => {
    if (showQRScanner && qrReaderRef.current) {
      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader',
        {
          qrbox: { width: 250, height: 250 },
          fps: 5,
        },
        false
      );

      scannerRef.current.render(
        (decodedText) => {
          handleQRScan(decodedText);
        },
        (errorMessage) => {
          // Ignore scanning errors
        }
      );
    }

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [showQRScanner]);

  const handleQRScan = (qrData: string) => {
    const guard = guards.find(g => g.qrCode === qrData);
    if (!guard) {
      alert('Guard not found!');
      return;
    }

    const now = new Date().toISOString();
    const today = new Date().toISOString().split('T')[0];

    if (scanAction === 'clock-in') {
      // Check if guard already has an active timesheet today
      const activeTimesheet = timesheets.find(
        t => t.guardId === guard.id && t.date === today && t.status === 'active'
      );

      if (activeTimesheet) {
        alert('Guard already clocked in today!');
        return;
      }

      const newTimesheet: Timesheet = {
        id: Date.now().toString(),
        guardId: guard.id,
        guardName: guard.name,
        siteId: sites[0]?.id || '',
        siteName: sites[0]?.name || 'Unknown Site',
        clockIn: now,
        clockOut: null,
        status: 'active',
        date: today,
      };

      setTimesheets([...timesheets, newTimesheet]);
      alert(`Clocked in: ${guard.name}`);
    } else {
      // Clock out
      const activeTimesheet = timesheets.find(
        t => t.guardId === guard.id && t.status === 'active'
      );

      if (!activeTimesheet) {
        alert('No active timesheet found!');
        return;
      }

      setTimesheets(timesheets.map(t =>
        t.id === activeTimesheet.id
          ? { ...t, clockOut: now, status: 'completed' }
          : t
      ));
      alert(`Clocked out: ${guard.name}`);
    }

    setShowQRScanner(false);
  };

  // Timesheet CRUD
  const addTimesheet = () => {
    if (!newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.clockIn) {
      alert('Please fill in all required fields');
      return;
    }

    const guard = guards.find(g => g.id === newTimesheet.guardId);
    const site = sites.find(s => s.id === newTimesheet.siteId);

    const timesheet: Timesheet = {
      id: Date.now().toString(),
      guardId: newTimesheet.guardId,
      guardName: guard?.name || '',
      siteId: newTimesheet.siteId,
      siteName: site?.name || '',
      clockIn: newTimesheet.clockIn,
      clockOut: newTimesheet.clockOut || null,
      status: newTimesheet.clockOut ? 'completed' : 'active',
      date: newTimesheet.clockIn.split('T')[0],
    };

    setTimesheets([...timesheets, timesheet]);
    setNewTimesheet({ guardId: '', siteId: '', clockIn: '', clockOut: '' });
    setShowAddTimesheet(false);
  };

  const updateTimesheet = () => {
    if (!editingTimesheet) return;

    const guard = guards.find(g => g.id === editingTimesheet.guardId);
    const site = sites.find(s => s.id === editingTimesheet.siteId);

    setTimesheets(timesheets.map(t =>
      t.id === editingTimesheet.id
        ? {
            ...t,
            guardName: guard?.name || t.guardName,
            siteName: site?.name || t.siteName,
            clockOut: editingTimesheet.clockOut,
            status: editingTimesheet.clockOut ? 'completed' : 'active',
          }
        : t
    ));

    setEditingTimesheet(null);
    setShowEditTimesheet(false);
  };

  const deleteTimesheet = (id: string) => {
    if (confirm('Are you sure you want to delete this timesheet?')) {
      setTimesheets(timesheets.filter(t => t.id !== id));
    }
  };

  // Guard CRUD
  const addGuard = () => {
    if (!newGuard.name.trim()) {
      alert('Please enter a guard name');
      return;
    }

    const guard: Guard = {
      id: Date.now().toString(),
      name: newGuard.name,
      qrCode: `GUARD-${Date.now()}`,
    };

    setGuards([...guards, guard]);
    setNewGuard({ name: '' });
    setShowAddGuard(false);
  };

  const updateGuard = () => {
    if (!editingGuard) return;

    setGuards(guards.map(g =>
      g.id === editingGuard.id ? editingGuard : g
    ));

    setEditingGuard(null);
    setShowEditGuard(false);
  };

  const deleteGuard = (id: string) => {
    if (confirm('Are you sure you want to delete this guard?')) {
      setGuards(guards.filter(g => g.id !== id));
      setTimesheets(timesheets.filter(t => t.guardId !== id));
    }
  };

  // Site CRUD
  const addSite = () => {
    if (!newSite.name.trim() || !newSite.address.trim()) {
      alert('Please fill in all fields');
      return;
    }

    const site: Site = {
      id: Date.now().toString(),
      name: newSite.name,
      address: newSite.address,
    };

    setSites([...sites, site]);
    setNewSite({ name: '', address: '' });
    setShowAddSite(false);
  };

  const updateSite = () => {
    if (!editingSite) return;

    const siteName = editingSite.name;
    setSites(sites.map(s =>
      s.id === editingSite.id ? editingSite : s
    ));

    // Update timesheet site names
    setTimesheets(timesheets.map(t =>
      t.siteId === editingSite.id ? { ...t, siteName } : t
    ));

    setEditingSite(null);
    setShowEditSite(false);
  };

  const deleteSite = (id: string) => {
    if (confirm('Are you sure you want to delete this site?')) {
      setSites(sites.filter(s => s.id !== id));
      setTimesheets(timesheets.filter(t => t.siteId !== id));
    }
  };

  // Filter and Search
  const filteredTimesheets = timesheets.filter(t => {
    const matchesSearch = 
      t.guardName.toLowerCase().includes(timesheetSearch.toLowerCase()) ||
      t.siteName.toLowerCase().includes(timesheetSearch.toLowerCase());
    const matchesFilter = 
      timesheetFilter === 'all' || t.status === timesheetFilter;
    return matchesSearch && matchesFilter;
  });

  const filteredGuards = guards.filter(g =>
    g.name.toLowerCase().includes(guardSearch.toLowerCase())
  );

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Guard Name', 'Site Name', 'Clock In', 'Clock Out', 'Status', 'Date'];
    const rows = timesheets.map(t => [
      t.id,
      t.guardName,
      t.siteName,
      t.clockIn,
      t.clockOut || '',
      t.status,
      t.date,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timesheets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // QR Code Generation
  const generateQRCodeURL = (qrCode: string) => {
    return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrCode)}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Timesheet Management System</h1>

        {/* Tabs */}
        <div className="flex space-x-4 mb-6 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('timesheets')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'timesheets'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Calendar className="inline mr-2" size={18} />
            Timesheets
          </button>
          <button
            onClick={() => setActiveTab('guards')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'guards'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <User className="inline mr-2" size={18} />
            Guards
          </button>
          <button
            onClick={() => setActiveTab('sites')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'sites'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MapPin className="inline mr-2" size={18} />
            Sites
          </button>
        </div>

        {/* Timesheets Tab */}
        {activeTab === 'timesheets' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setScanAction('clock-in');
                    setShowQRScanner(true);
                  }}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center"
                >
                  <Clock className="mr-2" size={18} />
                  Clock In (QR)
                </button>
                <button
                  onClick={() => {
                    setScanAction('clock-out');
                    setShowQRScanner(true);
                  }}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 flex items-center"
                >
                  <Clock className="mr-2" size={18} />
                  Clock Out (QR)
                </button>
                <button
                  onClick={() => setShowAddTimesheet(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
                >
                  <Plus className="mr-2" size={18} />
                  Add Timesheet
                </button>
                <button
                  onClick={exportToCSV}
                  className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 flex items-center"
                >
                  <Download className="mr-2" size={18} />
                  Export CSV
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 mb-4">
              <div className="flex space-x-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Search timesheets..."
                      value={timesheetSearch}
                      onChange={(e) => setTimesheetSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Filter className="text-gray-400" size={18} />
                  <select
                    value={timesheetFilter}
                    onChange={(e) => setTimesheetFilter(e.target.value as 'all' | 'active' | 'completed')}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="all">All</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Guard
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Site
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Clock In
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Clock Out
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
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
                        {new Date(timesheet.clockIn).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {timesheet.clockOut ? new Date(timesheet.clockOut).toLocaleString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {timesheet.status === 'active' ? (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                            <CheckCircle2 className="mr-1" size={14} />
                            Active
                          </span>
                        ) : (
                          <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                            <XCircle className="mr-1" size={14} />
                            Completed
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => {
                            setEditingTimesheet(timesheet);
                            setShowEditTimesheet(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 mr-3"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => deleteTimesheet(timesheet.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredTimesheets.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No timesheets found
                </div>
              )}
            </div>
          </div>
        )}

        {/* Guards Tab */}
        {activeTab === 'guards' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <button
                onClick={() => setShowAddGuard(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Plus className="mr-2" size={18} />
                Add Guard
              </button>
            </div>

            <div className="bg-white rounded-lg shadow p-4 mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search guards..."
                  value={guardSearch}
                  onChange={(e) => setGuardSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGuards.map((guard) => (
                <div key={guard.id} className="bg-white rounded-lg shadow p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{guard.name}</h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setEditingGuard(guard);
                          setShowEditGuard(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => deleteGuard(guard.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 mb-3">QR Code: {guard.qrCode}</p>
                  <button
                    onClick={() => {
                      setSelectedGuardForQR(guard);
                      setShowQRCode(true);
                    }}
                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center"
                  >
                    <QrCode className="mr-2" size={18} />
                    Print QR Code
                  </button>
                </div>
              ))}
            </div>
            {filteredGuards.length === 0 && (
              <div className="text-center py-8 text-gray-500 bg-white rounded-lg shadow">
                No guards found
              </div>
            )}
          </div>
        )}

        {/* Sites Tab */}
        {activeTab === 'sites' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <button
                onClick={() => setShowAddSite(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
              >
                <Plus className="mr-2" size={18} />
                Add Site
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sites.map((site) => (
                <div key={site.id} className="bg-white rounded-lg shadow p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{site.name}</h3>
                      <p className="text-sm text-gray-500">{site.address}</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          setEditingSite(site);
                          setShowEditSite(true);
                        }}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => deleteSite(site.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {sites.length === 0 && (
              <div className="text-center py-8 text-gray-500 bg-white rounded-lg shadow">
                No sites found
              </div>
            )}
          </div>
        )}

        {/* Add Timesheet Modal */}
        {showAddTimesheet && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Add Timesheet</h2>
                <button onClick={() => setShowAddTimesheet(false)}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guard</label>
                  <select
                    value={newTimesheet.guardId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Guard</option>
                    {guards.map(guard => (
                      <option key={guard.id} value={guard.id}>{guard.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site</label>
                  <select
                    value={newTimesheet.siteId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Site</option>
                    {sites.map(site => (
                      <option key={site.id} value={site.id}>{site.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clock In</label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockIn}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clock Out (Optional)</label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={addTimesheet}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Add Timesheet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Timesheet Modal */}
        {showEditTimesheet && editingTimesheet && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Edit Timesheet</h2>
                <button onClick={() => {
                  setShowEditTimesheet(false);
                  setEditingTimesheet(null);
                }}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Guard</label>
                  <input
                    type="text"
                    value={editingTimesheet.guardName}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Site</label>
                  <input
                    type="text"
                    value={editingTimesheet.siteName}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clock In</label>
                  <input
                    type="text"
                    value={new Date(editingTimesheet.clockIn).toLocaleString()}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Clock Out</label>
                  <input
                    type="datetime-local"
                    value={editingTimesheet.clockOut ? new Date(editingTimesheet.clockOut).toISOString().slice(0, 16) : ''}
                    onChange={(e) => setEditingTimesheet({
                      ...editingTimesheet,
                      clockOut: e.target.value ? new Date(e.target.value).toISOString() : null
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={updateTimesheet}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Update Timesheet
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Guard Modal */}
        {showAddGuard && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Add Guard</h2>
                <button onClick={() => setShowAddGuard(false)}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={newGuard.name}
                    onChange={(e) => setNewGuard({ name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter guard name"
                  />
                </div>
                <button
                  onClick={addGuard}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Add Guard
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Guard Modal */}
        {showEditGuard && editingGuard && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Edit Guard</h2>
                <button onClick={() => {
                  setShowEditGuard(false);
                  setEditingGuard(null);
                }}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={editingGuard.name}
                    onChange={(e) => setEditingGuard({ ...editingGuard, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={updateGuard}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Update Guard
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Site Modal */}
        {showAddSite && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Add Site</h2>
                <button onClick={() => setShowAddSite(false)}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={newSite.name}
                    onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter site name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={newSite.address}
                    onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter site address"
                  />
                </div>
                <button
                  onClick={addSite}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Add Site
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Site Modal */}
        {showEditSite && editingSite && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Edit Site</h2>
                <button onClick={() => {
                  setShowEditSite(false);
                  setEditingSite(null);
                }}>
                  <X size={24} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    type="text"
                    value={editingSite.name}
                    onChange={(e) => setEditingSite({ ...editingSite, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={editingSite.address}
                    onChange={(e) => setEditingSite({ ...editingSite, address: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={updateSite}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Update Site
                </button>
              </div>
            </div>
          </div>
        )}

        {/* QR Scanner Modal */}
        {showQRScanner && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">
                  {scanAction === 'clock-in' ? 'Clock In' : 'Clock Out'} - Scan QR Code
                </h2>
                <button onClick={() => setShowQRScanner(false)}>
                  <X size={24} />
                </button>
              </div>
              <div id="qr-reader" ref={qrReaderRef}></div>
            </div>
          </div>
        )}

        {/* QR Code Print Modal */}
        {showQRCode && selectedGuardForQR && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">QR Code - {selectedGuardForQR.name}</h2>
                <button onClick={() => {
                  setShowQRCode(false);
                  setSelectedGuardForQR(null);
                }}>
                  <X size={24} />
                </button>
              </div>
              <div className="text-center">
                <img
                  src={generateQRCodeURL(selectedGuardForQR.qrCode)}
                  alt={`QR Code for ${selectedGuardForQR.name}`}
                  className="mx-auto mb-4"
                />
                <p className="text-sm text-gray-600 mb-4">QR Code: {selectedGuardForQR.qrCode}</p>
                <button
                  onClick={() => {
                    const img = new Image();
                    img.src = generateQRCodeURL(selectedGuardForQR.qrCode);
                    const printWindow = window.open('', '_blank');
                    if (printWindow) {
                      printWindow.document.write(`
                        <html>
                          <head><title>QR Code - ${selectedGuardForQR.name}</title></head>
                          <body style="text-align:center;padding:20px;">
                            <h2>${selectedGuardForQR.name}</h2>
                            <img src="${img.src}" style="max-width:100%;" />
                            <p>QR Code: ${selectedGuardForQR.qrCode}</p>
                          </body>
                        </html>
                      `);
                      printWindow.document.close();
                      printWindow.print();
                    }
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Print QR Code
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TimesheetSystem;
