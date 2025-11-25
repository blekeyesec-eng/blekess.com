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
  const [statusFilter, setStatusFilter] = useState<string>("all");;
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
      // Ensure that status is always "active" because NewGuard type restricts it
      status: "active"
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
        <div className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-4" style={{ color: lightText }}>QR Code Scanner</h2>
            
            {/* Site Selection */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                Select Site <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <select
                value={siteId || ""}
                onChange={(e) => setSiteId(Number(e.target.value) || null)}
                className="w-full px-4 py-2 border rounded-lg"
                style={{ 
                  backgroundColor: lightCardBg, 
                  borderColor: lightBorder, 
                  color: lightText 
                }}
              >
                <option value="">-- Select Site --</option>
                {sites.map((site) => (
                  <option key={site.id} value={site.id}>
                    {site.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Manual QR Code Entry */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                Or Enter QR Code Manually
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && handleScan()}
                  placeholder="Enter QR code or employee code"
                  className="flex-1 px-4 py-2 border rounded-lg"
                  style={{ 
                    backgroundColor: lightCardBg, 
                    borderColor: lightBorder, 
                    color: lightText 
                  }}
                />
                <button
                  onClick={() => handleScan()}
                  disabled={isProcessingScan}
                  className="px-6 py-2 rounded-lg font-medium transition-all"
                  style={{
                    backgroundColor: isProcessingScan ? lightTextSecondary : "var(--accent)",
                    color: "#ffffff",
                    cursor: isProcessingScan ? "not-allowed" : "pointer",
                    opacity: isProcessingScan ? 0.6 : 1,
                  }}
                >
                  {isProcessingScan ? (
                    <>
                      <Loader2 size={16} className="inline-block animate-spin mr-2" />
                      Processing...
                    </>
                  ) : (
                    "Scan"
                  )}
                </button>
              </div>
            </div>

            {/* Camera Scanner */}
            <div className="mb-4">
              <div className="flex gap-2 mb-2">
                <button
                  onClick={startCamera}
                  disabled={scanning}
                  className="px-4 py-2 rounded-lg font-medium transition-all"
                  style={{
                    backgroundColor: scanning ? lightTextSecondary : "var(--accent)",
                    color: "#ffffff",
                    cursor: scanning ? "not-allowed" : "pointer",
                    opacity: scanning ? 0.6 : 1,
                  }}
                >
                  <Camera size={16} className="inline-block mr-2" />
                  {scanning ? "Scanning..." : "Start Camera"}
                </button>
                {scanning && (
                  <button
                    onClick={stopCamera}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "#ef4444",
                      color: "#ffffff",
                    }}
                  >
                    Stop Camera
                  </button>
                )}
              </div>
              <div id={qrCodeRegionId} style={{ minHeight: scanning ? "300px" : "0" }}></div>
            </div>

            {/* Error Message */}
            {scannerError && (
              <div className="mb-4 p-3 rounded-lg flex items-center gap-2" style={{ backgroundColor: "#fee2e2", color: "#991b1b" }}>
                <AlertCircle size={18} />
                <span>{scannerError}</span>
              </div>
            )}

            {/* Scan Result */}
            {scanResult && (
              <div
                className={`p-4 rounded-lg flex items-center gap-3 ${
                  scanResult.action === "clock_in" ? "bg-green-50" : "bg-blue-50"
                }`}
                style={{
                  backgroundColor: scanResult.action === "clock_in" ? "#f0fdf4" : "#eff6ff",
                  color: scanResult.action === "clock_in" ? "#166534" : "#1e40af",
                }}
              >
                {scanResult.action === "clock_in" ? (
                  <CheckCircle size={24} />
                ) : (
                  <Clock size={24} />
                )}
                <div>
                  <div className="font-semibold">{scanResult.message}</div>
                  <div className="text-sm">{scanResult.time}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Timesheets View */}
      {view === "timesheets" && (
        <div>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm" style={{ color: lightTextSecondary }}>Total Hours Today</p>
                  <p className="text-2xl font-bold" style={{ color: lightText }}>{stats.totalHours.toFixed(1)}</p>
                </div>
                <Clock size={32} style={{ color: "var(--accent)" }} />
              </div>
            </div>
            <div className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm" style={{ color: lightTextSecondary }}>Active Guards</p>
                  <p className="text-2xl font-bold" style={{ color: lightText }}>{stats.activeGuards}</p>
                </div>
                <User size={32} style={{ color: "var(--accent)" }} />
              </div>
            </div>
            <div className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm" style={{ color: lightTextSecondary }}>Pending Approval</p>
                  <p className="text-2xl font-bold" style={{ color: lightText }}>{stats.pendingApproval}</p>
                </div>
                <Calendar size={32} style={{ color: "var(--accent)" }} />
              </div>
            </div>
            <div className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm" style={{ color: lightTextSecondary }}>Missed Check-ins</p>
                  <p className="text-2xl font-bold" style={{ color: lightText }}>{stats.missedCheckins}</p>
                </div>
                <AlertCircle size={32} style={{ color: "#ef4444" }} />
              </div>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="card mb-6" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by guard name, site, or time..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg"
                  style={{ 
                    backgroundColor: lightCardBg, 
                    borderColor: lightBorder, 
                    color: lightText 
                  }}
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 border rounded-lg"
                  style={{ 
                    backgroundColor: lightCardBg, 
                    borderColor: lightBorder, 
                    color: lightText 
                  }}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
                <button
                  onClick={handleExportTimesheets}
                  className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "#ffffff",
                  }}
                >
                  <Download size={16} />
                  Export CSV
                </button>
                <button
                  onClick={() => setShowAddTimesheetModal(true)}
                  className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "#ffffff",
                  }}
                >
                  <Plus size={16} />
                  Add Timesheet
                </button>
              </div>
            </div>
          </div>

          {/* Timesheets Table */}
          <div className="card overflow-x-auto" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <table className="w-full">
              <thead>
                <tr style={{ borderBottomColor: lightBorder }}>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Guard</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Site</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Clock In</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Clock Out</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Hours</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Status</th>
                  <th className="text-left py-3 px-4 font-semibold" style={{ color: lightText }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTimesheets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8" style={{ color: lightTextSecondary }}>
                      No timesheets found
                    </td>
                  </tr>
                ) : (
                  filteredTimesheets.map((timesheet) => (
                    <tr key={timesheet.id} style={{ borderBottomColor: lightBorder }}>
                      <td className="py-3 px-4" style={{ color: lightText }}>{timesheet.guardName}</td>
                      <td className="py-3 px-4" style={{ color: lightText }}>
                        <div className="flex items-center gap-1">
                          <MapPin size={14} />
                          {timesheet.siteName}
                        </div>
                      </td>
                      <td className="py-3 px-4" style={{ color: lightText }}>{timesheet.clockIn}</td>
                      <td className="py-3 px-4" style={{ color: lightText }}>{timesheet.clockOut || "—"}</td>
                      <td className="py-3 px-4" style={{ color: lightText }}>{timesheet.hours.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <span
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{
                            backgroundColor:
                              timesheet.status === "approved"
                                ? "#dcfce7"
                                : timesheet.status === "rejected"
                                ? "#fee2e2"
                                : "#fef3c7",
                            color:
                              timesheet.status === "approved"
                                ? "#166534"
                                : timesheet.status === "rejected"
                                ? "#991b1b"
                                : "#92400e",
                          }}
                        >
                          {timesheet.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedTimesheet(timesheet);
                              setShowTimesheetModal(true);
                            }}
                            className="p-1 rounded transition-all"
                            style={{ color: lightTextSecondary }}
                            title="View Details"
                          >
                            <Eye size={16} />
                          </button>
                          {timesheet.status === "pending" && (
                            <>
                              <button
                                onClick={() => handleApproveTimesheet(timesheet.id)}
                                className="p-1 rounded transition-all"
                                style={{ color: "#16a34a" }}
                                title="Approve"
                              >
                                <CheckCircle size={16} />
                              </button>
                              <button
                                onClick={() => handleRejectTimesheet(timesheet.id)}
                                className="p-1 rounded transition-all"
                                style={{ color: "#ef4444" }}
                                title="Reject"
                              >
                                <XCircle size={16} />
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => handleEditTimesheet(timesheet)}
                            className="p-1 rounded transition-all"
                            style={{ color: lightTextSecondary }}
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDeleteTimesheet(timesheet.id)}
                            className="p-1 rounded transition-all"
                            style={{ color: "#ef4444" }}
                            title="Delete"
                          >
                            <Trash2 size={16} />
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
          <div className="card mb-6" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="flex-1 relative">
                <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2" style={{ color: lightTextSecondary }} />
                <input
                  type="text"
                  value={guardSearchQuery}
                  onChange={(e) => setGuardSearchQuery(e.target.value)}
                  placeholder="Search guards by name or code..."
                  className="w-full pl-10 pr-4 py-2 border rounded-lg"
                  style={{ 
                    backgroundColor: lightCardBg, 
                    borderColor: lightBorder, 
                    color: lightText 
                  }}
                />
              </div>
              <button
                onClick={() => setShowAddGuardModal(true)}
                className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "#ffffff",
                }}
              >
                <Plus size={16} />
                Add Guard
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGuards.length === 0 ? (
              <div className="col-span-full text-center py-8" style={{ color: lightTextSecondary }}>
                No guards found
              </div>
            ) : (
              filteredGuards.map((guard) => (
                <div key={guard.id} className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold" style={{ color: lightText }}>{guard.name}</h3>
                      <p className="text-sm" style={{ color: lightTextSecondary }}>{guard.employeeCode}</p>
                    </div>
                    <span
                      className="px-2 py-1 rounded text-xs font-medium"
                      style={{
                        backgroundColor: guard.status === "active" ? "#dcfce7" : "#fee2e2",
                        color: guard.status === "active" ? "#166534" : "#991b1b",
                      }}
                    >
                      {guard.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handlePrintQR(guard)}
                      className="flex-1 px-3 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                      style={{
                        backgroundColor: "var(--accent)",
                        color: "#ffffff",
                      }}
                    >
                      <Printer size={16} />
                      Print QR
                    </button>
                    <button
                      onClick={() => handleEditGuard(guard)}
                      className="px-3 py-2 rounded-lg font-medium transition-all"
                      style={{
                        backgroundColor: lightBg,
                        color: lightText,
                        border: `1px solid ${lightBorder}`,
                      }}
                      title="Edit"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteGuard(guard.id)}
                      className="px-3 py-2 rounded-lg font-medium transition-all"
                      style={{
                        backgroundColor: "#fee2e2",
                        color: "#991b1b",
                      }}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sites View */}
      {view === "sites" && (
        <div>
          <div className="card mb-6" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
            <div className="flex justify-end">
              <button
                onClick={() => setShowAddSiteModal(true)}
                className="px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "#ffffff",
                }}
              >
                <Plus size={16} />
                Add Site
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sites.length === 0 ? (
              <div className="col-span-full text-center py-8" style={{ color: lightTextSecondary }}>
                No sites found
              </div>
            ) : (
              sites.map((site) => (
                <div key={site.id} className="card" style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold mb-2" style={{ color: lightText }}>{site.name}</h3>
                      <p className="text-sm flex items-start gap-1" style={{ color: lightTextSecondary }}>
                        <MapPin size={14} className="mt-0.5 flex-shrink-0" />
                        {site.address}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditSite(site)}
                      className="flex-1 px-3 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2"
                      style={{
                        backgroundColor: lightBg,
                        color: lightText,
                        border: `1px solid ${lightBorder}`,
                      }}
                    >
                      <Edit size={16} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteSite(site.id)}
                      className="px-3 py-2 rounded-lg font-medium transition-all"
                      style={{
                        backgroundColor: "#fee2e2",
                        color: "#991b1b",
                      }}
                      title="Delete"
                    >
                      <Trash2 size={16} />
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
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowTimesheetModal(false);
            setSelectedTimesheet(null);
          }}
        >
          <div
            className="card max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Timesheet Details</h2>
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
                <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Guard Name</label>
                <p className="mt-1" style={{ color: lightText }}>{selectedTimesheet.guardName}</p>
              </div>
              <div>
                <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Site</label>
                <p className="mt-1 flex items-center gap-1" style={{ color: lightText }}>
                  <MapPin size={14} />
                  {selectedTimesheet.siteName}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Location</label>
                <p className="mt-1" style={{ color: lightText }}>{selectedTimesheet.location || "N/A"}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Clock In</label>
                  <p className="mt-1" style={{ color: lightText }}>{selectedTimesheet.clockIn}</p>
                </div>
                <div>
                  <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Clock Out</label>
                  <p className="mt-1" style={{ color: lightText }}>{selectedTimesheet.clockOut || "—"}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Hours</label>
                  <p className="mt-1" style={{ color: lightText }}>{selectedTimesheet.hours.toFixed(2)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium" style={{ color: lightTextSecondary }}>Status</label>
                  <p className="mt-1">
                    <span
                      className="px-2 py-1 rounded text-xs font-medium"
                      style={{
                        backgroundColor:
                          selectedTimesheet.status === "approved"
                            ? "#dcfce7"
                            : selectedTimesheet.status === "rejected"
                            ? "#fee2e2"
                            : "#fef3c7",
                        color:
                          selectedTimesheet.status === "approved"
                            ? "#166534"
                            : selectedTimesheet.status === "rejected"
                            ? "#991b1b"
                            : "#92400e",
                      }}
                    >
                      {selectedTimesheet.status.toUpperCase()}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Guard Modal */}
      {showAddGuardModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowAddGuardModal(false);
            setNewGuard({ name: "", employeeCode: "", status: "active" });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Add Guard</h2>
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
            <form onSubmit={handleAddGuard}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Name <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newGuard.name}
                    onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Employee Code <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newGuard.employeeCode}
                    onChange={(e) => setNewGuard({ ...newGuard, employeeCode: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Status
                  </label>
                  <select
                    value={newGuard.status}
                    onChange={(e) => setNewGuard({ ...newGuard, status: e.target.value as "active" | "inactive" })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Add Guard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddGuardModal(false);
                      setNewGuard({ name: "", employeeCode: "", status: "active" });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Guard Modal */}
      {showEditGuardModal && selectedGuard && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEditGuardModal(false);
            setSelectedGuard(null);
            setNewGuard({ name: "", employeeCode: "", status: "active" });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Edit Guard</h2>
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
            <form onSubmit={handleUpdateGuard}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Name <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newGuard.name}
                    onChange={(e) => setNewGuard({ ...newGuard, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Employee Code <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newGuard.employeeCode}
                    onChange={(e) => setNewGuard({ ...newGuard, employeeCode: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Status
                  </label>
                  <select
                    value={newGuard.status}
                    onChange={(e) => setNewGuard({ ...newGuard, status: e.target.value as "active" | "inactive" })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Update Guard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditGuardModal(false);
                      setSelectedGuard(null);
                      setNewGuard({ name: "", employeeCode: "", status: "active" });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Site Modal */}
      {showAddSiteModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowAddSiteModal(false);
            setNewSite({ name: "", address: "" });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Add Site</h2>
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
            <form onSubmit={handleAddSite}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Site Name <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newSite.name}
                    onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Address <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <textarea
                    value={newSite.address}
                    onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    rows={3}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Add Site
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddSiteModal(false);
                      setNewSite({ name: "", address: "" });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Site Modal */}
      {showEditSiteModal && selectedSite && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEditSiteModal(false);
            setSelectedSite(null);
            setNewSite({ name: "", address: "" });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Edit Site</h2>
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
            <form onSubmit={handleUpdateSite}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Site Name <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={newSite.name}
                    onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Address <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <textarea
                    value={newSite.address}
                    onChange={(e) => setNewSite({ ...newSite, address: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    rows={3}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Update Site
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditSiteModal(false);
                      setSelectedSite(null);
                      setNewSite({ name: "", address: "" });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Timesheet Modal */}
      {showAddTimesheetModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowAddTimesheetModal(false);
            setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Add Timesheet</h2>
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
            <form onSubmit={handleAddTimesheet}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Guard <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    value={newTimesheet.guardId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  >
                    <option value="">-- Select Guard --</option>
                    {guards.map((guard) => (
                      <option key={guard.id} value={guard.id}>
                        {guard.name} ({guard.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Site <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    value={newTimesheet.siteId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  >
                    <option value="">-- Select Site --</option>
                    {sites.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Clock In <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockIn}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Clock Out
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                  />
                </div>
                {!newTimesheet.clockOut && (
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                      Hours (if clock out not set)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newTimesheet.hours}
                      onChange={(e) => setNewTimesheet({ ...newTimesheet, hours: Number(e.target.value) })}
                      className="w-full px-4 py-2 border rounded-lg"
                      style={{ 
                        backgroundColor: lightCardBg, 
                        borderColor: lightBorder, 
                        color: lightText 
                      }}
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Add Timesheet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddTimesheetModal(false);
                      setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Timesheet Modal */}
      {showEditTimesheetModal && selectedTimesheetForEdit && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setShowEditTimesheetModal(false);
            setSelectedTimesheetForEdit(null);
            setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
          }}
        >
          <div
            className="card max-w-md w-full"
            style={{ backgroundColor: lightCardBg, borderColor: lightBorder }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold" style={{ color: lightText }}>Edit Timesheet</h2>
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
            <form onSubmit={handleUpdateTimesheet}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Guard <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    value={newTimesheet.guardId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, guardId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  >
                    <option value="">-- Select Guard --</option>
                    {guards.map((guard) => (
                      <option key={guard.id} value={guard.id}>
                        {guard.name} ({guard.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Site <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <select
                    value={newTimesheet.siteId}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, siteId: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  >
                    <option value="">-- Select Site --</option>
                    {sites.map((site) => (
                      <option key={site.id} value={site.id}>
                        {site.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Clock In <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockIn}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockIn: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                    Clock Out
                  </label>
                  <input
                    type="datetime-local"
                    value={newTimesheet.clockOut}
                    onChange={(e) => setNewTimesheet({ ...newTimesheet, clockOut: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg"
                    style={{ 
                      backgroundColor: lightCardBg, 
                      borderColor: lightBorder, 
                      color: lightText 
                    }}
                  />
                </div>
                {!newTimesheet.clockOut && (
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: lightText }}>
                      Hours (if clock out not set)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={newTimesheet.hours}
                      onChange={(e) => setNewTimesheet({ ...newTimesheet, hours: Number(e.target.value) })}
                      className="w-full px-4 py-2 border rounded-lg"
                      style={{ 
                        backgroundColor: lightCardBg, 
                        borderColor: lightBorder, 
                        color: lightText 
                      }}
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "#ffffff",
                    }}
                  >
                    Update Timesheet
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditTimesheetModal(false);
                      setSelectedTimesheetForEdit(null);
                      setNewTimesheet({ guardId: "", siteId: "", clockIn: new Date().toISOString().slice(0, 16), clockOut: "", hours: 0 });
                    }}
                    className="px-4 py-2 rounded-lg font-medium transition-all"
                    style={{
                      backgroundColor: lightBg,
                      color: lightText,
                      border: `1px solid ${lightBorder}`,
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
