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
  const [view, setView] = useState<"scan" | "timesheets" | "guards" | "sites">("scan");
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{ action: ScanAction; message: string; time: string } | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [siteId, setSiteId] = useState<number | null>(null);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const qrCodeRegionId = "qr-reader";
  
  // State management
  const [timesheetsList, setTimesheetsList] = useState<Timesheet[]>([
    { id: 1, guardId: 1, guardName: "John Doe", clockIn: new Date().toISOString().replace('T', ' ').substring(0, 19), clockOut: new Date(Date.now() + 8*60*60*1000).toISOString().replace('T', ' ').substring(0, 19), siteId: 1, siteName: "Site A - Main Gate", hours: 8, status: "approved" },
    { id: 2, guardId: 2, guardName: "Jane Smith", clockIn: new Date().toISOString().replace('T', ' ').substring(0, 19), clockOut: null, siteId: 2, siteName: "Site B - North Gate", hours: 0, status: "pending" },
    { id: 3, guardId: 3, guardName: "Mike Johnson", clockIn: new Date(Date.now() - 8*60*60*1000).toISOString().replace('T', ' ').substring(0, 19), clockOut: new Date().toISOString().replace('T', ' ').substring(0, 19), siteId: 1, siteName: "Site A - Main Gate", hours: 8, status: "approved" },
  ]);

  const [guardsList, setGuardsList] = useState<Guard[]>([
    { id: 1, name: "John Doe", employeeCode: "BE-SEC-0001", qrCode: "BE-SEC-0001", status: "active" },
    { id: 2, name: "Jane Smith", employeeCode: "BE-SEC-0002", qrCode: "BE-SEC-0002", status: "active" },
    { id: 3, name: "Mike Johnson", employeeCode: "BE-SEC-0003", qrCode: "BE-SEC-0003", status: "active" },
  ]);

  const [sitesList, setSitesList] = useState<Site[]>([
    { id: 1, name: "Site A - Main Gate", address: "123 Main Street, Lae" },
    { id: 2, name: "Site B - North Gate", address: "456 North Avenue, Lae" },
    { id: 3, name: "Site C - Warehouse", address: "789 Industrial Road, Lae" },
  ]);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedTimesheet, setSelectedTimesheet] = useState<Timesheet | null>(null);
  const [showTimesheetModal, setShowTimesheetModal] = useState(false);
  
  // Guard management state
  const [showAddGuardModal, setShowAddGuardModal] = useState(false);
  const [showEditGuardModal, setShowEditGuardModal] = useState(false);
  const [selectedGuard, setSelectedGuard] = useState<Guard | null>(null);
  const [newGuard, setNewGuard] = useState({ name: "", employeeCode: "", status: "active" as const });

  // Site management state
  const [showAddSiteModal, setShowAddSiteModal] = useState(false);
  const [showEditSiteModal, setShowEditSiteModal] = useState(false);
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [newSite, setNewSite] = useState({ name: "", address: "" });

  // Manual timesheet creation state
  const [showAddTimesheetModal, setShowAddTimesheetModal] = useState(false);
  const [showEditTimesheetModal, setShowEditTimesheetModal] = useState(false);
  const [selectedTimesheetForEdit, setSelectedTimesheetForEdit] = useState<Timesheet | null>(null);
  const [newTimesheet, setNewTimesheet] = useState({
    guardId: "",
    siteId: "",
    clockIn: new Date().toISOString().slice(0, 16),
    clockOut: "",
    hours: 0,
  });

  // Guard search/filter
  const [guardSearchQuery, setGuardSearchQuery] = useState("");
  
  const lightCardBg = "#ffffff";
  const lightBorder = "#e0e0e0";
  const lightText = "#1a1a1a";
  const lightTextSecondary = "#666666";
  const lightBg = "#f8f9fa";

  // Derived data
  const guards = guardsList;
  const sites = sitesList;
  const timesheets = timesheetsList;

  // Find guard by QR code
  const findGuardByQRCode = (qrCodeValue: string): Guard | null => {
    return guardsList.find(g => g.qrCode.toUpperCase() === qrCodeValue.toUpperCase() || 
                                g.employeeCode.toUpperCase() === qrCodeValue.toUpperCase()) || null;
  };

  // Check if guard is currently clocked in (has open timesheet today)
  const isGuardClockedIn = (guardId: number): Timesheet | null => {
    const today = new Date().toDateString();
    return timesheetsList.find(ts => {
      const clockInDate = new Date(ts.clockIn).toDateString();
      return ts.guardId === guardId && clockInDate === today && !ts.clockOut;
    }) || null;
  };

  // Calculate hours between two dates
  const calculateHours = (clockIn: string, clockOut: string): number => {
    const start = new Date(clockIn).getTime();
    const end = new Date(clockOut).getTime();
    const hours = (end - start) / (1000 * 60 * 60);
    return Math.round(hours * 100) / 100; // Round to 2 decimal places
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

    if (isProcessingScan) {
      return; // Prevent multiple simultaneous scans
    }

    setIsProcessingScan(true);
    setScannerError(null);

    try {
      // Find guard by QR code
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

      // Check if guard is already clocked in
      const openTimesheet = isGuardClockedIn(guard.id);
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

      if (openTimesheet) {
        // Clock out - update existing timesheet
        const hours = calculateHours(openTimesheet.clockIn, now);
        
        setTimesheetsList(prev => prev.map(ts => 
          ts.id === openTimesheet.id 
            ? { 
                ...ts, 
                clockOut: now, 
                hours: hours,
                status: "pending" as TimesheetStatus
              }
            : ts
        ));

        setScanResult({
          action: "clock_out",
          message: `Successfully clocked out from ${selectedSite.name}. Worked ${hours} hours.`,
          time: now,
        });
      } else {
        // Clock in - create new timesheet
        const newTimesheet: Timesheet = {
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

        setTimesheetsList(prev => [...prev, newTimesheet]);
      
        setScanResult({
          action: "clock_in",
          message: `Successfully clocked in at ${selectedSite.name}`,
          time: now,
        });
      }

      // Clear QR code input
      setQrCode("");
      
      // Clear result after 5 seconds
      setTimeout(() => {
        setScanResult(null);
      }, 5000);

    } catch (error) {
      setScannerError("Error processing scan. Please try again.");
      console.error("Scan error:", error);
    } finally {
      setIsProcessingScan(false);
    }
  };

  const startCamera = async () => {
    try {
      // Check if we're in a secure context (HTTPS or localhost)
      if (!window.isSecureContext && window.location.protocol !== "http:" && !window.location.hostname.includes("localhost")) {
        setScannerError("Camera access requires HTTPS. Please use HTTPS or localhost.");
        return;
      }

      // Check if the element exists
      const element = document.getElementById(qrCodeRegionId);
      if (!element) {
        setScannerError("QR scanner element not found. Please refresh the page.");
        return;
      }

      // Check if getUserMedia is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setScannerError("Camera API not available in this browser. Please use a modern browser or manual QR code entry.");
        return;
      }

      // Clear any existing scanner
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
        // Stop scanning immediately after successful scan
        stopCamera();
        handleScan(decodedText);
      };

      const onScanFailure = (error: string) => {
        // Ignore frequent scan failures (normal when no QR code is visible)
        // These are expected errors when scanning and no QR code is in view
        if (error && !error.includes("NotFoundException") && !error.includes("No QR code found")) {
          console.debug("Scan error (non-critical):", error);
        }
      };

      // Create new scanner instance
      scannerRef.current = new Html5QrcodeScanner(
        qrCodeRegionId,
        config,
        false // verbose
      );

      // Render the scanner - this will request camera permissions
      // Note: render() may throw synchronously or asynchronously
      const renderPromise = Promise.resolve(scannerRef.current.render(onScanSuccess, onScanFailure));
      
      renderPromise.catch((renderError: any) => {
        console.error("Error rendering scanner:", renderError);
        
        // Provide more specific error messages
        const errorMessage = renderError?.message || String(renderError) || "";
        const errorString = errorMessage.toLowerCase();
        
        if (errorString.includes("permission denied") || errorString.includes("notallowederror") || errorString.includes("not allowed")) {
          setScannerError("Camera permission denied. Please allow camera access in your browser settings and try again.");
        } else if (errorString.includes("notfounderror") || errorString.includes("no camera") || errorString.includes("not found")) {
          setScannerError("No camera found. Please connect a camera or use manual QR code entry.");
        } else if (errorString.includes("notreadableerror") || errorString.includes("already in use") || errorString.includes("could not start")) {
          setScannerError("Camera is already in use by another application. Please close other apps using the camera.");
        } else if (errorString.includes("overconstrainederror") || errorString.includes("constraint")) {
          setScannerError("Camera constraints not supported. Please try a different camera or use manual entry.");
        } else {
          setScannerError(`Unable to access camera: ${errorMessage || "Unknown error"}. Please use manual QR code entry.`);
        }
        setScanning(false);
        if (scannerRef.current) {
          try {
            scannerRef.current.clear();
          } catch {
            // Ignore cleanup errors
          }
          scannerRef.current = null;
        }
      });
    } catch (error: any) {
      console.error("Error starting camera:", error);
      const errorMessage = error?.message || String(error);
      
      if (errorMessage.includes("Permission denied") || errorMessage.includes("NotAllowedError")) {
        setScannerError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (errorMessage.includes("NotFoundError")) {
        setScannerError("No camera found. Please use manual QR code entry.");
      } else {
        setScannerError("Camera access denied or not available. Please use manual QR code entry.");
      }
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

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Stop camera when switching views
  useEffect(() => {
    if (view !== "scan") {
      stopCamera();
    }
  }, [view]);

  // Calculate stats dynamically
  const calculateStats = () => {
    const today = new Date().toDateString();
    const todayTimesheets = timesheetsList.filter(ts => new Date(ts.clockIn).toDateString() === today);
    const totalHours = todayTimesheets.reduce((sum, ts) => sum + (ts.hours || 0), 0);
    const activeGuards = guardsList.filter(g => g.status === "active").length;
    const pendingApproval = timesheetsList.filter(ts => ts.status === "pending").length;
    const missedCheckins = timesheetsList.filter(ts => {
      const clockInDate = new Date(ts.clockIn).toDateString();
      return clockInDate === today && !ts.clockOut && ts.hours === 0;
    }).length;
    
    return { totalHours, activeGuards, pendingApproval, missedCheckins };
  };

  const stats = calculateStats();

  // Filter timesheets
  const filteredTimesheets = timesheetsList.filter((ts) => {
    const matchesSearch = searchQuery === "" || 
      ts.guardName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ts.siteName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ts.clockIn.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || ts.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  // Export timesheets
  const handleExportTimesheets = () => {
    const headers = ["ID", "Guard Name", "Site", "Clock In", "Clock Out", "Hours", "Status"];
    const csvContent = [
      headers.join(","),
      ...filteredTimesheets.map((ts) => {
        return [
          ts.id,
          `"${ts.guardName}"`,
          `"${ts.siteName}"`,
          ts.clockIn,
          ts.clockOut || "—",
          ts.hours,
          ts.status.toUpperCase(),
        ].join(",");
      }),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `timesheets_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Approve/Reject timesheet
  const handleApproveTimesheet = (id: number) => {
    setTimesheetsList(prev => prev.map(ts => 
      ts.id === id ? { ...ts, status: "approved" as TimesheetStatus } : ts
    ));
    alert("Timesheet approved successfully!");
  };

  const handleRejectTimesheet = (id: number) => {
    setTimesheetsList(prev => prev.map(ts => 
      ts.id === id ? { ...ts, status: "rejected" as TimesheetStatus } : ts
    ));
    alert("Timesheet rejected.");
  };

  // Guard management functions
  const handleAddGuard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGuard.name || !newGuard.employeeCode) {
      alert("Please fill in all required fields");
      return;
    }
    const guardCode = newGuard.employeeCode.toUpperCase().replace(/\s+/g, "-");
    const newGuardData: Guard = {
      id: Math.max(...guardsList.map(g => g.id), 0) + 1,
      name: newGuard.name,
      employeeCode: guardCode,
      qrCode: guardCode,
      status: newGuard.status,
    };
    setGuardsList([...guardsList, newGuardData]);
    setNewGuard({ name: "", employeeCode: "", status: "active" });
    setShowAddGuardModal(false);
  };

  const handleEditGuard = (guard: Guard) => {
    setSelectedGuard(guard);
    setNewGuard({ 
      name: guard.name, 
      employeeCode: guard.employeeCode, 
      status: guard.status as "active"
    });
    setShowEditGuardModal(true);
  };

  const handleUpdateGuard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuard || !newGuard.name || !newGuard.employeeCode) {
      alert("Please fill in all required fields");
      return;
    }
    const guardCode = newGuard.employeeCode.toUpperCase().replace(/\s+/g, "-");
    setGuardsList(prev => prev.map(g => 
      g.id === selectedGuard.id 
        ? { ...g, name: newGuard.name, employeeCode: guardCode, qrCode: guardCode, status: newGuard.status }
        : g
    ));
    setShowEditGuardModal(false);
    setSelectedGuard(null);
    setNewGuard({ name: "", employeeCode: "", status: "active" });
  };

  const handleDeleteGuard = (id: number) => {
    if (confirm("Are you sure you want to delete this guard?")) {
      setGuardsList(prev => prev.filter(g => g.id !== id));
    }
  };

  // Site management functions
  const handleAddSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSite.name || !newSite.address) {
      alert("Please fill in all required fields");
      return;
    }
    const newSiteData: Site = {
      id: Math.max(...sitesList.map(s => s.id), 0) + 1,
      name: newSite.name,
      address: newSite.address,
    };
    setSitesList([...sitesList, newSiteData]);
    setNewSite({ name: "", address: "" });
    setShowAddSiteModal(false);
  };

  const handleEditSite = (site: Site) => {
    setSelectedSite(site);
    setNewSite({ name: site.name, address: site.address });
    setShowEditSiteModal(true);
  };

  const handleUpdateSite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSite || !newSite.name || !newSite.address) {
      alert("Please fill in all required fields");
      return;
    }
    setSitesList(prev => prev.map(s => 
      s.id === selectedSite.id 
        ? { ...s, name: newSite.name, address: newSite.address }
        : s
    ));
    setShowEditSiteModal(false);
    setSelectedSite(null);
    setNewSite({ name: "", address: "" });
  };

  const handleDeleteSite = (id: number) => {
    if (confirm("Are you sure you want to delete this site?")) {
      setSitesList(prev => prev.filter(s => s.id !== id));
    }
  };

  // Manual timesheet management functions
  const handleAddTimesheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.clockIn) {
      alert("Please fill in all required fields");
      return;
    }

    const guard = guardsList.find(g => g.id === Number(newTimesheet.guardId));
    const site = sitesList.find(s => s.id === Number(newTimesheet.siteId));
    
    if (!guard || !site) {
      alert("Invalid guard or site selected");
      return;
    }

    const clockInDate = new Date(newTimesheet.clockIn).toISOString().replace('T', ' ').substring(0, 19);
    const clockOutDate = newTimesheet.clockOut ? new Date(newTimesheet.clockOut).toISOString().replace('T', ' ').substring(0, 19) : null;
    const hours = clockOutDate ? calculateHours(clockInDate, clockOutDate) : newTimesheet.hours;

    const timesheet: Timesheet = {
      id: Math.max(...timesheetsList.map(ts => ts.id), 0) + 1,
      guardId: guard.id,
      guardName: guard.name,
      clockIn: clockInDate,
      clockOut: clockOutDate,
      siteId: site.id,
      siteName: site.name,
      hours: hours,
      status: "pending",
      location: site.address,
    };

    setTimesheetsList(prev => [...prev, timesheet]);
    setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
    setShowAddTimesheetModal(false);
    alert("Timesheet created successfully!");
  };

  const handleEditTimesheet = (timesheet: Timesheet) => {
    setSelectedTimesheetForEdit(timesheet);
    const clockIn = timesheet.clockIn.replace(' ', 'T').slice(0, 16);
    const clockOut = timesheet.clockOut ? timesheet.clockOut.replace(' ', 'T').slice(0, 16) : "";
    setNewTimesheet({
      guardId: timesheet.guardId.toString(),
      siteId: timesheet.siteId.toString(),
      clockIn: clockIn,
      clockOut: clockOut,
      hours: timesheet.hours,
    });
    setShowEditTimesheetModal(true);
  };

  const handleUpdateTimesheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTimesheetForEdit || !newTimesheet.guardId || !newTimesheet.siteId || !newTimesheet.clockIn) {
      alert("Please fill in all required fields");
      return;
    }

    const guard = guardsList.find(g => g.id === Number(newTimesheet.guardId));
    const site = sitesList.find(s => s.id === Number(newTimesheet.siteId));
    
    if (!guard || !site) {
      alert("Invalid guard or site selected");
      return;
    }

    const clockInDate = new Date(newTimesheet.clockIn).toISOString().replace('T', ' ').substring(0, 19);
    const clockOutDate = newTimesheet.clockOut ? new Date(newTimesheet.clockOut).toISOString().replace('T', ' ').substring(0, 19) : null;
    const hours = clockOutDate ? calculateHours(clockInDate, clockOutDate) : newTimesheet.hours;

    setTimesheetsList(prev => prev.map(ts => 
      ts.id === selectedTimesheetForEdit.id 
        ? {
            ...ts,
            guardId: guard.id,
            guardName: guard.name,
            clockIn: clockInDate,
            clockOut: clockOutDate,
            siteId: site.id,
            siteName: site.name,
            hours: hours,
            location: site.address,
          }
        : ts
    ));

    setShowEditTimesheetModal(false);
    setSelectedTimesheetForEdit(null);
    setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
    alert("Timesheet updated successfully!");
  };

  const handleDeleteTimesheet = (id: number) => {
    if (confirm("Are you sure you want to delete this timesheet?")) {
      setTimesheetsList(prev => prev.filter(ts => ts.id !== id));
      alert("Timesheet deleted successfully!");
    }
  };

  // Filter guards
  const filteredGuards = guardsList.filter(guard =>
    guard.name.toLowerCase().includes(guardSearchQuery.toLowerCase()) ||
    guard.employeeCode.toLowerCase().includes(guardSearchQuery.toLowerCase()) ||
    guard.qrCode.toLowerCase().includes(guardSearchQuery.toLowerCase())
  );

  // Generate and Print QR Code
  const handlePrintQR = async (guard: Guard) => {
    try {
      const printWindow = window.open("", "_blank");
      
      if (!printWindow) {
        alert("Please allow popups to print QR codes.");
        return;
      }

      // Generate QR code image URL using a QR code API service
      // In production, you'd want to use a proper QR code generation library
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(guard.qrCode)}`;

      printWindow.document.write(`
        <html>
          <head>
            <title>QR Code - ${guard.name}</title>
            <style>
              @media print {
                @page { margin: 20mm; size: A4; }
              }
              body { 
                font-family: Arial, sans-serif; 
                text-align: center; 
                padding: 40px; 
                margin: 0;
              }
              .qr-container { 
                margin: 20px auto; 
                padding: 30px; 
                border: 3px solid #000; 
                display: inline-block;
                max-width: 400px;
              }
              .qr-image {
                width: 300px;
                height: 300px;
                margin: 20px auto;
                border: 2px solid #000;
                display: block;
              }
              .qr-image img {
                width: 100%;
                height: 100%;
                object-fit: contain;
              }
              .employee-code { 
                font-size: 24px; 
                margin: 15px 0; 
                font-weight: bold;
              }
              .name { 
                font-size: 20px; 
                margin: 10px 0; 
                font-weight: bold;
              }
              .company {
                font-size: 14px;
                margin-top: 15px;
                font-weight: bold;
              }
              .code-text {
                font-size: 18px;
                margin-top: 10px;
                font-family: monospace;
                color: #666;
              }
            </style>
          </head>
          <body>
            <div class="qr-container">
              <div class="name">${guard.name}</div>
              <div class="employee-code">${guard.employeeCode}</div>
              <div class="qr-image">
                <img src="${qrCodeUrl}" alt="QR Code for ${guard.qrCode}" onerror="this.style.display='none'; this.parentElement.innerHTML='<div style=\\'font-size: 48px; font-weight: bold; padding: 50px 0;\\'>${guard.qrCode}</div>';" />
              </div>
              <div class="code-text">Code: ${guard.qrCode}</div>
              <div class="company">BLEK EYES SECURITY SERVICE</div>
              <div style="font-size: 12px; margin-top: 10px;">Scan this code for timesheet entry</div>
            </div>
          </body>
        </html>
      `);
      
      printWindow.document.close();
      
      // Wait for content to load, then print
      setTimeout(() => {
        printWindow.print();
      }, 500);
    } catch (error) {
      console.error("Error generating QR code:", error);
      alert("Error generating QR code. Please try again.");
    }
  };

  return (
    <div style={{ color: lightText }}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2" style={{ color: lightText }}>
          QR-Code Timesheet System
        </h1>
        <p className="text-base" style={{ color: lightTextSecondary }}>
          Clock in/out using QR code scanning or manual entry
        </p>
      </div>

      {/* View Tabs */}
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
            <button
              key={tab.id}
              onClick={() => setView(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 font-medium transition-all whitespace-nowrap ${
                isActive ? "" : ""
              }`}
              style={{
                color: isActive ? "var(--accent)" : lightTextSecondary,
                borderBottom: isActive ? `2px solid var(--accent)` : "2px solid transparent",
              }}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scan View */}
      {view === "scan" && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border" style={{ backgroundColor: lightBg, borderColor: lightBorder }}>
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Total Hours Today</p>
              <p className="text-3xl font-bold" style={{ color: lightText }}>{stats.totalHours}</p>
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
              <p className="text-sm mb-1" style={{ color: lightTextSecondary }}>Missed Check-ins</p>
              <p className="text-3xl font-bold" style={{ color: "#ef4444" }}>{stats.missedCheckins}</p>
            </div>
          </div>

          {/* QR Scanner Card */}
          <div className="rounded-xl border shadow-md p-6" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <h2 className="text-xl font-bold mb-4" style={{ color: lightText }}>QR Code Scanner</h2>
            
            {/* Site Selection */}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                Select Site
              </label>
              <select
                value={siteId || ""}
                onChange={(e) => setSiteId(Number(e.target.value))}
                className="w-full px-4 py-2 rounded-lg border text-sm"
                style={{ backgroundColor: lightBg, borderColor: lightBorder, color: lightText }}
              >
                <option value="">Select a site...</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Camera/Scanner */}
            <div className="mb-4">
              {!scanning ? (
                <div className="border-2 border-dashed rounded-lg p-8 text-center" style={{ borderColor: lightBorder }}>
                  <QrCode size={48} style={{ color: lightTextSecondary, margin: "0 auto 16px" }} />
                  <p className="text-sm mb-4" style={{ color: lightTextSecondary }}>
                    Use camera to scan QR code or enter manually
                  </p>
                  <button
                    onClick={startCamera}
                    disabled={isProcessingScan}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ 
                      backgroundColor: "var(--accent)", 
                      color: "var(--accent-foreground)" 
                    }}
                  >
                    {isProcessingScan ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Camera size={18} />
                        Start Camera
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div id={qrCodeRegionId} className="w-full rounded-lg overflow-hidden border" style={{ borderColor: lightBorder }}></div>
                  <button
                    onClick={stopCamera}
                    disabled={isProcessingScan}
                    className="mt-2 px-4 py-2 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ 
                      backgroundColor: "#ef4444", 
                      color: "#ffffff" 
                    }}
                  >
                    Stop Camera
                  </button>
                </div>
              )}
            </div>

            {/* Manual QR Entry */}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                Or Enter QR Code Manually
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={qrCode}
                  onChange={(e) => {
                    setQrCode(e.target.value);
                    setScannerError(null);
                  }}
                  placeholder="Enter employee code (e.g., BE-SEC-0001)"
                  className="flex-1 px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightBg, borderColor: lightBorder, color: lightText }}
                  onKeyPress={(e) => e.key === "Enter" && !isProcessingScan && handleScan()}
                  disabled={isProcessingScan}
                />
                <button
                  onClick={() => handleScan()}
                  disabled={isProcessingScan}
                  className="px-6 py-2 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  style={{ 
                    backgroundColor: "var(--accent)", 
                    color: "var(--accent-foreground)" 
                  }}
                  onMouseEnter={(e) => !isProcessingScan && (e.currentTarget.style.opacity = "0.9")}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  {isProcessingScan ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Scan"
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {scannerError && (
              <div className="mb-4 p-3 rounded-lg border flex items-center gap-2" style={{ backgroundColor: "#ef444415", borderColor: "#ef4444" }}>
                <AlertCircle size={18} style={{ color: "#ef4444" }} />
                <p className="text-sm" style={{ color: "#ef4444" }}>{scannerError}</p>
              </div>
            )}

            {/* Scan Result */}
            {scanResult && (
              <div
                className={`p-4 rounded-lg border ${
                  scanResult.action === "clock_in" ? "" : ""
                }`}
                style={{
                  backgroundColor: scanResult.action === "clock_in" ? "#10b98115" : "#3b82f615",
                  borderColor: scanResult.action === "clock_in" ? "#10b981" : "#3b82f6",
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle size={20} style={{ color: scanResult.action === "clock_in" ? "#10b981" : "#3b82f6" }} />
                  <p className="font-semibold" style={{ color: lightText }}>
                    {scanResult.action === "clock_in" ? "Clocked In" : "Clocked Out"}
                  </p>
                </div>
                <p className="text-sm" style={{ color: lightTextSecondary }}>
                  {scanResult.message}
                </p>
                <p className="text-xs mt-1" style={{ color: lightTextSecondary }}>
                  Time: {new Date(scanResult.time).toLocaleString()}
                </p>
              </div>
            )}

            {/* Instructions */}
            <div className="mt-6 p-4 rounded-lg" style={{ backgroundColor: lightBg }}>
              <h3 className="text-sm font-semibold mb-2" style={{ color: lightText }}>How it works:</h3>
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

      {/* Timesheets View */}
      {view === "timesheets" && (
        <div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <button
              onClick={() => setShowAddTimesheetModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
              style={{ 
                backgroundColor: "var(--accent)", 
                color: "var(--accent-foreground)" 
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
              onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
            >
              <Plus size={18} />
              Add Timesheet
            </button>
          </div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <div className="relative flex-1 max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
              <input
                type="text"
                placeholder="Search timesheets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm"
                style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
              />
            </div>
            <div className="flex gap-2">
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 rounded-lg border text-sm" 
                style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
              >
                <option value="all">All Status</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="rejected">Rejected</option>
              </select>
              <button
                onClick={handleExportTimesheets}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
                style={{ 
                  backgroundColor: "var(--accent)", 
                  color: "var(--accent-foreground)" 
                }}
                onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
              >
                <Download size={18} />
                Export
              </button>
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden" style={{ borderColor: lightBorder }}>
            <table className="w-full">
              <thead style={{ backgroundColor: lightBg }}>
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Guard</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Site</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Clock In</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Clock Out</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Hours</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTimesheets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm" style={{ color: lightTextSecondary }}>
                      No timesheets found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTimesheets.map((ts) => (
                    <tr key={ts.id} className="border-t hover:bg-opacity-50 transition-colors" style={{ borderColor: lightBorder }} onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = lightBg;
                    }} onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}>
                      <td className="px-4 py-3 text-sm font-medium" style={{ color: lightText }}>{ts.guardName}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{ts.siteName}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>
                        {new Date(ts.clockIn).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>
                        {ts.clockOut ? new Date(ts.clockOut).toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold" style={{ color: lightText }}>
                        {ts.hours > 0 ? `${ts.hours} hrs` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          ts.status === "approved" ? "" : ts.status === "pending" ? "" : ""
                        }`} style={{ 
                          backgroundColor: ts.status === "approved" ? "#10b98115" : ts.status === "pending" ? "#f59e0b15" : "#ef444415",
                          color: ts.status === "approved" ? "#10b981" : ts.status === "pending" ? "#f59e0b" : "#ef4444"
                        }}>
                          {ts.status.charAt(0).toUpperCase() + ts.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              setSelectedTimesheet(ts);
                              setShowTimesheetModal(true);
                            }}
                            className="text-sm font-medium transition-all hover:opacity-80" 
                            style={{ color: "var(--accent)" }}
                            title="View Details"
                          >
                            <Eye size={16} className="inline" />
                          </button>
                          <button 
                            onClick={() => handleEditTimesheet(ts)}
                            className="text-sm font-medium transition-all hover:opacity-80" 
                            style={{ color: "#3b82f6" }}
                            title="Edit"
                          >
                            <Edit size={16} className="inline" />
                          </button>
                          {ts.status === "pending" && (
                            <>
                              <button 
                                onClick={() => handleApproveTimesheet(ts.id)}
                                className="text-sm font-medium transition-all hover:opacity-80" 
                                style={{ color: "#10b981" }}
                                title="Approve"
                              >
                                <CheckCircle size={16} className="inline" />
                              </button>
                              <button 
                                onClick={() => handleRejectTimesheet(ts.id)}
                                className="text-sm font-medium transition-all hover:opacity-80" 
                                style={{ color: "#ef4444" }}
                                title="Reject"
                              >
                                <XCircle size={16} className="inline" />
                              </button>
                            </>
                          )}
                          <button 
                            onClick={() => handleDeleteTimesheet(ts.id)}
                            className="text-sm font-medium transition-all hover:opacity-80" 
                            style={{ color: "#ef4444" }}
                            title="Delete"
                          >
                            <Trash2 size={16} className="inline" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guards View */}
      {view === "guards" && (
        <div>
          <div className="flex items-center justify-between mb-4 flex-wrap gap-4">
            <div>
              <h2 className="text-xl font-bold mb-2" style={{ color: lightText }}>Guard Management</h2>
              <p className="text-sm" style={{ color: lightTextSecondary }}>
                Manage guard profiles and QR codes
              </p>
            </div>
            <button
              onClick={() => setShowAddGuardModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
              style={{ 
                backgroundColor: "var(--accent)", 
                color: "var(--accent-foreground)" 
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
              onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
            >
              <Plus size={18} />
              Add Guard
            </button>
          </div>
          <div className="mb-4">
            <div className="relative max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
              <input
                type="text"
                placeholder="Search guards by name, code, or QR..."
                value={guardSearchQuery}
                onChange={(e) => setGuardSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border text-sm"
                style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
              />
            </div>
          </div>
          <div className="border rounded-lg overflow-hidden" style={{ borderColor: lightBorder }}>
            <table className="w-full">
              <thead style={{ backgroundColor: lightBg }}>
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Employee Code</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>QR Code</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold" style={{ color: lightText }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredGuards.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm" style={{ color: lightTextSecondary }}>
                      {guardSearchQuery ? "No guards found matching your search." : "No guards found. Add your first guard to get started."}
                    </td>
                  </tr>
                ) : (
                  filteredGuards.map((guard) => {
                    const isClockedIn = isGuardClockedIn(guard.id);
                    return (
                      <tr key={guard.id} className="border-t hover:bg-opacity-50 transition-colors" style={{ borderColor: lightBorder }} onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = lightBg;
                      }} onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}>
                        <td className="px-4 py-3 text-sm font-medium" style={{ color: lightText }}>
                          {guard.name}
                          {isClockedIn && (
                            <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: "#3b82f615", color: "#3b82f6" }}>
                              Clocked In
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm" style={{ color: lightTextSecondary }}>{guard.employeeCode}</td>
                        <td className="px-4 py-3 text-sm font-mono" style={{ color: lightTextSecondary }}>{guard.qrCode}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: guard.status === "active" ? "#10b98115" : "#6b728015", color: guard.status === "active" ? "#10b981" : "#6b7280" }}>
                            {guard.status.charAt(0).toUpperCase() + guard.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => handlePrintQR(guard)}
                              className="text-sm font-medium transition-all hover:opacity-80" 
                              style={{ color: "var(--accent)" }}
                              title="Print QR Code"
                            >
                              <Printer size={16} className="inline" />
                            </button>
                            <button 
                              onClick={() => handleEditGuard(guard)}
                              className="text-sm font-medium transition-all hover:opacity-80" 
                              style={{ color: "#3b82f6" }}
                              title="Edit"
                            >
                              <Edit size={16} className="inline" />
                            </button>
                            <button 
                              onClick={() => handleDeleteGuard(guard.id)}
                              className="text-sm font-medium transition-all hover:opacity-80" 
                              style={{ color: "#ef4444" }}
                              title="Delete"
                            >
                              <Trash2 size={16} className="inline" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sites View */}
      {view === "sites" && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold mb-2" style={{ color: lightText }}>Site Management</h2>
              <p className="text-sm" style={{ color: lightTextSecondary }}>
                Manage security sites and locations
              </p>
            </div>
            <button
              onClick={() => setShowAddSiteModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold transition-all"
              style={{ 
                backgroundColor: "var(--accent)", 
                color: "var(--accent-foreground)" 
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
              onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
            >
              <Plus size={18} />
              Add Site
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sitesList.length === 0 ? (
              <div className="col-span-full p-8 text-center border rounded-lg" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
                <p className="text-sm" style={{ color: lightTextSecondary }}>No sites found. Add your first site to get started.</p>
              </div>
            ) : (
              sitesList.map((site) => (
                <div
                  key={site.id}
                  className="p-4 border rounded-lg hover:shadow-md transition-shadow"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold flex-1" style={{ color: lightText }}>{site.name}</h3>
                    <MapPin size={18} style={{ color: lightTextSecondary, flexShrink: 0 }} />
                  </div>
                  <p className="text-sm mb-3" style={{ color: lightTextSecondary }}>{site.address}</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleEditSite(site)}
                      className="flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all border"
                      style={{ borderColor: lightBorder, color: lightText }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = lightBg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <Edit size={14} className="inline mr-1" />
                      Edit
                    </button>
                    <button 
                      onClick={() => handleDeleteSite(site.id)}
                      className="px-3 py-2 rounded-lg text-sm font-medium transition-all border"
                      style={{ borderColor: lightBorder, color: "#ef4444" }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = "#ef444415";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Timesheet Detail Modal */}
      {showTimesheetModal && selectedTimesheet && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Timesheet Details</h3>
              <button
                onClick={() => {
                  setShowTimesheetModal(false);
                  setSelectedTimesheet(null);
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Guard Name</p>
                <p className="text-base" style={{ color: lightText }}>{selectedTimesheet.guardName}</p>
              </div>
              <div>
                <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Site</p>
                <p className="text-base" style={{ color: lightText }}>{selectedTimesheet.siteName}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Clock In</p>
                  <p className="text-base" style={{ color: lightText }}>{new Date(selectedTimesheet.clockIn).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Clock Out</p>
                  <p className="text-base" style={{ color: lightText }}>
                    {selectedTimesheet.clockOut ? new Date(selectedTimesheet.clockOut).toLocaleString() : "Not clocked out"}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Hours</p>
                  <p className="text-base font-semibold" style={{ color: lightText }}>
                    {selectedTimesheet.hours > 0 ? `${selectedTimesheet.hours} hrs` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold mb-1" style={{ color: lightTextSecondary }}>Status</p>
                  <span className="px-2 py-1 rounded-full text-xs font-semibold" style={{ 
                    backgroundColor: selectedTimesheet.status === "approved" ? "#10b98115" : selectedTimesheet.status === "pending" ? "#f59e0b15" : "#ef444415",
                    color: selectedTimesheet.status === "approved" ? "#10b981" : selectedTimesheet.status === "pending" ? "#f59e0b" : "#ef4444"
                  }}>
                    {selectedTimesheet.status.charAt(0).toUpperCase() + selectedTimesheet.status.slice(1)}
                  </span>
                </div>
              </div>
              {selectedTimesheet.status === "pending" && (
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => {
                      handleApproveTimesheet(selectedTimesheet.id);
                      setShowTimesheetModal(false);
                      setSelectedTimesheet(null);
                    }}
                    className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                    style={{ backgroundColor: "#10b981", color: "#ffffff" }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => {
                      handleRejectTimesheet(selectedTimesheet.id);
                      setShowTimesheetModal(false);
                      setSelectedTimesheet(null);
                    }}
                    className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                    style={{ backgroundColor: "#ef4444", color: "#ffffff" }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Guard Modal */}
      {showAddGuardModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Add New Guard</h3>
              <button
                onClick={() => {
                  setShowAddGuardModal(false);
                  setNewGuard({ name: "", employeeCode: "", status: "active" });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddGuard} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Guard Name <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGuard.name}
                  onChange={(e) => setNewGuard(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter guard name"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Employee Code <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGuard.employeeCode}
                  onChange={(e) => setNewGuard(prev => ({ ...prev, employeeCode: e.target.value }))}
                  placeholder="e.g., BE-SEC-0001"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Status <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newGuard.status}
                  onChange={(e) =>
                    setNewGuard({ ...newGuard, status: e.target.value as typeof newGuard.status })
                  }
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddGuardModal(false);
                    setNewGuard({ name: "", employeeCode: "", status: "active" });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Add Guard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Guard Modal */}
      {showEditGuardModal && selectedGuard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Edit Guard</h3>
              <button
                onClick={() => {
                  setShowEditGuardModal(false);
                  setSelectedGuard(null);
                  setNewGuard({ name: "", employeeCode: "", status: "active" });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateGuard} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Guard Name <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGuard.name}
                  onChange={(e) => setNewGuard(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter guard name"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Employee Code <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newGuard.employeeCode}
                  onChange={(e) => setNewGuard(prev => ({ ...prev, employeeCode: e.target.value }))}
                  placeholder="e.g., BE-SEC-0001"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Status <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newGuard.status}
                  onChange={(e) =>
                    setNewGuard(prev => ({
                      ...prev,
                      status: e.target.value as typeof prev.status
                    }))
                  }
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditGuardModal(false);
                    setSelectedGuard(null);
                    setNewGuard({ name: "", employeeCode: "", status: "active" });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Update Guard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Site Modal */}
      {showAddSiteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Add New Site</h3>
              <button
                onClick={() => {
                  setShowAddSiteModal(false);
                  setNewSite({ name: "", address: "" });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddSite} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Site Name <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newSite.name}
                  onChange={(e) => setNewSite(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Site A - Main Gate"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Address <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  required
                  value={newSite.address}
                  onChange={(e) => setNewSite(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Enter site address"
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSiteModal(false);
                    setNewSite({ name: "", address: "" });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Add Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Site Modal */}
      {showEditSiteModal && selectedSite && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Edit Site</h3>
              <button
                onClick={() => {
                  setShowEditSiteModal(false);
                  setSelectedSite(null);
                  setNewSite({ name: "", address: "" });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateSite} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Site Name <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newSite.name}
                  onChange={(e) => setNewSite(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Site A - Main Gate"
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Address <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <textarea
                  required
                  value={newSite.address}
                  onChange={(e) => setNewSite(prev => ({ ...prev, address: e.target.value }))}
                  placeholder="Enter site address"
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                />
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditSiteModal(false);
                    setSelectedSite(null);
                    setNewSite({ name: "", address: "" });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Update Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Timesheet Modal */}
      {showAddTimesheetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Add New Timesheet</h3>
              <button
                onClick={() => {
                  setShowAddTimesheetModal(false);
                  setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAddTimesheet} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Guard <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newTimesheet.guardId}
                  onChange={(e) => setNewTimesheet(prev => ({ ...prev, guardId: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="">Select a guard...</option>
                  {guardsList.filter(g => g.status === "active").map(guard => (
                    <option key={guard.id} value={guard.id}>{guard.name} ({guard.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Site <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newTimesheet.siteId}
                  onChange={(e) => setNewTimesheet(prev => ({ ...prev, siteId: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="">Select a site...</option>
                  {sitesList.map(site => (
                    <option key={site.id} value={site.id}>{site.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Clock In <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newTimesheet.clockIn}
                    onChange={(e) => {
                      const newClockIn = e.target.value;
                      setNewTimesheet(prev => {
                        if (prev.clockOut && new Date(newClockIn) > new Date(prev.clockOut)) {
                          return { ...prev, clockIn: newClockIn, clockOut: "" };
                        }
                        return { ...prev, clockIn: newClockIn };
                      });
                    }}
                    className="w-full px-4 py-2 rounded-lg border text-sm"
                    style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Clock Out (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => {
                      const clockOut = e.target.value;
                      setNewTimesheet(prev => {
                        const hours = clockOut && new Date(clockOut) > new Date(prev.clockIn)
                          ? calculateHours(prev.clockIn.replace('T', ' ').substring(0, 19), clockOut.replace('T', ' ').substring(0, 19))
                          : 0;
                        return { ...prev, clockOut: clockOut, hours };
                      });
                    }}
                    min={newTimesheet.clockIn}
                    className="w-full px-4 py-2 rounded-lg border text-sm"
                    style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                  />
                </div>
              </div>
              {newTimesheet.clockOut && (
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Hours: <span style={{ color: "var(--accent)" }}>{newTimesheet.hours.toFixed(2)}</span>
                  </label>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddTimesheetModal(false);
                    setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Create Timesheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Timesheet Modal */}
      {showEditTimesheetModal && selectedTimesheetForEdit && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" style={{ backgroundColor: lightCardBg }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold" style={{ color: lightText }}>Edit Timesheet</h3>
              <button
                onClick={() => {
                  setShowEditTimesheetModal(false);
                  setSelectedTimesheetForEdit(null);
                  setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                }}
                className="text-2xl"
                style={{ color: lightTextSecondary }}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateTimesheet} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Guard <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newTimesheet.guardId}
                  onChange={(e) => setNewTimesheet(prev => ({ ...prev, guardId: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="">Select a guard...</option>
                  {guardsList.map(guard => (
                    <option key={guard.id} value={guard.id}>{guard.name} ({guard.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                  Site <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <select
                  required
                  value={newTimesheet.siteId}
                  onChange={(e) => setNewTimesheet(prev => ({ ...prev, siteId: e.target.value }))}
                  className="w-full px-4 py-2 rounded-lg border text-sm"
                  style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                >
                  <option value="">Select a site...</option>
                  {sitesList.map(site => (
                    <option key={site.id} value={site.id}>{site.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Clock In <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newTimesheet.clockIn}
                    onChange={(e) => {
                      const newClockIn = e.target.value;
                      setNewTimesheet(prev => {
                        if (prev.clockOut && new Date(newClockIn) > new Date(prev.clockOut)) {
                          return { ...prev, clockIn: newClockIn, clockOut: "" };
                        }
                        return { ...prev, clockIn: newClockIn };
                      });
                    }}
                    className="w-full px-4 py-2 rounded-lg border text-sm"
                    style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Clock Out (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => {
                      const clockOut = e.target.value;
                      setNewTimesheet(prev => {
                        const hours = clockOut && new Date(clockOut) > new Date(prev.clockIn)
                          ? calculateHours(prev.clockIn.replace('T', ' ').substring(0, 19), clockOut.replace('T', ' ').substring(0, 19))
                          : 0;
                        return { ...prev, clockOut: clockOut, hours };
                      });
                    }}
                    min={newTimesheet.clockIn}
                    className="w-full px-4 py-2 rounded-lg border text-sm"
                    style={{ backgroundColor: lightCardBg, borderColor: lightBorder, color: lightText }}
                  />
                </div>
              </div>
              {newTimesheet.clockOut && (
                <div>
                  <label className="block text-sm font-semibold mb-2" style={{ color: lightText }}>
                    Hours: <span style={{ color: "var(--accent)" }}>{newTimesheet.hours.toFixed(2)}</span>
                  </label>
                </div>
              )}
              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditTimesheetModal(false);
                    setSelectedTimesheetForEdit(null);
                    setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                  }}
                  className="flex-1 px-4 py-2 rounded-lg font-semibold border transition-all"
                  style={{ borderColor: lightBorder, color: lightText }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = lightBg;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 rounded-lg font-semibold transition-all"
                  style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = "0.9"}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = "1"}
                >
                  Update Timesheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
