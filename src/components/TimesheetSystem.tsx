import { useState, useRef, useEffect } from "react";
import { Clock, CheckCircle, XCircle, Calendar, QrCode, Camera, MapPin, Download, Search, Filter, User, Building2, Plus, Edit, Trash2, Eye, Printer, Loader2, AlertCircle } from "lucide-react";
import { Html5Qrcode, Html5QrcodeScanner } from "html5-qrcode";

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
  const [view, setView] = useState<"scanner" | "timesheets" | "guards" | "sites">("scanner");
  const [scanAction, setScanAction] = useState<ScanAction>(null);
  const [scanResult, setScanResult] = useState<string>("");
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  
  const [timesheetsList, setTimesheetsList] = useState<Timesheet[]>([
    {
      id: 1,
      guardId: 1,
      guardName: "John Doe",
      clockIn: "2024-01-15T08:00:00",
      clockOut: "2024-01-15T17:00:00",
      siteId: 1,
      siteName: "Main Office",
      hours: 9,
      status: "approved",
      location: "Building A"
    },
    {
      id: 2,
      guardId: 2,
      guardName: "Jane Smith",
      clockIn: "2024-01-15T09:00:00",
      clockOut: null,
      siteId: 2,
      siteName: "Warehouse",
      hours: 0,
      status: "pending",
      location: "Building B"
    }
  ]);
  
  const [guardsList, setGuardsList] = useState<Guard[]>([
    {
      id: 1,
      name: "John Doe",
      employeeCode: "GD001",
      qrCode: "GUARD_GD001",
      status: "active"
    },
    {
      id: 2,
      name: "Jane Smith",
      employeeCode: "GD002",
      qrCode: "GUARD_GD002",
      status: "active"
    },
    {
      id: 3,
      name: "Bob Johnson",
      employeeCode: "GD003",
      qrCode: "GUARD_GD003",
      status: "inactive"
    }
  ]);
  
  const [sitesList, setSitesList] = useState<Site[]>([
    { id: 1, name: "Main Office", address: "123 Main St, City, State 12345" },
    { id: 2, name: "Warehouse", address: "456 Industrial Ave, City, State 12345" },
    { id: 3, name: "Retail Store", address: "789 Commerce Blvd, City, State 12345" }
  ]);
  
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<TimesheetStatus | "all">("all");
  const [selectedTimesheet, setSelectedTimesheet] = useState<Timesheet | null>(null);
  const [showTimesheetModal, setShowTimesheetModal] = useState<boolean>(false);
  const [showGuardModal, setShowGuardModal] = useState<boolean>(false);
  const [showSiteModal, setShowSiteModal] = useState<boolean>(false);
  const [editingGuard, setEditingGuard] = useState<Guard | null>(null);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [editingTimesheet, setEditingTimesheet] = useState<Timesheet | null>(null);
  
  const [newGuard, setNewGuard] = useState({ name: "", employeeCode: "", status: "active" as "active" | "inactive" });
  const [newSite, setNewSite] = useState({ name: "", address: "" });
  const [newTimesheet, setNewTimesheet] = useState({
    guardId: 0,
    siteId: 0,
    clockIn: "",
    clockOut: "",
    location: ""
  });
  
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerElementRef = useRef<HTMLDivElement>(null);

  const findGuardByQRCode = (qrCode: string): Guard | undefined => {
    return guardsList.find(guard => guard.qrCode === qrCode && guard.status === "active");
  };

  const isGuardClockedIn = (guardId: number): boolean => {
    return timesheetsList.some(
      timesheet => timesheet.guardId === guardId && timesheet.clockOut === null && timesheet.status !== "rejected"
    );
  };

  const calculateHours = (clockIn: string, clockOut: string | null): number => {
    if (!clockOut) return 0;
    const start = new Date(clockIn).getTime();
    const end = new Date(clockOut).getTime();
    return Math.round((end - start) / (1000 * 60 * 60) * 100) / 100;
  };

  const handleScan = async (decodedText: string) => {
    if (isProcessing) return;
    
    setIsProcessing(true);
    setError("");
    setSuccess("");
    
    try {
      const guard = findGuardByQRCode(decodedText);
      if (!guard) {
        setError("Guard not found or inactive");
        setIsProcessing(false);
        return;
      }
      
      const clockedIn = isGuardClockedIn(guard.id);
      
      if (scanAction === "clock_in") {
        if (clockedIn) {
          setError("Guard is already clocked in");
          setIsProcessing(false);
          return;
        }
        
        const newTimesheet: Timesheet = {
          id: Date.now(),
          guardId: guard.id,
          guardName: guard.name,
          clockIn: new Date().toISOString(),
          clockOut: null,
          siteId: 0,
          siteName: "TBD",
          hours: 0,
          status: "pending"
        };
        
        setTimesheetsList([...timesheetsList, newTimesheet]);
        setSuccess(`Clocked in: ${guard.name} at ${new Date().toLocaleString()}`);
        setScanAction(null);
      } else if (scanAction === "clock_out") {
        if (!clockedIn) {
          setError("Guard is not clocked in");
          setIsProcessing(false);
          return;
        }
        
        const activeTimesheet = timesheetsList.find(
          t => t.guardId === guard.id && t.clockOut === null && t.status !== "rejected"
        );
        
        if (activeTimesheet) {
          const clockOutTime = new Date().toISOString();
          const hours = calculateHours(activeTimesheet.clockIn, clockOutTime);
          
          const updatedTimesheet: Timesheet = {
            ...activeTimesheet,
            clockOut: clockOutTime,
            hours: hours
          };
          
          setTimesheetsList(timesheetsList.map(t => t.id === activeTimesheet.id ? updatedTimesheet : t));
          setSuccess(`Clocked out: ${guard.name} at ${new Date().toLocaleString()} (${hours} hours)`);
          setScanAction(null);
        }
      }
    } catch (err) {
      setError("Error processing scan: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setIsProcessing(false);
    }
  };

  const startCamera = async () => {
    if (!scannerElementRef.current) return;
    
    try {
      if (!window.isSecureContext) {
        setError("Camera access requires HTTPS or localhost");
        return;
      }
      
      const scanner = new Html5Qrcode(scannerElementRef.current.id);
      scannerRef.current = scanner;
      
      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          handleScan(decodedText);
        },
        (errorMessage) => {
          // Ignore scanning errors
        }
      );
      
      setIsScanning(true);
      setError("");
    } catch (err) {
      setError("Failed to start camera: " + (err instanceof Error ? err.message : "Unknown error"));
      setIsScanning(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (err) {
        // Ignore stop errors
      }
      scannerRef.current = null;
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const calculateStats = () => {
    const total = timesheetsList.length;
    const approved = timesheetsList.filter(t => t.status === "approved").length;
    const pending = timesheetsList.filter(t => t.status === "pending").length;
    const rejected = timesheetsList.filter(t => t.status === "rejected").length;
    return { total, approved, pending, rejected };
  };

  const handleExportTimesheets = () => {
    const csv = [
      ["ID", "Guard Name", "Clock In", "Clock Out", "Site", "Hours", "Status", "Location"].join(","),
      ...timesheetsList.map(t => [
        t.id,
        t.guardName,
        t.clockIn,
        t.clockOut || "",
        t.siteName,
        t.hours,
        t.status,
        t.location || ""
      ].join(","))
    ].join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timesheets_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApproveTimesheet = (id: number) => {
    setTimesheetsList(timesheetsList.map(t => t.id === id ? { ...t, status: "approved" } : t));
    setSuccess("Timesheet approved");
  };

  const handleRejectTimesheet = (id: number) => {
    setTimesheetsList(timesheetsList.map(t => t.id === id ? { ...t, status: "rejected" } : t));
    setSuccess("Timesheet rejected");
  };

  const handleAddGuard = () => {
    if (!newGuard.name || !newGuard.employeeCode) {
      setError("Please fill in all required fields");
      return;
    }
    
    const guard: Guard = {
      id: Date.now(),
      name: newGuard.name,
      employeeCode: newGuard.employeeCode,
      qrCode: `GUARD_${newGuard.employeeCode}`,
      status: newGuard.status
    };
    
    setGuardsList([...guardsList, guard]);
    setNewGuard({ name: "", employeeCode: "", status: "active" });
    setShowGuardModal(false);
    setSuccess("Guard added successfully");
  };

  const handleEditGuard = (guard: Guard) => {
    setEditingGuard(guard);
    setNewGuard({ name: guard.name, employeeCode: guard.employeeCode, status: guard.status });
    setShowGuardModal(true);
  };

  const handleUpdateGuard = () => {
    if (!editingGuard || !newGuard.name || !newGuard.employeeCode) {
      setError("Please fill in all required fields");
      return;
    }
    
    setGuardsList(guardsList.map(g => 
      g.id === editingGuard.id 
        ? { ...g, name: newGuard.name, employeeCode: newGuard.employeeCode, status: newGuard.status, qrCode: `GUARD_${newGuard.employeeCode}` }
        : g
    ));
    
    setEditingGuard(null);
    setNewGuard({ name: "", employeeCode: "", status: "active" });
    setShowGuardModal(false);
    setSuccess("Guard updated successfully");
  };

  const handleDeleteGuard = (id: number) => {
    if (window.confirm("Are you sure you want to delete this guard?")) {
      setGuardsList(guardsList.filter(g => g.id !== id));
      setSuccess("Guard deleted successfully");
    }
  };

  const handleAddSite = () => {
    if (!newSite.name || !newSite.address) {
      setError("Please fill in all required fields");
      return;
    }
    
    const site: Site = {
      id: Date.now(),
      name: newSite.name,
      address: newSite.address
    };
    
    setSitesList([...sitesList, site]);
    setNewSite({ name: "", address: "" });
    setShowSiteModal(false);
    setSuccess("Site added successfully");
  };

  const handleEditSite = (site: Site) => {
    setEditingSite(site);
    setNewSite({ name: site.name, address: site.address });
    setShowSiteModal(true);
  };

  const handleUpdateSite = () => {
    if (!editingSite || !newSite.name || !newSite.address) {
      setError("Please fill in all required fields");
      return;
    }
    
    setSitesList(sitesList.map(s => 
      s.id === editingSite.id 
        ? { ...s, name: newSite.name, address: newSite.address }
        : s
    ));
    
    setEditingSite(null);
    setNewSite({ name: "", address: "" });
    setShowSiteModal(false);
    setSuccess("Site updated successfully");
  };

  const handleDeleteSite = (id: number) => {
    if (window.confirm("Are you sure you want to delete this site?")) {
      setSitesList(sitesList.filter(s => s.id !== id));
      setSuccess("Site deleted successfully");
    }
  };

  const handleAddTimesheet = () => {
    if (!newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.clockIn) {
      setError("Please fill in all required fields");
      return;
    }
    
    const guard = guardsList.find(g => g.id === newTimesheet.guardId);
    const site = sitesList.find(s => s.id === newTimesheet.siteId);
    
    if (!guard || !site) {
      setError("Invalid guard or site selected");
      return;
    }
    
    const hours = newTimesheet.clockOut 
      ? calculateHours(newTimesheet.clockIn, newTimesheet.clockOut)
      : 0;
    
    const timesheet: Timesheet = {
      id: Date.now(),
      guardId: newTimesheet.guardId,
      guardName: guard.name,
      clockIn: newTimesheet.clockIn,
      clockOut: newTimesheet.clockOut || null,
      siteId: newTimesheet.siteId,
      siteName: site.name,
      hours: hours,
      status: "pending",
      location: newTimesheet.location || undefined
    };
    
    setTimesheetsList([...timesheetsList, timesheet]);
    setNewTimesheet({ guardId: 0, siteId: 0, clockIn: "", clockOut: "", location: "" });
    setShowTimesheetModal(false);
    setSuccess("Timesheet added successfully");
  };

  const handleEditTimesheet = (timesheet: Timesheet) => {
    setEditingTimesheet(timesheet);
    setNewTimesheet({
      guardId: timesheet.guardId,
      siteId: timesheet.siteId,
      clockIn: timesheet.clockIn,
      clockOut: timesheet.clockOut || "",
      location: timesheet.location || ""
    });
    setShowTimesheetModal(true);
  };

  const handleUpdateTimesheet = () => {
    if (!editingTimesheet || !newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.clockIn) {
      setError("Please fill in all required fields");
      return;
    }
    
    const guard = guardsList.find(g => g.id === newTimesheet.guardId);
    const site = sitesList.find(s => s.id === newTimesheet.siteId);
    
    if (!guard || !site) {
      setError("Invalid guard or site selected");
      return;
    }
    
    const hours = newTimesheet.clockOut 
      ? calculateHours(newTimesheet.clockIn, newTimesheet.clockOut)
      : 0;
    
    setTimesheetsList(timesheetsList.map(t => 
      t.id === editingTimesheet.id 
        ? {
            ...t,
            guardId: newTimesheet.guardId,
            guardName: guard.name,
            clockIn: newTimesheet.clockIn,
            clockOut: newTimesheet.clockOut || null,
            siteId: newTimesheet.siteId,
            siteName: site.name,
            hours: hours,
            location: newTimesheet.location || undefined
          }
        : t
    ));
    
    setEditingTimesheet(null);
    setNewTimesheet({ guardId: 0, siteId: 0, clockIn: "", clockOut: "", location: "" });
    setShowTimesheetModal(false);
    setSuccess("Timesheet updated successfully");
  };

  const handleDeleteTimesheet = (id: number) => {
    if (window.confirm("Are you sure you want to delete this timesheet?")) {
      setTimesheetsList(timesheetsList.filter(t => t.id !== id));
      setSuccess("Timesheet deleted successfully");
    }
  };

  const handlePrintQR = (guard: Guard) => {
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head><title>QR Code - ${guard.name}</title></head>
          <body style="text-align: center; padding: 20px; font-family: Arial, sans-serif;">
            <h2>${guard.name}</h2>
            <p>Employee Code: ${guard.employeeCode}</p>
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

  const filteredTimesheets = timesheetsList.filter(t => {
    const matchesSearch = searchQuery === "" || 
      t.guardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.siteName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const stats = calculateStats();

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#f5f5f5", padding: "20px" }}>
      <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
        <h1 style={{ marginBottom: "30px", color: "#333", fontSize: "32px", fontWeight: "bold" }}>
          QR-Code Timesheet System
        </h1>

        {/* Navigation Tabs */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "30px", borderBottom: "2px solid #e0e0e0" }}>
          <button
            onClick={() => { setView("scanner"); stopCamera(); }}
            style={{
              padding: "12px 24px",
              border: "none",
              backgroundColor: view === "scanner" ? "#4CAF50" : "#fff",
              color: view === "scanner" ? "#fff" : "#333",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: view === "scanner" ? "bold" : "normal",
              borderTopLeftRadius: "8px",
              borderTopRightRadius: "8px"
            }}
          >
            <QrCode size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
            Scanner
          </button>
          <button
            onClick={() => { setView("timesheets"); stopCamera(); }}
            style={{
              padding: "12px 24px",
              border: "none",
              backgroundColor: view === "timesheets" ? "#4CAF50" : "#fff",
              color: view === "timesheets" ? "#fff" : "#333",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: view === "timesheets" ? "bold" : "normal",
              borderTopLeftRadius: "8px",
              borderTopRightRadius: "8px"
            }}
          >
            <Calendar size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
            Timesheets
          </button>
          <button
            onClick={() => { setView("guards"); stopCamera(); }}
            style={{
              padding: "12px 24px",
              border: "none",
              backgroundColor: view === "guards" ? "#4CAF50" : "#fff",
              color: view === "guards" ? "#fff" : "#333",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: view === "guards" ? "bold" : "normal",
              borderTopLeftRadius: "8px",
              borderTopRightRadius: "8px"
            }}
          >
            <User size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
            Guards
          </button>
          <button
            onClick={() => { setView("sites"); stopCamera(); }}
            style={{
              padding: "12px 24px",
              border: "none",
              backgroundColor: view === "sites" ? "#4CAF50" : "#fff",
              color: view === "sites" ? "#fff" : "#333",
              cursor: "pointer",
              fontSize: "16px",
              fontWeight: view === "sites" ? "bold" : "normal",
              borderTopLeftRadius: "8px",
              borderTopRightRadius: "8px"
            }}
          >
            <Building2 size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
            Sites
          </button>
        </div>

        {/* Error/Success Messages */}
        {error && (
          <div style={{
            padding: "12px",
            backgroundColor: "#ffebee",
            color: "#c62828",
            borderRadius: "4px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <AlertCircle size={20} />
            {error}
          </div>
        )}
        {success && (
          <div style={{
            padding: "12px",
            backgroundColor: "#e8f5e9",
            color: "#2e7d32",
            borderRadius: "4px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <CheckCircle size={20} />
            {success}
          </div>
        )}

        {/* Scanner View */}
        {view === "scanner" && (
          <div style={{ backgroundColor: "#fff", padding: "30px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
            <h2 style={{ marginBottom: "20px", color: "#333" }}>QR Code Scanner</h2>
            
            <div style={{ marginBottom: "20px", display: "flex", gap: "10px" }}>
              <button
                onClick={() => {
                  if (scanAction === "clock_in") {
                    setScanAction(null);
                    stopCamera();
                  } else {
                    setScanAction("clock_in");
                    setError("");
                    setSuccess("");
                  }
                }}
                style={{
                  padding: "12px 24px",
                  backgroundColor: scanAction === "clock_in" ? "#4CAF50" : "#2196F3",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "16px",
                  fontWeight: "bold"
                }}
              >
                <Clock size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
                Clock In
              </button>
              <button
                onClick={() => {
                  if (scanAction === "clock_out") {
                    setScanAction(null);
                    stopCamera();
                  } else {
                    setScanAction("clock_out");
                    setError("");
                    setSuccess("");
                  }
                }}
                style={{
                  padding: "12px 24px",
                  backgroundColor: scanAction === "clock_out" ? "#f44336" : "#2196F3",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "16px",
                  fontWeight: "bold"
                }}
              >
                <Clock size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
                Clock Out
              </button>
            </div>

            {scanAction && (
              <div>
                <div style={{ marginBottom: "20px" }}>
                  {!isScanning ? (
                    <button
                      onClick={startCamera}
                      style={{
                        padding: "12px 24px",
                        backgroundColor: "#4CAF50",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontSize: "16px"
                      }}
                    >
                      <Camera size={18} style={{ display: "inline", marginRight: "8px", verticalAlign: "middle" }} />
                      Start Camera
                    </button>
                  ) : (
                    <button
                      onClick={stopCamera}
                      style={{
                        padding: "12px 24px",
                        backgroundColor: "#f44336",
                        color: "#fff",
                        border: "none",
                        borderRadius: "4px",
                        cursor: "pointer",
                        fontSize: "16px"
                      }}
                    >
                      Stop Camera
                    </button>
                  )}
                </div>

                <div
                  id="qr-reader"
                  ref={scannerElementRef}
                  style={{
                    width: "100%",
                    maxWidth: "500px",
                    margin: "0 auto",
                    display: isScanning ? "block" : "none"
                  }}
                />

                <div style={{ marginTop: "20px", padding: "20px", backgroundColor: "#f5f5f5", borderRadius: "4px" }}>
                  <label style={{ display: "block", marginBottom: "8px", fontWeight: "bold" }}>Or enter QR code manually:</label>
                  <input
                    type="text"
                    value={scanResult}
                    onChange={(e) => setScanResult(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && scanResult) {
                        handleScan(scanResult);
                        setScanResult("");
                      }
                    }}
                    placeholder="Enter QR code"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "16px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                  <button
                    onClick={() => {
                      if (scanResult) {
                        handleScan(scanResult);
                        setScanResult("");
                      }
                    }}
                    style={{
                      marginTop: "10px",
                      padding: "10px 20px",
                      backgroundColor: "#2196F3",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer"
                    }}
                  >
                    Submit
                  </button>
                </div>
              </div>
            )}

            {isProcessing && (
              <div style={{ textAlign: "center", padding: "20px" }}>
                <Loader2 size={24} style={{ animation: "spin 1s linear infinite", display: "inline-block" }} />
                <p>Processing...</p>
              </div>
            )}
          </div>
        )}

        {/* Timesheets View */}
        {view === "timesheets" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ color: "#333" }}>Timesheets</h2>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => {
                    setEditingTimesheet(null);
                    setNewTimesheet({ guardId: 0, siteId: 0, clockIn: "", clockOut: "", location: "" });
                    setShowTimesheetModal(true);
                  }}
                  style={{
                    padding: "10px 20px",
                    backgroundColor: "#4CAF50",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <Plus size={18} />
                  Add Timesheet
                </button>
                <button
                  onClick={handleExportTimesheets}
                  style={{
                    padding: "10px 20px",
                    backgroundColor: "#2196F3",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <Download size={18} />
                  Export CSV
                </button>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "15px", marginBottom: "20px" }}>
              <div style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                <div style={{ fontSize: "24px", fontWeight: "bold", color: "#333" }}>{stats.total}</div>
                <div style={{ color: "#666" }}>Total Timesheets</div>
              </div>
              <div style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                <div style={{ fontSize: "24px", fontWeight: "bold", color: "#4CAF50" }}>{stats.approved}</div>
                <div style={{ color: "#666" }}>Approved</div>
              </div>
              <div style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                <div style={{ fontSize: "24px", fontWeight: "bold", color: "#FF9800" }}>{stats.pending}</div>
                <div style={{ color: "#666" }}>Pending</div>
              </div>
              <div style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                <div style={{ fontSize: "24px", fontWeight: "bold", color: "#f44336" }}>{stats.rejected}</div>
                <div style={{ color: "#666" }}>Rejected</div>
              </div>
            </div>

            {/* Filters */}
            <div style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", marginBottom: "20px" }}>
              <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
                <div style={{ flex: "1", minWidth: "200px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <Search size={18} />
                    <label style={{ fontWeight: "bold" }}>Search</label>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by guard or site..."
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div style={{ flex: "1", minWidth: "200px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                    <Filter size={18} />
                    <label style={{ fontWeight: "bold" }}>Status</label>
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as TimesheetStatus | "all")}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  >
                    <option value="all">All</option>
                    <option value="approved">Approved</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Timesheet Table */}
            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f5f5f5" }}>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>ID</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Guard</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Clock In</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Clock Out</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Site</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Hours</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Status</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTimesheets.map((timesheet) => (
                    <tr key={timesheet.id} style={{ borderBottom: "1px solid #e0e0e0" }}>
                      <td style={{ padding: "12px" }}>{timesheet.id}</td>
                      <td style={{ padding: "12px" }}>{timesheet.guardName}</td>
                      <td style={{ padding: "12px" }}>{new Date(timesheet.clockIn).toLocaleString()}</td>
                      <td style={{ padding: "12px" }}>{timesheet.clockOut ? new Date(timesheet.clockOut).toLocaleString() : "-"}</td>
                      <td style={{ padding: "12px" }}>{timesheet.siteName}</td>
                      <td style={{ padding: "12px" }}>{timesheet.hours}h</td>
                      <td style={{ padding: "12px" }}>
                        <span style={{
                          padding: "4px 12px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "bold",
                          backgroundColor: timesheet.status === "approved" ? "#e8f5e9" : timesheet.status === "pending" ? "#fff3e0" : "#ffebee",
                          color: timesheet.status === "approved" ? "#2e7d32" : timesheet.status === "pending" ? "#e65100" : "#c62828"
                        }}>
                          {timesheet.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "12px" }}>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => {
                              setSelectedTimesheet(timesheet);
                            }}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#2196F3",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Eye size={14} />
                          </button>
                          {timesheet.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApproveTimesheet(timesheet.id)}
                                style={{
                                  padding: "6px 12px",
                                  backgroundColor: "#4CAF50",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer"
                                }}
                              >
                                <CheckCircle size={14} />
                              </button>
                              <button
                                onClick={() => handleRejectTimesheet(timesheet.id)}
                                style={{
                                  padding: "6px 12px",
                                  backgroundColor: "#f44336",
                                  color: "#fff",
                                  border: "none",
                                  borderRadius: "4px",
                                  cursor: "pointer"
                                }}
                              >
                                <XCircle size={14} />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleEditTimesheet(timesheet)}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#FF9800",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteTimesheet(timesheet.id)}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#f44336",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredTimesheets.length === 0 && (
                <div style={{ padding: "40px", textAlign: "center", color: "#666" }}>
                  No timesheets found
                </div>
              )}
            </div>
          </div>
        )}

        {/* Guards View */}
        {view === "guards" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ color: "#333" }}>Guards</h2>
              <button
                onClick={() => {
                  setEditingGuard(null);
                  setNewGuard({ name: "", employeeCode: "", status: "active" });
                  setShowGuardModal(true);
                }}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#4CAF50",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <Plus size={18} />
                Add Guard
              </button>
            </div>

            <div style={{ backgroundColor: "#fff", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#f5f5f5" }}>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>ID</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Name</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Employee Code</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>QR Code</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Status</th>
                    <th style={{ padding: "12px", textAlign: "left", borderBottom: "2px solid #e0e0e0" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {guardsList.map((guard) => (
                    <tr key={guard.id} style={{ borderBottom: "1px solid #e0e0e0" }}>
                      <td style={{ padding: "12px" }}>{guard.id}</td>
                      <td style={{ padding: "12px" }}>{guard.name}</td>
                      <td style={{ padding: "12px" }}>{guard.employeeCode}</td>
                      <td style={{ padding: "12px" }}>{guard.qrCode}</td>
                      <td style={{ padding: "12px" }}>
                        <span style={{
                          padding: "4px 12px",
                          borderRadius: "12px",
                          fontSize: "12px",
                          fontWeight: "bold",
                          backgroundColor: guard.status === "active" ? "#e8f5e9" : "#ffebee",
                          color: guard.status === "active" ? "#2e7d32" : "#c62828"
                        }}>
                          {guard.status.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "12px" }}>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => handlePrintQR(guard)}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#2196F3",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Printer size={14} />
                          </button>
                          <button
                            onClick={() => handleEditGuard(guard)}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#FF9800",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteGuard(guard.id)}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "#f44336",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              cursor: "pointer"
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Sites View */}
        {view === "sites" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <h2 style={{ color: "#333" }}>Sites</h2>
              <button
                onClick={() => {
                  setEditingSite(null);
                  setNewSite({ name: "", address: "" });
                  setShowSiteModal(true);
                }}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#4CAF50",
                  color: "#fff",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px"
                }}
              >
                <Plus size={18} />
                Add Site
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "20px" }}>
              {sitesList.map((site) => (
                <div key={site.id} style={{ backgroundColor: "#fff", padding: "20px", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "10px" }}>
                    <h3 style={{ color: "#333", margin: 0 }}>{site.name}</h3>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => handleEditSite(site)}
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#FF9800",
                          color: "#fff",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer"
                        }}
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteSite(site.id)}
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#f44336",
                          color: "#fff",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer"
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ color: "#666", display: "flex", alignItems: "start", gap: "8px" }}>
                    <MapPin size={16} style={{ marginTop: "2px", flexShrink: 0 }} />
                    <span>{site.address}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timesheet Modal */}
        {showTimesheetModal && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: "#fff",
              padding: "30px",
              borderRadius: "8px",
              maxWidth: "500px",
              width: "90%",
              maxHeight: "90vh",
              overflow: "auto"
            }}>
              <h2 style={{ marginBottom: "20px" }}>{editingTimesheet ? "Edit Timesheet" : "Add Timesheet"}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Guard *</label>
                  <select
                    value={newTimesheet.guardId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: parseInt(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  >
                    <option value={0}>Select Guard</option>
                    {guardsList.map(guard => (
                      <option key={guard.id} value={guard.id}>{guard.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Site *</label>
                  <select
                    value={newTimesheet.siteId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: parseInt(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  >
                    <option value={0}>Select Site</option>
                    {sitesList.map(site => (
                      <option key={site.id} value={site.id}>{site.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Clock In *</label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockIn}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Clock Out</label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Location</label>
                  <input
                    type="text"
                    value={newTimesheet.location}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, location: e.target.value })}
                    placeholder="Optional location"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                  <button
                    onClick={editingTimesheet ? handleUpdateTimesheet : handleAddTimesheet}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#4CAF50",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px",
                      fontWeight: "bold"
                    }}
                  >
                    {editingTimesheet ? "Update" : "Add"}
                  </button>
                  <button
                    onClick={() => {
                      setShowTimesheetModal(false);
                      setEditingTimesheet(null);
                      setNewTimesheet({ guardId: 0, siteId: 0, clockIn: "", clockOut: "", location: "" });
                    }}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#666",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px"
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Guard Modal */}
        {showGuardModal && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: "#fff",
              padding: "30px",
              borderRadius: "8px",
              maxWidth: "500px",
              width: "90%"
            }}>
              <h2 style={{ marginBottom: "20px" }}>{editingGuard ? "Edit Guard" : "Add Guard"}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Name *</label>
                  <input
                    type="text"
                    value={newGuard.name}
                    onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Employee Code *</label>
                  <input
                    type="text"
                    value={newGuard.employeeCode}
                    onChange={(e) => setNewGuard({ ...newGuard, employeeCode: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Status *</label>
                  <select
                    value={newGuard.status}
                    onChange={(e) => setNewGuard({ ...newGuard, status: e.target.value as "active" | "inactive" })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                  <button
                    onClick={editingGuard ? handleUpdateGuard : handleAddGuard}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#4CAF50",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px",
                      fontWeight: "bold"
                    }}
                  >
                    {editingGuard ? "Update" : "Add"}
                  </button>
                  <button
                    onClick={() => {
                      setShowGuardModal(false);
                      setEditingGuard(null);
                      setNewGuard({ name: "", employeeCode: "", status: "active" });
                    }}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#666",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px"
                    }}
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
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: "#fff",
              padding: "30px",
              borderRadius: "8px",
              maxWidth: "500px",
              width: "90%"
            }}>
              <h2 style={{ marginBottom: "20px" }}>{editingSite ? "Edit Site" : "Add Site"}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Name *</label>
                  <input
                    type="text"
                    value={newSite.name}
                    onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px"
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "5px", fontWeight: "bold" }}>Address *</label>
                  <textarea
                    value={newSite.address}
                    onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                    rows={3}
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontSize: "14px",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                      resize: "vertical"
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                  <button
                    onClick={editingSite ? handleUpdateSite : handleAddSite}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#4CAF50",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px",
                      fontWeight: "bold"
                    }}
                  >
                    {editingSite ? "Update" : "Add"}
                  </button>
                  <button
                    onClick={() => {
                      setShowSiteModal(false);
                      setEditingSite(null);
                      setNewSite({ name: "", address: "" });
                    }}
                    style={{
                      flex: 1,
                      padding: "12px",
                      backgroundColor: "#666",
                      color: "#fff",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "16px"
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timesheet Detail Modal */}
        {selectedTimesheet && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
          }}>
            <div style={{
              backgroundColor: "#fff",
              padding: "30px",
              borderRadius: "8px",
              maxWidth: "500px",
              width: "90%"
            }}>
              <h2 style={{ marginBottom: "20px" }}>Timesheet Details</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                <div>
                  <strong>ID:</strong> {selectedTimesheet.id}
                </div>
                <div>
                  <strong>Guard:</strong> {selectedTimesheet.guardName}
                </div>
                <div>
                  <strong>Clock In:</strong> {new Date(selectedTimesheet.clockIn).toLocaleString()}
                </div>
                <div>
                  <strong>Clock Out:</strong> {selectedTimesheet.clockOut ? new Date(selectedTimesheet.clockOut).toLocaleString() : "Not clocked out"}
                </div>
                <div>
                  <strong>Site:</strong> {selectedTimesheet.siteName}
                </div>
                <div>
                  <strong>Hours:</strong> {selectedTimesheet.hours}h
                </div>
                <div>
                  <strong>Status:</strong>{" "}
                  <span style={{
                    padding: "4px 12px",
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: "bold",
                    backgroundColor: selectedTimesheet.status === "approved" ? "#e8f5e9" : selectedTimesheet.status === "pending" ? "#fff3e0" : "#ffebee",
                    color: selectedTimesheet.status === "approved" ? "#2e7d32" : selectedTimesheet.status === "pending" ? "#e65100" : "#c62828"
                  }}>
                    {selectedTimesheet.status.toUpperCase()}
                  </span>
                </div>
                {selectedTimesheet.location && (
                  <div>
                    <strong>Location:</strong> {selectedTimesheet.location}
                  </div>
                )}
                <button
                  onClick={() => setSelectedTimesheet(null)}
                  style={{
                    marginTop: "10px",
                    padding: "12px",
                    backgroundColor: "#666",
                    color: "#fff",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "16px"
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
