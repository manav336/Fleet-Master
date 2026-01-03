import React, { useState, useRef, useEffect } from 'react';
import { useFleet } from '../../context/FleetContext';
import { VehicleManager, DriverManager } from './VehicleDriverMgr';
import { TripManager, TDCManager, InvoiceModule } from './TripInvoiceMgr';
import { UserManagement } from './UserManagement';
import { ChatSystem } from '../ChatSystem';
import { 
  LayoutDashboard, Truck, Users, Map, FileCheck, FileText, Database, Settings, LogOut, MessageSquare, Download, Upload, AlertTriangle, Bell, X, Menu, Cloud, RefreshCw, Zap
} from 'lucide-react';
import { UserRole } from '../../types';

export const AdminLayout: React.FC = () => {
  const { 
    logout, 
    drivers, 
    vehicles, 
    admins, 
    trips, 
    invoices, 
    savedParties, 
    companySettings,
    updateCompanySettings,
    messages,
    loadBackupData,
    playNotification,
    syncToCloud, fetchFromCloud, isSyncing, lastSyncTime
  } = useFleet();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [settingsView, setSettingsView] = useState<'users' | 'general' | 'notifications'>('users');
  const [chatDriver, setChatDriver] = useState<string | null>(null);
  
  // Mobile Sidebar State
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Notification State
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Reset System State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetTimer, setResetTimer] = useState(10);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const prevMsgCountRef = useRef(messages.length);
  const prevIssueCountRef = useRef(trips.filter(t => t.reportIssue).length);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'vehicles', label: 'Vehicles', icon: Truck },
    { id: 'drivers', label: 'Drivers', icon: Users },
    { id: 'trips', label: 'Trips Mgmt', icon: Map },
    { id: 'tdc', label: 'TDC', icon: FileCheck },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'datastore', label: 'DataStore', icon: Database },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Sound Effects Listeners
  useEffect(() => {
    // Check for new messages
    if (messages.length > prevMsgCountRef.current) {
        const lastMsg = messages[messages.length - 1];
        // Only play sound if message is FOR admin and NOT sent by admin
        if (lastMsg.receiverId === 'admin' && lastMsg.senderId !== 'admin') {
            playNotification('MESSAGE');
        }
    }
    prevMsgCountRef.current = messages.length;

    // Check for new issues
    const currentIssues = trips.filter(t => t.reportIssue).length;
    if (currentIssues > prevIssueCountRef.current) {
        playNotification('ALERT');
    }
    prevIssueCountRef.current = currentIssues;

  }, [messages, trips, playNotification]);

  // Close sidebar when clicking a menu item on mobile
  const handleMenuClick = (id: string) => {
    setActiveTab(id);
    setIsSidebarOpen(false);
  };

  // Reset Timer Logic
  useEffect(() => {
    let interval: any;
    if (showResetModal && resetTimer > 0) {
      interval = setInterval(() => {
        setResetTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showResetModal, resetTimer]);

  const handleBackup = () => {
    const backupData = {
      meta: {
        timestamp: Date.now(),
        date: new Date().toISOString(),
        version: '1.0',
        system: 'FleetMaster Pro'
      },
      data: {
        vehicles,
        drivers,
        admins,
        trips,
        invoices,
        savedParties,
        companySettings,
        messages
      }
    };

    const dataStr = JSON.stringify(backupData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `fleet_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const result = event.target?.result;
        if (typeof result === 'string') {
            try {
                const json = JSON.parse(result);
                loadBackupData(json);
            } catch (err) {
                alert("Failed to parse backup file. Please ensure it is a valid JSON file.");
            }
        }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleResetClick = () => {
    setShowResetModal(true);
    setResetTimer(10);
  };

  const confirmReset = () => {
    localStorage.clear();
    window.location.reload();
  };

  // Notification Logic
  const issueTrips = trips.filter(t => t.reportIssue).reverse();
  const unreadMessages = messages.filter(m => !m.read && m.receiverId === 'admin');
  const unreadSenders: string[] = Array.from(new Set(unreadMessages.map(m => m.senderId)));
  const hasNotifications = issueTrips.length > 0 || unreadMessages.length > 0;

  const handleMessageNotificationClick = (senderId: string) => {
      setActiveTab('dashboard');
      setChatDriver(senderId);
      setShowNotifications(false);
  };

  const renderSettingsContent = () => {
    switch (settingsView) {
      case 'users':
        return <UserManagement />;
      case 'general':
        return (
            <div className="bg-white rounded-lg shadow border overflow-hidden">
                <div className="p-6 border-b bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-800">System Preferences</h3>
                    <p className="text-sm text-gray-500">Manage company details and system defaults.</p>
                </div>
                <div className="p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Company Name</label>
                            <input className="w-full border p-2 rounded" value={companySettings.name} onChange={e => updateCompanySettings({...companySettings, name: e.target.value})} />
                        </div>
                         <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Contact Info</label>
                            <input className="w-full border p-2 rounded" value={companySettings.contact} onChange={e => updateCompanySettings({...companySettings, contact: e.target.value})} />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-gray-500 mb-1">Address</label>
                            <input className="w-full border p-2 rounded" value={companySettings.address} onChange={e => updateCompanySettings({...companySettings, address: e.target.value})} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">GSTIN</label>
                            <input className="w-full border p-2 rounded" value={companySettings.gstin} onChange={e => updateCompanySettings({...companySettings, gstin: e.target.value})} />
                        </div>
                    </div>
                    
                    <div className="pt-4 border-t">
                        <h4 className="font-bold text-gray-700 mb-3">Bank Details (Default)</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Bank Name</label>
                                <input className="w-full border p-2 rounded" value={companySettings.bankName} onChange={e => updateCompanySettings({...companySettings, bankName: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Account No</label>
                                <input className="w-full border p-2 rounded" value={companySettings.accountNumber} onChange={e => updateCompanySettings({...companySettings, accountNumber: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">IFSC</label>
                                <input className="w-full border p-2 rounded" value={companySettings.ifscCode} onChange={e => updateCompanySettings({...companySettings, ifscCode: e.target.value})} />
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 border-t">
                        <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><Cloud size={18}/> Free Cloud Sync (Google Sheets)</h4>
                        <p className="text-xs text-gray-500 mb-3">
                           To enable free cloud storage, create a Google Apps Script that accepts POST requests and returns your data. 
                           Paste the <strong>Web App URL</strong> below.
                        </p>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Google Apps Script Web App URL</label>
                            <input 
                                className="w-full border p-2 rounded bg-slate-50 font-mono text-xs" 
                                placeholder="https://script.google.com/macros/s/..." 
                                value={companySettings.cloudSyncUrl || ''} 
                                onChange={e => updateCompanySettings({...companySettings, cloudSyncUrl: e.target.value})} 
                            />
                        </div>

                        <label className="flex items-center gap-2 mt-3 cursor-pointer p-2 hover:bg-slate-50 rounded border border-transparent hover:border-slate-200 transition-colors">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center ${companySettings.autoSync ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'}`}>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={companySettings.autoSync || false}
                                    onChange={e => updateCompanySettings({...companySettings, autoSync: e.target.checked})}
                                />
                                {companySettings.autoSync && <Zap size={12} className="text-white fill-white"/>}
                            </div>
                            <div>
                                <span className="text-sm font-bold text-gray-700 block">Enable Auto-Sync & Load</span>
                                <span className="text-xs text-gray-400 block">Saves changes every 2s. Polling every 4s (paused when typing).</span>
                            </div>
                        </label>

                        <div className="mt-4 flex gap-2">
                             <button 
                                onClick={() => syncToCloud()}
                                disabled={isSyncing || !companySettings.cloudSyncUrl}
                                className="px-4 py-2 bg-blue-600 text-white rounded font-bold text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                             >
                                <Upload size={16}/> Sync Now
                             </button>
                             <button 
                                onClick={() => fetchFromCloud()}
                                disabled={isSyncing || !companySettings.cloudSyncUrl}
                                className="px-4 py-2 bg-green-600 text-white rounded font-bold text-sm hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                             >
                                <Download size={16}/> Load from Cloud
                             </button>
                        </div>
                    </div>
                </div>
            </div>
        );
      case 'notifications':
         return (
             <div className="bg-white rounded-lg shadow border p-6">
                 <h3 className="text-lg font-bold text-gray-800 mb-4">Notification Preferences</h3>
                 <div className="space-y-4">
                    {['Email Alerts for Trip Completion', 'Desktop Notifications for Messages', 'Weekly Report Digest', 'Driver Status Alerts'].map((label, i) => (
                        <label key={i} className="flex items-center gap-3 p-3 border rounded hover:bg-gray-50 cursor-pointer">
                            <input type="checkbox" className="w-5 h-5 text-blue-600 rounded" defaultChecked={i < 2} />
                            <span className="text-gray-700 font-medium">{label}</span>
                        </label>
                    ))}
                 </div>
             </div>
         );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 relative overflow-hidden">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:inset-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2"><Truck className="text-blue-500"/> FleetMaster</h2>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X size={24} />
          </button>
        </div>
        <p className="px-6 py-2 text-[10px] text-slate-500 uppercase font-bold tracking-widest">Navigation</p>
        <nav className="flex-1 overflow-y-auto py-2">
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => handleMenuClick(item.id)}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-colors ${
                activeTab === item.id ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-700">
          <button onClick={logout} className="w-full flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-red-400 transition-colors">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Header */}
        <header className="bg-white border-b px-4 lg:px-8 py-4 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg lg:hidden"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg lg:text-2xl font-bold text-gray-800 truncate">
              {menuItems.find(i => i.id === activeTab)?.label}
            </h1>
          </div>
          
          <div className="flex items-center gap-2 lg:gap-4">
             {/* Cloud Sync Status */}
             {companySettings.cloudSyncUrl && (
                 <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-bold border border-blue-100">
                    <Cloud size={14}/>
                    {isSyncing ? 'Syncing...' : 'Cloud Linked'}
                    {lastSyncTime && <span className="text-[10px] opacity-70">({new Date(lastSyncTime).toLocaleTimeString()})</span>}
                 </div>
             )}

             {/* Notifications */}
             <div className="relative">
                <button 
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 text-gray-500 hover:bg-slate-100 hover:text-blue-600 rounded-full transition-all relative border border-transparent"
                  title="Notifications"
                >
                   <Bell size={20} />
                   {hasNotifications && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                   )}
                </button>
                
                {/* Notification Dropdown */}
                {showNotifications && (
                  <div className="absolute right-0 top-full mt-2 w-72 lg:w-80 bg-white rounded-lg shadow-xl border z-[60] overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                      <div className="p-3 border-b bg-gray-50 flex justify-between items-center">
                          <h4 className="font-bold text-sm text-gray-700">Recent Activity</h4>
                          <button onClick={() => setShowNotifications(false)} className="text-xs text-gray-500 hover:text-gray-800"><X size={14}/></button>
                      </div>
                      <div className="max-h-96 overflow-y-auto">
                          {!hasNotifications && (
                              <div className="p-8 text-center text-gray-400">
                                  <Bell size={32} className="mx-auto mb-2 opacity-20"/>
                                  <p className="text-sm">No new notifications</p>
                              </div>
                          )}
                          
                          {/* Fixed: Explicitly typed senderId as string in map callback */}
                          {unreadSenders.map((senderId: string) => {
                              const count = unreadMessages.filter(m => m.senderId === senderId).length;
                              const driverName = drivers.find(d => d.id === senderId)?.name || 'Unknown Driver';
                              return (
                                <div 
                                    key={senderId}
                                    onClick={() => handleMessageNotificationClick(senderId)}
                                    className="p-4 border-b hover:bg-blue-50 cursor-pointer transition-colors"
                                >
                                    <div className="flex gap-3">
                                        <div className="bg-blue-100 text-blue-600 p-2 rounded-full h-fit"><MessageSquare size={16}/></div>
                                        <div>
                                            <p className="font-bold text-sm text-gray-800">{count} New Messages</p>
                                            <p className="text-xs text-gray-500">From {driverName}</p>
                                        </div>
                                    </div>
                                </div>
                              );
                          })}

                          {issueTrips.map(trip => (
                              <div 
                                key={trip.id} 
                                onClick={() => { handleMenuClick('trips'); setShowNotifications(false); }}
                                className="p-4 border-b hover:bg-red-50 cursor-pointer transition-colors"
                              >
                                  <div className="flex gap-3">
                                      <div className="bg-red-100 text-red-600 p-2 rounded-full h-fit"><AlertTriangle size={16}/></div>
                                      <div>
                                          <p className="font-bold text-sm text-gray-800">Issue Reported</p>
                                          <p className="text-xs text-red-600 font-medium mb-1">{trip.reportIssue}</p>
                                          <p className="text-xs text-gray-400">Trip #{trip.id.slice(0,6)} • {trip.vehicleNumber}</p>
                                      </div>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </div>
                )}
             </div>

             <div className="text-right hidden sm:block">
               <p className="text-sm font-bold text-gray-700 leading-tight">Admin User</p>
               <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider">Online</p>
             </div>
             <div className="w-8 lg:w-10 h-8 lg:h-10 bg-slate-200 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
               <Users size={18} className="text-slate-600"/>
             </div>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                   {[
                     { label: 'Total Vehicles', val: vehicles.length.toString(), color: 'bg-blue-500' },
                     { label: 'Active Trips', val: trips.filter(t => t.status !== 'COMPLETED' && t.status !== 'STORED' && t.status !== 'CANCELLED').length.toString(), color: 'bg-green-500' },
                     { label: 'Drivers', val: drivers.length.toString(), color: 'bg-purple-500' },
                     { label: 'Pending TDC', val: trips.filter(t => t.status === 'COMPLETED').length.toString(), color: 'bg-orange-500' }
                   ].map((stat: { label: string; val: string; color: string }, i) => (
                     <div key={i} className={`${stat.color} text-white p-6 rounded-2xl shadow-md border-b-4 border-black/10`}>
                       <p className="text-white/80 text-xs font-bold uppercase tracking-wider">{stat.label}</p>
                       <p className="text-3xl font-bold mt-1">{stat.val}</p>
                     </div>
                   ))}
                 </div>
                 
                 {/* Quick Messaging Widget in Dashboard */}
                 <div className="bg-white rounded-2xl shadow-sm p-4 lg:p-6 border flex flex-col h-[500px] lg:h-[600px]">
                    <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><MessageSquare size={20} className="text-blue-600"/> Driver Communication</h3>
                    <div className="flex gap-2 mb-4 overflow-x-auto pb-3 border-b no-scrollbar">
                      {drivers.map(d => {
                          const hasUnread = messages.some(m => m.senderId === d.id && m.receiverId === 'admin' && !m.read);
                          return (
                            <button 
                              key={d.id} 
                              onClick={() => setChatDriver(d.id)}
                              className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-bold transition-all relative ${
                                  chatDriver === d.id 
                                      ? 'bg-blue-600 text-white shadow-lg' 
                                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {d.name}
                              {hasUnread && (
                                  <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-white animate-pulse"></span>
                              )}
                            </button>
                          );
                      })}
                    </div>
                    {chatDriver ? (
                      <div className="flex-1 overflow-hidden border rounded-2xl bg-slate-50">
                         <ChatSystem 
                              otherUserId={chatDriver} 
                              otherUserName={drivers.find(d => d.id === chatDriver)?.name || 'Driver'} 
                         />
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200">
                          <MessageSquare size={48} className="mb-4 opacity-10"/>
                          <p className="font-medium">Select a driver above to start chatting</p>
                      </div>
                    )}
                 </div>
              </div>
            )}
            {activeTab === 'vehicles' && <VehicleManager />}
            {activeTab === 'drivers' && <DriverManager />}
            {activeTab === 'trips' && <TripManager />}
            {activeTab === 'tdc' && <TDCManager />}
            {activeTab === 'invoices' && <InvoiceModule initialView="GENERATOR" />}
            {activeTab === 'datastore' && <InvoiceModule initialView="DATASTORE" />}
            {activeTab === 'settings' && (
               <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  <div className="col-span-1 space-y-4">
                     <div className="bg-white p-4 rounded-2xl shadow-sm border">
                        <h4 className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-3 px-2">General</h4>
                        <div className="space-y-1">
                          <button 
                            onClick={() => setSettingsView('general')}
                            className={`block w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${settingsView === 'general' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                          >
                            System Preferences
                          </button>
                          <button 
                            onClick={() => setSettingsView('notifications')}
                            className={`block w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${settingsView === 'notifications' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                          >
                            Notifications
                          </button>
                        </div>
                     </div>
                     <div className="bg-white p-4 rounded-2xl shadow-sm border">
                        <h4 className="font-bold text-gray-500 text-xs uppercase tracking-widest mb-3 px-2">Data & Security</h4>
                        <div className="space-y-1">
                          <button 
                            onClick={() => setSettingsView('users')}
                            className={`block w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-all mb-2 ${settingsView === 'users' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}
                          >
                            User Management
                          </button>
                          
                          <button 
                            onClick={handleBackup}
                            className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                          >
                             <Download size={16}/> Backup Data
                          </button>

                          <button 
                            onClick={handleLoadClick}
                            className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-blue-600 hover:bg-blue-50 flex items-center gap-2"
                          >
                             <Upload size={16}/> Load Backup
                          </button>
                          <input 
                             type="file" 
                             ref={fileInputRef} 
                             className="hidden" 
                             accept=".json" 
                             onChange={handleFileChange} 
                          />

                          <div className="border-t my-2 pt-2">
                            <button 
                              onClick={handleResetClick}
                              className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 flex items-center gap-2"
                            >
                               <AlertTriangle size={16}/> Reset System
                            </button>
                          </div>
                        </div>
                     </div>
                  </div>
                  <div className="lg:col-span-3">
                      {renderSettingsContent()}
                  </div>
               </div>
            )}
          </div>
        </div>
      </main>

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-slate-900/80 flex items-center justify-center z-[100] p-4 backdrop-blur-sm">
            <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center relative overflow-hidden animate-in zoom-in duration-200">
               <div className="w-16 h-16 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle size={32} />
               </div>
               <h3 className="text-xl font-bold text-gray-900 mb-2">Factory Reset</h3>
               <p className="text-gray-500 mb-6 font-medium leading-relaxed">All data will be erased permanently. This action cannot be undone.</p>
               
               <div className="space-y-3">
                 <button 
                   onClick={confirmReset}
                   disabled={resetTimer > 0}
                   className={`w-full py-3.5 rounded-2xl font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                     resetTimer > 0 
                       ? 'bg-slate-100 text-slate-400 cursor-not-allowed' 
                       : 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-200'
                   }`}
                 >
                   {resetTimer > 0 ? `Wait ${resetTimer}s to Continue` : 'Erase All Data'}
                 </button>
                 
                 <button 
                   onClick={() => setShowResetModal(false)}
                   className="text-slate-500 hover:text-slate-800 text-sm underline font-bold"
                 >
                   Cancel
                 </button>
               </div>
            </div>
        </div>
      )}
    </div>
  );
};