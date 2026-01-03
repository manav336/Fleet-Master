import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { 
  AppContextType, User, UserRole, Vehicle, Trip, Invoice, Message, TripStatus, PartyDetails, CompanySettings 
} from '../types';

// Initial Mock Data
const MOCK_ADMIN: User = {
  id: 'admin-1',
  username: 'admin',
  password: 'password',
  role: UserRole.ADMIN,
  name: 'Fleet Administrator',
  isActive: true
};

const MOCK_VEHICLES: Vehicle[] = [
  { id: 'v1', number: 'KA-01-AB-1234', type: 'Truck 10T', capacity: '10 Tons', status: 'AVAILABLE' },
  { id: 'v2', number: 'MH-04-XY-9876', type: 'Van', capacity: '1.5 Tons', status: 'ON_TRIP' },
];

const MOCK_DRIVERS: User[] = [
  { id: 'd1', username: 'driver1', password: '123', role: UserRole.DRIVER, name: 'John Doe', isActive: true, avatar: 'https://picsum.photos/200' },
  { id: 'd2', username: 'driver2', password: '123', role: UserRole.DRIVER, name: 'Jane Smith', isActive: true, avatar: 'https://picsum.photos/201' },
];

const MOCK_TRIPS: Trip[] = [
  {
    id: 't1',
    date: '2023-10-26',
    fromLocation: 'Warehouse A',
    toLocation: 'City Center Mall',
    quantity: 50,
    amount: 500,
    driverId: 'd1',
    driverName: 'John Doe',
    vehicleId: 'v1',
    vehicleNumber: 'KA-01-AB-1234',
    status: TripStatus.COMPLETED,
    partyName: 'Retail Corp',
    timeline: [
        { status: TripStatus.ASSIGNED, timestamp: Date.now() - 10000000 },
        { status: TripStatus.COMPLETED, timestamp: Date.now() - 8000000 }
    ]
  },
  {
    id: 't2',
    date: '2023-10-27',
    fromLocation: 'Factory B',
    toLocation: 'Port Dock 4',
    quantity: 120,
    amount: 1500,
    driverId: 'd2',
    driverName: 'Jane Smith',
    vehicleId: 'v2',
    vehicleNumber: 'MH-04-XY-9876',
    status: TripStatus.ASSIGNED,
    partyName: 'Export Ltd',
    timeline: [
        { status: TripStatus.ASSIGNED, timestamp: Date.now() }
    ]
  },
  {
    id: 't3',
    date: '2023-10-28',
    fromLocation: 'North Logistics Hub',
    toLocation: 'SuperMart Sector 4',
    quantity: 80,
    amount: 950,
    driverId: 'd1',
    driverName: 'John Doe',
    vehicleId: 'v1',
    vehicleNumber: 'KA-01-AB-1234',
    status: TripStatus.COMPLETED,
    partyName: 'SuperMart Inc',
    timeline: [
        { status: TripStatus.ASSIGNED, timestamp: Date.now() - 600000 },
        { status: TripStatus.COMPLETED, timestamp: Date.now() - 100000 }
    ]
  },
  {
    id: 't4',
    date: '2023-10-29',
    fromLocation: 'Steel Factory',
    toLocation: 'Construction Site B',
    quantity: 15,
    amount: 3200,
    driverId: 'd2',
    driverName: 'Jane Smith',
    vehicleId: 'v2',
    vehicleNumber: 'MH-04-XY-9876',
    status: TripStatus.COMPLETED,
    partyName: 'BuildRight Construction',
    timeline: [
        { status: TripStatus.ASSIGNED, timestamp: Date.now() - 500000 },
        { status: TripStatus.COMPLETED, timestamp: Date.now() - 50000 }
    ]
  },
  {
    id: 't5',
    date: '2023-10-30',
    fromLocation: 'Grain Market',
    toLocation: 'City Bakery',
    quantity: 200,
    amount: 600,
    driverId: 'd1',
    driverName: 'John Doe',
    vehicleId: 'v1',
    vehicleNumber: 'KA-01-AB-1234',
    status: TripStatus.COMPLETED,
    partyName: 'City Bakery House',
    timeline: [
        { status: TripStatus.ASSIGNED, timestamp: Date.now() - 400000 },
        { status: TripStatus.COMPLETED, timestamp: Date.now() - 20000 }
    ]
  }
];

const DEFAULT_COMPANY: CompanySettings = {
  name: 'Manav Transport',
  address: 'nahari village , mukul garden , Shri Ram Colony',
  contact: '8295813881 | Email: mr8295813881@gmail.com',
  gstin: '',
  bankName: '',
  accountNumber: '',
  ifscCode: ''
};

const FleetContext = createContext<AppContextType | undefined>(undefined);

export const FleetProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // State initialization
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    const saved = localStorage.getItem('vehicles');
    return saved ? JSON.parse(saved) : MOCK_VEHICLES;
  });

  const [drivers, setDrivers] = useState<User[]>(() => {
    const saved = localStorage.getItem('drivers');
    return saved ? JSON.parse(saved) : MOCK_DRIVERS;
  });

  const [admins, setAdmins] = useState<User[]>(() => {
    const saved = localStorage.getItem('admins');
    return saved ? JSON.parse(saved) : [MOCK_ADMIN];
  });

  const [trips, setTrips] = useState<Trip[]>(() => {
    const saved = localStorage.getItem('trips');
    return saved ? JSON.parse(saved) : MOCK_TRIPS;
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem('invoices');
    return saved ? JSON.parse(saved) : [];
  });

  const [savedParties, setSavedParties] = useState<Record<string, PartyDetails>>(() => {
    const saved = localStorage.getItem('savedParties');
    return saved ? JSON.parse(saved) : {};
  });

  const [companySettings, setCompanySettings] = useState<CompanySettings>(() => {
    const saved = localStorage.getItem('companySettings');
    return saved ? JSON.parse(saved) : DEFAULT_COMPANY;
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem('messages');
    return saved ? JSON.parse(saved) : [];
  });

  // Cloud State
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);

  // Sync Control Refs
  const isRemoteUpdate = useRef(false);
  const lastChangeTime = useRef(Date.now());
  const syncTimeoutRef = useRef<any>(null);

  // Persistence Effects (Local Storage)
  useEffect(() => localStorage.setItem('currentUser', JSON.stringify(currentUser)), [currentUser]);
  useEffect(() => localStorage.setItem('vehicles', JSON.stringify(vehicles)), [vehicles]);
  useEffect(() => localStorage.setItem('drivers', JSON.stringify(drivers)), [drivers]);
  useEffect(() => localStorage.setItem('admins', JSON.stringify(admins)), [admins]);
  useEffect(() => localStorage.setItem('trips', JSON.stringify(trips)), [trips]);
  useEffect(() => localStorage.setItem('invoices', JSON.stringify(invoices)), [invoices]);
  useEffect(() => localStorage.setItem('savedParties', JSON.stringify(savedParties)), [savedParties]);
  useEffect(() => localStorage.setItem('companySettings', JSON.stringify(companySettings)), [companySettings]);
  useEffect(() => localStorage.setItem('messages', JSON.stringify(messages)), [messages]);

  // --- AUDIO SYNTHESIZER ---
  const playNotification = useCallback((type: 'MESSAGE' | 'ALERT' | 'SUCCESS') => {
    try {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioContext) return;
        
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'MESSAGE') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(110, now + 0.5);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'ALERT') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.setValueAtTime(150, now + 0.1);
            osc.frequency.setValueAtTime(0, now + 0.15); // pause
            osc.frequency.setValueAtTime(150, now + 0.2); // beep 2
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0.1, now + 0.4);
            gain.gain.linearRampToValueAtTime(0, now + 0.5);
            osc.start(now);
            osc.stop(now + 0.5);
        } else if (type === 'SUCCESS') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.linearRampToValueAtTime(660, now + 0.1);
            osc.frequency.linearRampToValueAtTime(880, now + 0.2);
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.1, now + 0.1);
            gain.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch (e) {
        // console.warn("Audio play failed", e);
    }
  }, []);

  // --- CLOUD SYNC LOGIC ---

  const isValidUrl = (url: string) => {
    if (!url) return false;
    try {
      new URL(url);
      return url.startsWith('http');
    } catch (e) {
      return false;
    }
  };

  // 1. Core Upload Function
  const syncToCloud = useCallback(async () => {
    if (!companySettings.cloudSyncUrl || !isValidUrl(companySettings.cloudSyncUrl)) return;
    setIsSyncing(true);
    try {
        const payload = {
            vehicles, drivers, admins, trips, invoices, savedParties, companySettings, messages
        };
        
        await fetch(companySettings.cloudSyncUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        setLastSyncTime(Date.now());
    } catch (error) {
        // Silently fail on auto-sync network errors to prevent console spam
        console.debug("Sync failed", error);
    } finally {
        setIsSyncing(false);
    }
  }, [vehicles, drivers, admins, trips, invoices, savedParties, companySettings, messages]);

  // 2. Core Download Function
  const loadBackupData = (backup: any, silent = false) => {
    if (!backup || !backup.data) {
        if (!silent) alert("Invalid backup file format");
        return;
    }
    const { data } = backup;
    
    // Mark as remote update so we don't trigger auto-save immediately
    if (silent) isRemoteUpdate.current = true;

    // Bulk Update
    if (data.vehicles) setVehicles(data.vehicles);
    if (data.drivers) setDrivers(data.drivers);
    if (data.admins) setAdmins(data.admins);
    if (data.trips) setTrips(data.trips);
    if (data.invoices) setInvoices(data.invoices);
    if (data.savedParties) setSavedParties(data.savedParties);
    if (data.companySettings) setCompanySettings(data.companySettings);
    if (data.messages) setMessages(data.messages);

    if (!silent) {
        alert("Data loaded successfully! Page will refresh.");
        window.location.reload();
    }
  };

  const fetchFromCloud = useCallback(async (silent = false) => {
    if (!companySettings.cloudSyncUrl || !isValidUrl(companySettings.cloudSyncUrl)) {
        if (!silent) alert("Please configure a valid Google Script URL in settings.");
        return;
    }
    setIsSyncing(true);
    try {
        const response = await fetch(companySettings.cloudSyncUrl);
        if (!response.ok) throw new Error("Network response was not ok");
        
        const data = await response.json();
        
        if (data && data.vehicles) {
            loadBackupData({ data }, silent);
        } else if (!silent) {
            alert("Invalid Data from Cloud");
        }
    } catch (error) {
        if (!silent) {
            console.warn("Manual Fetch failed", error);
            const msg = error instanceof Error ? error.message : "Unknown Error";
            alert(`Unable to load data.\nError: ${msg}\n\nPlease check:\n1. Internet Connection\n2. Google Script URL is correct\n3. Script is deployed as 'Web App' with access 'Anyone'`);
        } 
        // In silent mode, we swallow the error to prevent console spam during polling
    } finally {
        setIsSyncing(false);
    }
  }, [companySettings.cloudSyncUrl]);

  // 3. AUTO-LOAD ON STARTUP
  useEffect(() => {
    if (companySettings.cloudSyncUrl && companySettings.autoSync && isValidUrl(companySettings.cloudSyncUrl)) {
        console.log("Initial load from cloud...");
        fetchFromCloud(true);
    }
  }, []); 

  // 4. AUTO-SYNC (SAVE) ON DATA CHANGE
  useEffect(() => {
      if (!companySettings.cloudSyncUrl || !companySettings.autoSync) return;

      if (isRemoteUpdate.current) {
          // Prevent echo: If data just came from cloud, don't save it back immediately
          isRemoteUpdate.current = false;
          return;
      }

      // Track last local change time to pause polling
      lastChangeTime.current = Date.now();

      // Clear existing timeout
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);

      // Debounce 2 seconds (Fast Sync)
      syncTimeoutRef.current = setTimeout(() => {
          if (isValidUrl(companySettings.cloudSyncUrl || '')) {
              console.log("Auto-save triggered...");
              syncToCloud();
          }
      }, 2000);

      return () => {
          if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      };
  }, [vehicles, drivers, admins, trips, invoices, savedParties, messages, companySettings, syncToCloud]);

  // 5. AUTO-LOAD (POLL) LOOP
  useEffect(() => {
    if (!companySettings.cloudSyncUrl || !companySettings.autoSync) return;

    const interval = setInterval(() => {
        // Smart Polling:
        // Only load if user hasn't typed/changed anything in last 5 seconds
        // This prevents overwriting active work
        const timeSinceLastChange = Date.now() - lastChangeTime.current;
        
        if (!isSyncing && timeSinceLastChange > 5000 && isValidUrl(companySettings.cloudSyncUrl || '')) {
            // console.log("Auto-poll triggered...");
            fetchFromCloud(true);
        }
    }, 4000); // Check every 4 seconds

    return () => clearInterval(interval);
  }, [companySettings.cloudSyncUrl, companySettings.autoSync, isSyncing, fetchFromCloud]);


  // Auth Methods
  const login = async (u: string, p: string, r: UserRole): Promise<boolean> => {
    await new Promise(res => setTimeout(res, 500));
    if (r === UserRole.ADMIN) {
      const admin = admins.find(a => a.username === u && a.password === p && a.isActive);
      if (admin) {
        setCurrentUser(admin);
        return true;
      }
    } else {
      const driver = drivers.find(d => d.username === u && d.password === p && d.isActive);
      if (driver) {
        setCurrentUser(driver);
        return true;
      }
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('currentUser');
  };

  // Data Actions
  const addVehicle = (v: Omit<Vehicle, 'id'>) => {
    setVehicles(prev => [...prev, { ...v, id: crypto.randomUUID() }]);
  };

  const updateVehicle = (v: Vehicle) => {
    setVehicles(prev => prev.map(item => item.id === v.id ? v : item));
  };

  const deleteVehicle = (id: string) => {
    setVehicles(prev => prev.filter(v => v.id !== id));
  };

  const addDriver = (d: Omit<User, 'id'>) => {
    setDrivers(prev => [...prev, { ...d, id: crypto.randomUUID() }]);
  };

  const updateDriver = (d: User) => {
    setDrivers(prev => prev.map(item => item.id === d.id ? d : item));
    if (currentUser && currentUser.id === d.id) {
        setCurrentUser(d);
    }
  };

  const deleteDriver = (id: string) => {
    setDrivers(prev => prev.filter(d => d.id !== id));
  };

  const addAdmin = (a: Omit<User, 'id'>) => {
    setAdmins(prev => [...prev, { ...a, id: crypto.randomUUID() }]);
  };

  const updateAdmin = (a: User) => {
    setAdmins(prev => prev.map(item => item.id === a.id ? a : item));
    if (currentUser && currentUser.id === a.id) {
        setCurrentUser(a);
    }
  };

  const deleteAdmin = (id: string) => {
    setAdmins(prev => prev.filter(a => a.id !== id));
  };

  const addTrip = (t: Omit<Trip, 'id' | 'status' | 'timeline'>) => {
    const newTrip: Trip = {
      ...t,
      id: crypto.randomUUID(),
      status: TripStatus.ASSIGNED,
      timeline: [{ status: TripStatus.ASSIGNED, timestamp: Date.now() }]
    };
    setTrips(prev => [...prev, newTrip]);
    // Also update vehicle status
    const vehicle = vehicles.find(v => v.id === t.vehicleId);
    if (vehicle) updateVehicle({ ...vehicle, status: 'ON_TRIP' });
  };

  const updateTrip = (updatedTrip: Trip) => {
    setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
  };

  const updateTripStatus = (id: string, status: TripStatus, note?: string) => {
    setTrips(prev => prev.map(t => {
      if (t.id !== id) return t;
      const newTimeline = [...t.timeline, { status, timestamp: Date.now(), note }];
      if (status === TripStatus.COMPLETED || status === TripStatus.CANCELLED) {
        setVehicles(vs => vs.map(v => v.id === t.vehicleId ? { ...v, status: 'AVAILABLE' } : v));
      }
      return { ...t, status, timeline: newTimeline };
    }));
  };

  const reportTripIssue = (id: string, issue: string) => {
    setTrips(prev => prev.map(t => t.id === id ? { ...t, reportIssue: issue } : t));
    const trip = trips.find(t => t.id === id);
    if (trip) {
      sendMessage({
        senderId: trip.driverId,
        senderName: trip.driverName,
        receiverId: 'admin',
        text: `🚨 ISSUE REPORTED for Trip #${id.slice(0,4)}: ${issue}`,
        attachmentType: undefined
      });
    }
  };

  const storeTripData = (ids: string[]) => {
    setTrips(prev => prev.map(t => ids.includes(t.id) ? { ...t, status: TripStatus.STORED } : t));
  };

  const savePartyDetails = (details: PartyDetails) => {
    setSavedParties(prev => ({ ...prev, [details.partyName]: details }));
  };

  const updateCompanySettings = (settings: CompanySettings) => {
    setCompanySettings(settings);
  };

  const createInvoice = (invoice: Invoice) => {
    setInvoices(prev => [...prev, invoice]);
  };

  const updateInvoice = (updatedInvoice: Invoice) => {
    setInvoices(prev => prev.map(inv => inv.id === updatedInvoice.id ? updatedInvoice : inv));
  };

  const sendMessage = (m: Omit<Message, 'id' | 'timestamp' | 'read'>) => {
    setMessages(prev => [...prev, { ...m, id: crypto.randomUUID(), timestamp: Date.now(), read: false }]);
  };

  const markAsRead = (senderId: string, receiverId: string) => {
    setMessages(prev => prev.map(m => {
        if (m.senderId === senderId && m.receiverId === receiverId && !m.read) {
            return { ...m, read: true };
        }
        return m;
    }));
  };

  return (
    <FleetContext.Provider value={{
      currentUser, login, logout,
      vehicles, drivers, admins, trips, invoices, messages, savedParties, companySettings,
      addVehicle, updateVehicle, deleteVehicle,
      addDriver, updateDriver, deleteDriver,
      addAdmin, updateAdmin, deleteAdmin,
      addTrip, updateTrip, updateTripStatus, reportTripIssue, storeTripData,
      createInvoice, updateInvoice, savePartyDetails, updateCompanySettings,
      sendMessage, markAsRead,
      loadBackupData, playNotification,
      syncToCloud, fetchFromCloud, isSyncing, lastSyncTime
    }}>
      {children}
    </FleetContext.Provider>
  );
};

export const useFleet = () => {
  const context = useContext(FleetContext);
  if (!context) throw new Error("useFleet must be used within FleetProvider");
  return context;
};