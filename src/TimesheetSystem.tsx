import { useState, useRef, useEffect } from "react";
import { Clock, CheckCircle, XCircle, QrCode, Camera, MapPin, Search, User, Building2, Printer, Loader2, AlertCircle } from "lucide-react";
import { Html5QrcodeScanner } from "html5-qrcode";

type ScanAction = "clock_in" | "clock_out" | null;
type TimesheetStatus = "approved" | "pending" | "rejected";

interface Timesheet {
  id: number;
  guardId: number;
  guardName: string;
  clockIn: string;
  clockOut: string | null;
  siteId: number;
  siteName: string;
  hours: number;
  status: TimesheetStatus;
  location?: string;
}

interface Guard {
  id: number;
  name: string;
  employeeCode: string;
  qrCode: string;
  status: "active" | "inactive";
}

interface Site {
  id: number;
  name: string;
  address: string;
}

export default function TimesheetSystem() {
  const [view, setView] = useState<"scan" | "timesheets" | "guards" | "sites">("scan");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{ action: ScanAction; message: string; time: string } | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [siteId, setSiteId] = useState<number | null>(null);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const qrCodeRegionId = "qr-reader";

  const [timesheetsList, setTimesheetsList] = useState<Timesheet[]>([
    { id: 1, guardId: 1, guardName: "John Doe", clockIn: new Date().toISOString().replace('T', ' ').substring(0, 19), clockOut: new Date(Date.now() + 8*60*60*1000).toISOString().replace('T', ' ').substring(0, 19), siteId: 1, siteName: "Site A - Main Gate", hours: 8, status: "approved" },
    { id: 2, guardId: 2, guardName: "Jane Smith", clockIn: new Date().toISOString().replace('T', ' ').substring(0, 19), clockOut: null, siteId: 2, siteName: "Site B - North Gate", hours: 0, status: "pending" },
    { id: 3, guardId: 3, guardName: "Mike Johnson", clockIn: new Date(Date.now() - 8*60*60*1000).toISOString().replace('T', ' ').substring(0, 19), clockOut: new Date().toISOString().replace('T', ' ').substring(0, 19), siteId: 1, siteName: "Site A - Main Gate", hours: 8, status: "approved" },
  ]);

  const [guardsList] = useState<Guard[]>([
    { id: 1, name: "John Doe", employeeCode: "BE-SEC-0001", qrCode: "BE-SEC-0001", status: "active" },
    { id: 2, name: "Jane Smith", employeeCode: "BE-SEC-0002", qrCode: "BE-SEC-0002", status: "active" },
    { id: 3, name: "Mike Johnson", employeeCode: "BE-SEC-0003", qrCode: "BE-SEC-0003", status: "active" },
  ]);

  const [sitesList] = useState<Site[]>([
    { id: 1, name: "Site A - Main Gate", address: "123 Main Street, Lae" },
    { id: 2, name: "Site B - North Gate", address: "456 North Avenue, Lae" },
    { id: 3, name: "Site C - Warehouse", address: "789 Industrial Road, Lae" },
  ]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [guardSearchQuery, setGuardSearchQuery] = useState("");

  const lightCardBg = "#ffffff";
  const lightBorder = "#e0e0e0";
  const lightText = "#1a1a1a";
  const lightTextSecondary = "#666666";
  const lightBg = "#f8f9fa";

  const findGuardByQRCode = (qrCodeValue: string): Guard | null => {
    return guardsList.find(g => g.qrCode.toUpperCase() === qrCodeValue.toUpperCase() || g.employeeCode.toUpperCase() === qrCodeValue.toUpperCase()) || null;
  };

  const isGuardClockedIn = (guardId: number): Timesheet | null => {
    const today = new Date().toDateString();
    return timesheetsList.find(ts => {
      const clockInDate = new Date(ts.clockIn).toDateString();
      return ts.guardId === guardId && clockInDate === today && !ts.clockOut;
    }) || null;
  };

  const calculateHours = (clockIn: string, clockOut: string): number => {
    const start = new Date(clockIn).getTime();
    const end = new Date(clockOut).getTime();
    const hours = (end - start) / (1000 * 60 * 60);
    return Math.round(hours * 100) / 100;
  };

  const handleScan = async (scannedQRCode?: string) => {
    const qrCodeToProcess = scannedQRCode || qrCode.trim();
    if (!qrCodeToProcess) {
      setScannerError("Please enter or scan a QR code");
      return;
    }
    if (!siteId) {
      setScannerError("Please select a site");
      return;
    }
    if (isProcessingScan) return;

    setIsProcessingScan(true);
    setScannerError(null);

    try {
      const guard = findGuardByQRCode(qrCodeToProcess);
      if (!guard) {
        setScannerError("Guard not found. Please check the QR code or employee code.");
        setIsProcessingScan(false);
        return;
      }
      if (guard.status !== "active") {
        setScannerError("Guard account is not active.");
        setIsProcessingScan(false);
        return;
      }

      const selectedSite = sitesList.find(s => s.id === siteId);
      if (!selectedSite) {
        setScannerError("Selected site not found.");
        setIsProcessingScan(false);
        return;
      }

      const openTimesheet = isGuardClockedIn(guard.id);
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

      if (openTimesheet) {
        const hours = calculateHours(openTimesheet.clockIn, now);
        setTimesheetsList(prev => prev.map(ts =>
          ts.id === openTimesheet.id
            ? { ...ts, clockOut: now, hours: hours, status: "pending" as TimesheetStatus }
            : ts
        ));
        setScanResult({
          action: "clock_out",
          message: `Successfully clocked out from ${selectedSite.name}. Worked ${hours} hours.`,
          time: now,
        });
      } else {
        const newTimesheetEntry: Timesheet = {
          id: Math.max(...timesheetsList.map(ts => ts.id), 0) + 1,
          guardId: guard.id,
          guardName: guard.name,
          clockIn: now,
          clockOut: null,
          siteId: selectedSite.id,
          siteName: selectedSite.name,
          hours: 0,
          status: "pending",
          location: selectedSite.address,
        };
        setTimesheetsList(prev => [...prev, newTimesheetEntry]);
        setScanResult({
          action: "clock_in",
          message: `Successfully clocked in at ${selectedSite.name}`,
          time: now,
        });
      }

      setQrCode("");
      setTimeout(() => setScanResult(null), 5000);
    } catch (error) {
      setScannerError("Error processing scan. Please try again.");
      console.error("Scan error:", error);
    } finally {
      setIsProcessingScan(false);
    }
  };

  const startCamera = async () => {
    try {
      const element = document.getElementById(qrCodeRegionId);
      if (!element) {
        setScannerError("QR scanner element not found. Please refresh the page.");
        return;
      }

      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (clearError) {
          console.warn("Error clearing previous scanner:", clearError);
        }
      }

      setScannerError(null);
      setScanning(true);

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
        disableFlip: false,
      };

      const onScanSuccess = (decodedText: string) => {
        stopCamera();
        handleScan(decodedText);
      };

      const onScanFailure = (error: string) => {
        if (error && !error.includes("NotFoundException") && !error.includes("No QR code found")) {
          console.debug("Scan error (non-critical):", error);
        }
      };

      scannerRef.current = new Html5QrcodeScanner(qrCodeRegionId, config, false);
      const renderPromise = Promise.resolve(scannerRef.current.render(onScanSuccess, onScanFailure));
      
      renderPromise.catch(() => {
        setScannerError(`Unable to access camera. Please use manual QR code entry.`);
        setScanning(false);
        if (scannerRef.current) {
          try {
            scannerRef.current.clear();
          } catch {}
          scannerRef.current = null;
        }
      });
    } catch (error: any) {
      setScannerError("Camera access denied or not available. Please use manual QR code entry.");
      setScanning(false);
    }
  };

  const stopCamera = () => {
    if (scannerRef.current) {
      try {
        scannerRef.current.clear();
        scannerRef.current = null;
      } catch (error) {
        console.error("Error stopping camera:", error);
      }
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  useEffect(() => {
    if (view !== "scan") stopCamera();
  }, [view]);

  const calculateStats = () => {
    const today = new Date().toDateString();
    const todayTimesheets = timesheetsList.filter(ts => new Date(ts.clockIn).toDateString() === today);
    const totalHours = todayTimesheets.reduce((sum, ts) => sum + (ts.hours || 0), 0);
    const activeGuards = guardsList.filter(g => g.status === "active").length;
    const pendingApproval = timesheetsList.filter(ts => ts.status === "pending").length;
    return { totalHours, activeGuards, pendingApproval };
  };

  const stats = calculateStats();

  const filteredTimesheets = timesheetsList.filter((ts) => {
    const matchesSearch = searchQuery === "" || 
      ts.guardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ts.siteName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || ts.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const filteredGuards = guardsList.filter(guard =>
    guard.name.toLowerCase().includes(guardSearchQuery.toLowerCase()) ||
    guard.employeeCode.toLowerCase().includes(guardSearchQuery.toLowerCase())
  );

  const handleApproveTimesheet = (id: number) => {
    setTimesheetsList(prev => prev.map(ts => ts.id === id ? { ...ts, status: "approved" as TimesheetStatus } : ts));
    alert("Timesheet approved!");
  };

  const handleRejectTimesheet = (id: number) => {
    setTimesheetsList(prev => prev.map(ts => ts.id === id ? { ...ts, status: "rejected" as TimesheetStatus } : ts));
    alert("Timesheet rejected.");
  };

  const handlePrintQR = (guard: Guard) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print QR codes.");
      return;
    }
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(guard.qrCode)}`;
    printWindow.document.write(`
      <html>
        <head><title>QR Code - ${guard.name}</title>
        <style>body{font-family:Arial;text-align:center;padding:40px}.qr-container{margin:20px auto;padding:30px;border:3px solid #000;display:inline-block;max-width:400px}.qr-image{width:300px;height:300px;margin:20px auto;border:2px solid #000}</style>
        </head>
        <body>
          <div class="qr-container">
            <h2>${guard.name}</h2>
            <h3>${guard.employeeCode}</h3>
            <div class="qr-image"><img src="${qrCodeUrl}" alt="QR Code" style="width:100%;height:100%"/></div>
            <p>Code: ${guard.qrCode}</p>
            <p><strong>BLEK EYES SECURITY SERVICE</strong></p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  return (
    <div style={{ color: lightText }}>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">QR-Code Timesheet System</h1>
        <p className="text-base" style={{ color: lightTextSecondary }}>Clock in/out using QR code scanning or manual entry</p>
      </div>

      <div className="flex gap-2 mb-6 border-b overflow-x-auto" style={{ borderColor: lightBorder }}>
        {[
          { id: "scan" as const, label: "QR Scanner", icon: QrCode },
          { id: "timesheets" as const, label: "Timesheets", icon: Clock },
          { id: "guards" as const, label: "Guards", icon: User },
          { id: "sites" as const, label: "Sites", icon: Building2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = view === tab.id;
          return (
            <button key={tab.id} onClick={() => setView(tab.id)} className="flex items-center gap-2 px-4 py-2 font-medium transition-all whitespace-nowrap" style={{ color: isActive ? "var(--accent)" : lightTextSecondary, borderBottom: isActive ? `2px solid var(--accent)` : "2px solid transparent" }}>
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {view === "scan" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Total Hours Today</p>
              <p className="text-3xl font-bold">{stats.totalHours}</p>
            </div>
            <div className="p-4 rounded-lg border" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Active Guards</p>
              <p className="text-3xl font-bold" style={{ color: "#10b981" }}>{stats.activeGuards}</p>
            </div>
            <div className="p-4 rounded-lg border" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Pending Approval</p>
              <p className="text-3xl font-bold" style={{ color: "#f59e0b" }}>{stats.pendingApproval}</p>
            </div>
            <div className="p-4 rounded-lg border" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Total Sites</p>
              <p className="text-3xl font-bold">{sitesList.length}</p>
            </div>
          </div>

          <div className="rounded-xl border shadow-md p-6" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <h2 className="text-xl font-bold mb-4">QR Code Scanner</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2">Select Site</label>
              <select value={siteId || ""} onChange={(e) => setSiteId(Number(e.target.value))} className="w-full px-4 py-2 rounded-lg border text-sm" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
                <option value="">Select a site...</option>
                {sitesList.map((site) => (
                  <option key={site.id} value={site.id}>{site.name}</option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              {!scanning ? (
                <div className="border-2 border-dashed rounded-lg p-8 text-center" style={{ borderColor: lightBorder }}>
                  <QrCode size={48} style={{ color: lightTextSecondary, margin: "0 auto 16px" }} />
                  <p className="text-sm mb-4" style={{ color: lightTextSecondary }}>Use camera to scan QR code or enter manually</p>
                  <button onClick={startCamera} disabled={isProcessingScan} className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold mx-auto disabled:opacity-50" style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}>
                    {isProcessingScan ? <><Loader2 size={18} className="animate-spin" />Processing...</> : <><Camera size={18} />Start Camera</>}
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div id={qrCodeRegionId} className="w-full rounded-lg overflow-hidden border" style={{ borderColor: lightBorder }}></div>
                  <button onClick={stopCamera} className="mt-2 px-4 py-2 rounded-lg font-semibold" style={{ backgroundColor: "#ef4444", color: "#ffffff" }}>Stop Camera</button>
                </div>
              )}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2">Or Enter QR Code Manually</label>
              <div className="flex gap-2">
                <input type="text" value={qrCode} onChange={(e) => { setQrCode(e.target.value); setScannerError(null); }} placeholder="Enter employee code (e.g., BE-SEC-0001)" className="flex-1 px-4 py-2 rounded-lg border text-sm" style={{ backgroundColor: lightBg, borderColor: lightBorder }} onKeyPress={(e) => e.key === "Enter" && !isProcessingScan && handleScan()} disabled={isProcessingScan} />
                <button onClick={() => handleScan()} disabled={isProcessingScan} className="px-6 py-2 rounded-lg font-semibold disabled:opacity-50 flex items-center gap-2" style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}>
                  {isProcessingScan ? <><Loader2 size={18} className="animate-spin" />Processing...</> : "Scan"}
                </button>
              </div>
            </div>

            {scannerError && (
              <div className="mb-4 p-3 rounded-lg border flex items-center gap-2" style={{ backgroundColor: "#ef444415", borderColor: "#ef4444" }}>
                <AlertCircle size={18} style={{ color: "#ef4444" }} />
                <p className="text-sm" style={{ color: "#ef4444" }}>{scannerError}</p>
              </div>
            )}

            {scanResult && (
              <div className="p-4 rounded-lg border" style={{ backgroundColor: scanResult.action === "clock_in" ? "#10b98115" : "#3b82f615", borderColor: scanResult.action === "clock_in" ? "#10b981" : "#3b82f6" }}>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle size={20} style={{ color: scanResult.action === "clock_in" ? "#10b981" : "#3b82f6" }} />
                  <p className="font-semibold">{scanResult.action === "clock_in" ? "Clocked In" : "Clocked Out"}</p>
                </div>
                <p className="text-sm" style={{ color: lightTextSecondary }}>{scanResult.message}</p>
                <p className="text-xs mt-1" style={{ color: lightTextSecondary }}>Time: {new Date(scanResult.time).toLocaleString()}</p>
              </div>
            )}

            <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: lightBg }}>
              <h3 className="text-sm font-semibold mb-2">How it works:</h3>
              <ol className="text-sm space-y-1 list-decimal list-inside" style={{ color: lightTextSecondary }}>
                <li>Select the site location</li>
                <li>Scan your QR code ID card or enter employee code manually</li>
                <li>System automatically determines clock in or clock out</li>
                <li>Your timesheet is recorded in real-time</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {view === "timesheets" && (
        <div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <div className="relative flex-1 max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
              <input type="text" placeholder="Search timesheets..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }} />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 rounded-lg border text-sm" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <option value="all">All Status</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="border rounded-lg overflow-hidden" style={{ borderColor: lightBorder }}>
            <table className="w-full">
              <thead style={{ backgroundColor: lightBg }}>
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Guard</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Site</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Clock In</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Clock Out</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Hours</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTimesheets.map((ts) => (
                  <tr key={ts.id} className="border-t" style={{ borderColor: lightBorder }}>
                    <td className="px-4 py-3 text-sm font-medium">{ts.guardName}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{ts.siteName}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{new Date(ts.clockIn).toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{ts.clockOut ? new Date(ts.clockOut).toLocaleString() : "—"}</td>
                    <td className="px-4 py-3 text-sm font-semibold">{ts.hours > 0 ? `${ts.hours} hrs` : "—"}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: ts.status === "approved" ? "#10b98115" : ts.status === "pending" ? "#f59e0b15" : "#ef444415", color: ts.status === "approved" ? "#10b981" : ts.status === "pending" ? "#f59e0b" : "#ef4444" }}>
                        {ts.status.charAt(0).toUpperCase() + ts.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {ts.status === "pending" && (
                          <>
                            <button onClick={() => handleApproveTimesheet(ts.id)} className="text-sm font-medium" style={{ color: "#10b981" }} title="Approve">
                              <CheckCircle size={16} />
                            </button>
                            <button onClick={() => handleRejectTimesheet(ts.id)} className="text-sm font-medium" style={{ color: "#ef4444" }} title="Reject">
                              <XCircle size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === "guards" && (
        <div>
          <div className="mb-4">
            <div className="relative max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
              <input type="text" placeholder="Search guards..." value={guardSearchQuery} onChange={(e) => setGuardSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }} />
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden" style={{ borderColor: lightBorder }}>
            <table className="w-full">
              <thead style={{ backgroundColor: lightBg }}>
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Employee Code</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">QR Code</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuards.map((guard) => {
                  const isClockedIn = isGuardClockedIn(guard.id);
                  return (
                    <tr key={guard.id} className="border-t" style={{ borderColor: lightBorder }}>
                      <td className="px-4 py-3 text-sm font-medium">
                        {guard.name}
                        {isClockedIn && <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: "#3b82f615", color: "#3b82f6" }}>Clocked In</span>}
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{guard.employeeCode}</td>
                      <td className="px-4 py-3 text-sm font-mono" style={{ color: lightTextSecondary }}>{guard.qrCode}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: guard.status === "active" ? "#10b98115" : "#6b728015", color: guard.status === "active" ? "#10b981" : "#6b7280" }}>
                          {guard.status.charAt(0).toUpperCase() + guard.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => handlePrintQR(guard)} className="text-sm font-medium" style={{ color: "var(--accent)" }} title="Print QR Code">
                          <Printer size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === "sites" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sitesList.map((site) => (
            <div key={site.id} className="p-4 border rounded-lg hover:shadow-md transition-shadow" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-semibold flex-1">{site.name}</h3>
                <MapPin size={18} style={{ color: lightTextSecondary }} />
              </div>
              <p className="text-sm" style={{ color: lightTextSecondary }}>{site.address}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
