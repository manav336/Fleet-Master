
export enum UserRole {
  ADMIN = 'ADMIN',
  DRIVER = 'DRIVER',
}

export interface User {
  id: string;
  username: string;
  password?: string;
  role: UserRole;
  name: string;
  avatar?: string;
  isActive: boolean;
}

export interface Vehicle {
  id: string;
  number: string;
  type: string;
  capacity: string;
  status: 'AVAILABLE' | 'ON_TRIP' | 'MAINTENANCE';
}

export enum TripStatus {
  ASSIGNED = 'ASSIGNED',
  STARTED = 'STARTED',
  AT_PICKUP = 'AT_PICKUP',
  PICKED_UP = 'PICKED_UP',
  AT_DROP = 'AT_DROP',
  DROPPED = 'DROPPED',
  COMPLETED = 'COMPLETED',
  STORED = 'STORED',
  CANCELLED = 'CANCELLED',
}

export interface TripTimeline {
  status: TripStatus;
  timestamp: number;
  note?: string;
}

export interface Trip {
  id: string;
  date: string;
  fromLocation: string;
  toLocation: string;
  quantity: number;
  amount: number;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehicleNumber: string;
  status: TripStatus;
  partyName: string;
  timeline: TripTimeline[];
  reportIssue?: string;
}

export interface PartyDetails {
  partyName: string;
  address: string;
  gstin: string;
  mobile: string;
}

export interface CompanySettings {
  name: string;
  address: string;
  contact: string;
  gstin: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  // Cloud Config
  cloudSyncUrl?: string;
  autoSync?: boolean;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  vehicleNumber: string; // Added specific vehicle number for invoice
  
  // Sender Details (Snapshot at time of creation)
  companyName: string;
  companyAddress: string;
  companyContact: string;
  companyGstin: string;
  companyBankName: string;
  companyAccountNumber: string;
  companyIfscCode: string;

  // Bill To Details
  partyName: string;
  partyAddress: string;
  partyGstin: string;
  partyMobile: string; // Added
  placeOfSupply: string;

  // Data
  tripIds: string[];
  totalQuantity: number;
  totalAmount: number;
  
  // Tax & status
  taxType: 'IGST' | 'CGST_SGST'; // Simplified selector
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  
  status: 'GENERATED' | 'PAID';
}

export interface Message {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  text: string;
  attachmentType?: 'IMAGE' | 'PDF';
  attachmentUrl?: string;
  timestamp: number;
  read: boolean;
}

export interface AppContextType {
  currentUser: User | null;
  login: (u: string, p: string, r: UserRole) => Promise<boolean>;
  logout: () => void;
  
  // Data
  vehicles: Vehicle[];
  drivers: User[];
  admins: User[]; // Added admins list
  trips: Trip[];
  invoices: Invoice[];
  messages: Message[];
  savedParties: Record<string, PartyDetails>; // Persistence
  companySettings: CompanySettings; // Persistence for Sender info

  // Actions
  addVehicle: (v: Omit<Vehicle, 'id'>) => void;
  updateVehicle: (v: Vehicle) => void;
  deleteVehicle: (id: string) => void;
  
  addDriver: (d: Omit<User, 'id'>) => void;
  updateDriver: (d: User) => void;
  deleteDriver: (id: string) => void;
  
  addAdmin: (a: Omit<User, 'id'>) => void; // Added
  updateAdmin: (a: User) => void; // Added
  deleteAdmin: (id: string) => void;
  
  addTrip: (t: Omit<Trip, 'id' | 'status' | 'timeline'>) => void;
  updateTrip: (t: Trip) => void;
  updateTripStatus: (id: string, status: TripStatus, note?: string) => void;
  reportTripIssue: (id: string, issue: string) => void;
  storeTripData: (ids: string[]) => void;

  createInvoice: (data: Invoice) => void;
  updateInvoice: (invoice: Invoice) => void;
  savePartyDetails: (details: PartyDetails) => void;
  updateCompanySettings: (settings: CompanySettings) => void;
  
  sendMessage: (m: Omit<Message, 'id' | 'timestamp' | 'read'>) => void;
  markAsRead: (senderId: string, receiverId: string) => void; // Added
  
  loadBackupData: (data: any) => void; // Added function signature
  playNotification: (type: 'MESSAGE' | 'ALERT' | 'SUCCESS') => void; // Added Sound Function
  
  // Cloud
  syncToCloud: () => Promise<void>;
  fetchFromCloud: () => Promise<void>;
  isSyncing: boolean;
  lastSyncTime: number | null;
}
