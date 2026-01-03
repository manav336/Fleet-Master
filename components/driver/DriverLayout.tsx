import React, { useState, useEffect, useRef } from 'react';
import { useFleet } from '../../context/FleetContext';
import { TripStatus } from '../../types';
import { ChatSystem } from '../ChatSystem';
import { Truck, Navigation, AlertTriangle, CheckCircle, MessageCircle, User, LogOut, Bell, X, Clock, Save } from 'lucide-react';

const TRIP_STEPS = [
  { status: TripStatus.ASSIGNED, label: 'Start', action: 'Start Trip' },
  { status: TripStatus.STARTED, label: 'Pickup Reached', action: 'Arrived at Pickup' },
  { status: TripStatus.AT_PICKUP, label: 'Picked Up', action: 'Items Picked Up' },
  { status: TripStatus.PICKED_UP, label: 'Drop Reached', action: 'Arrived at Drop' },
  { status: TripStatus.AT_DROP, label: 'Items Dropped', action: 'Items Dropped' },
  { status: TripStatus.DROPPED, label: 'Done', action: 'Complete Trip' },
];

export const DriverLayout: React.FC = () => {
  const { currentUser, logout, trips, updateTripStatus, reportTripIssue, messages, updateDriver, playNotification } = useFleet();
  const [activeTab, setActiveTab] = useState<'trips' | 'messages' | 'profile'>('trips');
  const [showPermissions, setShowPermissions] = useState(true);

  // Cooldown State
  const [actionCooldown, setActionCooldown] = useState(false);
  const [cooldownTimer, setCooldownTimer] = useState(0);

  // Report Issue State
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportText, setReportText] = useState('');

  // Profile State
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [profilePassword, setProfilePassword] = useState('');

  // Refs for tracking new data
  const prevMsgCountRef = useRef(messages.length);
  const prevTripsCountRef = useRef(0);

  // Filter out Stored AND Cancelled trips
  const myTrips = trips.filter(t => 
    t.driverId === currentUser?.id && 
    t.status !== TripStatus.STORED && 
    t.status !== TripStatus.CANCELLED
  );
  
  const activeTrip = myTrips.find(t => t.status !== TripStatus.COMPLETED && t.status !== TripStatus.ASSIGNED) || myTrips.find(t => t.status === TripStatus.ASSIGNED);

  // Calculate unread messages from Admin
  const unreadCount = messages.filter(m => 
    m.receiverId === currentUser?.id && 
    m.senderId === 'admin' && 
    !m.read
  ).length;

  // Sound Effects
  useEffect(() => {
    // New Message Sound
    if (messages.length > prevMsgCountRef.current) {
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.receiverId === currentUser?.id) {
            playNotification('MESSAGE');
        }
    }
    prevMsgCountRef.current = messages.length;

    // New Trip Assigned Sound
    const assignedTrips = myTrips.filter(t => t.status === TripStatus.ASSIGNED).length;
    // We only care if the number of assigned trips INCREASED, implying a new one was added by admin
    // Note: This logic is simple; in a real app, track IDs.
    if (assignedTrips > prevTripsCountRef.current) {
        playNotification('SUCCESS');
    }
    prevTripsCountRef.current = assignedTrips;
  }, [messages, myTrips, currentUser?.id, playNotification]);

  // Initialize trip count ref on load
  useEffect(() => {
     prevTripsCountRef.current = myTrips.filter(t => t.status === TripStatus.ASSIGNED).length;
  }, []); // Run once on mount to set initial count

  // Cooldown Timer Logic
  useEffect(() => {
    let interval: any;
    if (actionCooldown && cooldownTimer > 0) {
      interval = setInterval(() => {
        setCooldownTimer((prev) => prev - 1);
      }, 1000);
    } else if (cooldownTimer === 0) {
      setActionCooldown(false);
    }
    return () => clearInterval(interval);
  }, [actionCooldown, cooldownTimer]);

  const handleStep = (tripId: string, currentStatus: TripStatus) => {
    if (actionCooldown) return;

    const currentIndex = TRIP_STEPS.findIndex(s => s.status === currentStatus);
    if (currentIndex !== -1 && currentIndex < TRIP_STEPS.length) {
      let nextStatus: TripStatus;
      switch (currentStatus) {
        case TripStatus.ASSIGNED: nextStatus = TripStatus.STARTED; break;
        case TripStatus.STARTED: nextStatus = TripStatus.AT_PICKUP; break;
        case TripStatus.AT_PICKUP: nextStatus = TripStatus.PICKED_UP; break;
        case TripStatus.PICKED_UP: nextStatus = TripStatus.AT_DROP; break;
        case TripStatus.AT_DROP: nextStatus = TripStatus.DROPPED; break;
        case TripStatus.DROPPED: nextStatus = TripStatus.COMPLETED; break;
        default: return;
      }
      updateTripStatus(tripId, nextStatus);
      
      // Activate 10s cooldown
      setActionCooldown(true);
      setCooldownTimer(10);
    }
  };

  const submitIssueReport = () => {
    if (!activeTrip || !reportText.trim()) return;
    
    reportTripIssue(activeTrip.id, reportText);
    setReportText('');
    setIsReportModalOpen(false);
    alert("Issue reported successfully. Admin has been notified via chat.");
  };

  const handleUpdateProfile = () => {
    if (currentUser) {
        updateDriver({
            ...currentUser,
            name: profileName,
            password: profilePassword ? profilePassword : currentUser.password
        });
        setProfilePassword('');
        alert("Profile updated successfully!");
    }
  };

  if (showPermissions) {
    return (
      <div className="fixed inset-0 bg-slate-900 bg-opacity-95 z-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-xl p-8 max-w-sm w-full text-center">
          <Bell className="w-16 h-16 text-blue-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Enable Notifications</h2>
          <p className="text-gray-500 mb-6">Stay updated with real-time trip alerts and messages from Admin.</p>
          <button onClick={() => setShowPermissions(false)} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold">Allow</button>
          <button onClick={() => setShowPermissions(false)} className="mt-4 text-gray-400 text-sm">Skip for now</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Mobile Header */}
      <header className="bg-emerald-700 text-white p-4 shadow-md sticky top-0 z-20 flex justify-between items-center">
        <div>
           <h1 className="font-bold text-lg flex items-center gap-2"><Truck size={20}/> Driver App</h1>
           <p className="text-xs text-emerald-200">Welcome, {currentUser?.name}</p>
        </div>
        <div className="flex items-center gap-3">
            <button 
                onClick={() => setActiveTab('messages')} 
                className="relative p-2 hover:bg-emerald-600 rounded-full transition-colors"
            >
                <Bell size={20}/>
                {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-emerald-700">
                        {unreadCount}
                    </span>
                )}
            </button>
            <button onClick={logout} className="p-2 bg-emerald-800 rounded-full hover:bg-emerald-900 transition-colors"><LogOut size={16}/></button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 p-4 pb-24 overflow-y-auto">
        {activeTab === 'trips' && (
          <div className="space-y-6">
            {!activeTrip && <div className="text-center text-gray-400 mt-10">No active trips for today.</div>}
            
            {activeTrip && (
              <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-emerald-100">
                <div className="bg-emerald-50 p-4 border-b border-emerald-100 flex justify-between items-center">
                  <span className="font-bold text-emerald-800">Current Trip</span>
                  <span className="text-xs font-mono bg-white px-2 py-1 rounded border">{activeTrip.date}</span>
                </div>
                
                <div className="p-6">
                  {/* Route Visual */}
                  <div className="flex flex-col gap-4 mb-8 relative">
                     <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gray-200"></div>
                     <div className="flex gap-4 relative z-10">
                       <div className="w-6 h-6 rounded-full bg-blue-500 border-4 border-white shadow-sm flex-shrink-0"></div>
                       <div>
                         <p className="text-xs text-gray-400">PICKUP</p>
                         <p className="font-bold text-gray-800">{activeTrip.fromLocation}</p>
                       </div>
                     </div>
                     <div className="flex gap-4 relative z-10">
                       <div className="w-6 h-6 rounded-full bg-red-500 border-4 border-white shadow-sm flex-shrink-0"></div>
                       <div>
                         <p className="text-xs text-gray-400">DROP</p>
                         <p className="font-bold text-gray-800">{activeTrip.toLocation}</p>
                       </div>
                     </div>
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-4 mb-6 text-sm bg-gray-50 p-3 rounded-lg">
                    <div>
                      <p className="text-gray-400">Quantity</p>
                      <p className="font-semibold">{activeTrip.quantity} Units</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Vehicle</p>
                      <p className="font-semibold">{activeTrip.vehicleNumber}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-3">
                    <button 
                      onClick={() => handleStep(activeTrip.id, activeTrip.status)}
                      disabled={actionCooldown}
                      className={`w-full ${actionCooldown ? 'bg-gray-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700 active:scale-95'} text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-emerald-200 transition-all flex justify-center items-center gap-2`}
                    >
                      {actionCooldown ? (
                        <>
                           <Clock className="animate-pulse" /> Please Wait ({cooldownTimer}s)
                        </>
                      ) : (
                        <>
                           <Navigation /> 
                           {(() => {
                             const step = TRIP_STEPS.find(s => s.status === activeTrip.status);
                             return step ? step.action : 'Complete';
                           })()}
                        </>
                      )}
                    </button>
                    
                    <button 
                      onClick={() => setIsReportModalOpen(true)}
                      className="w-full bg-white border border-red-200 text-red-500 py-3 rounded-xl font-medium hover:bg-red-50 flex justify-center items-center gap-2"
                    >
                      <AlertTriangle size={18} /> Report Issue
                    </button>
                  </div>
                </div>
                
                {/* Status Bar */}
                <div className="bg-gray-100 p-2 flex justify-between text-[10px] text-gray-400 px-6">
                  <span>Status: {activeTrip.status}</span>
                  <span>ID: {activeTrip.id.slice(0,6)}</span>
                </div>
              </div>
            )}
            
            {/* History List for Today */}
            <div className="pt-4">
              <h3 className="font-bold text-gray-600 mb-2 px-2">Completed Today</h3>
              {myTrips.filter(t => t.status === TripStatus.COMPLETED).map(trip => (
                <div key={trip.id} className="bg-white p-4 rounded-lg shadow-sm mb-3 flex justify-between items-center opacity-70">
                  <div>
                    <p className="font-bold text-sm">{trip.toLocation}</p>
                    <p className="text-xs text-gray-400">{trip.date}</p>
                  </div>
                  <CheckCircle className="text-emerald-500" size={20} />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="h-[calc(100vh-180px)]">
             <ChatSystem otherUserId="admin" otherUserName="Administrator" />
          </div>
        )}

        {activeTab === 'profile' && (
           <div className="bg-white p-6 rounded-xl shadow text-center">
              <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto mb-4 overflow-hidden border-2 border-emerald-100">
                <img src={currentUser?.avatar} alt="Profile" className="w-full h-full object-cover"/>
              </div>
              <h2 className="text-xl font-bold">{currentUser?.name}</h2>
              <p className="text-gray-500 mb-6 font-mono bg-gray-100 inline-block px-2 py-1 rounded text-xs mt-1">@{currentUser?.username}</p>
              
              <div className="space-y-4 text-left border-t pt-6">
                <div>
                    <label className="text-xs text-gray-400 font-bold uppercase mb-1 block">Display Name</label>
                    <input 
                        className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                        value={profileName} 
                        onChange={e => setProfileName(e.target.value)} 
                    />
                </div>
                <div>
                    <label className="text-xs text-gray-400 font-bold uppercase mb-1 block">New Password (Optional)</label>
                    <input 
                        type="password"
                        className="w-full border p-3 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none" 
                        value={profilePassword} 
                        onChange={e => setProfilePassword(e.target.value)} 
                        placeholder="Leave blank to keep current"
                    />
                </div>
                <button 
                    onClick={handleUpdateProfile}
                    className="w-full bg-emerald-600 text-white py-3 rounded-lg font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-200 flex items-center justify-center gap-2"
                >
                    <Save size={18} /> Update Profile
                </button>
              </div>
           </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 w-full bg-white border-t border-gray-200 flex justify-around p-3 pb-safe z-20">
        <button onClick={() => setActiveTab('trips')} className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'trips' ? 'text-emerald-600' : 'text-gray-400'}`}>
          <Truck size={24} /> Trips
        </button>
        <button onClick={() => setActiveTab('messages')} className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'messages' ? 'text-emerald-600' : 'text-gray-400'} relative`}>
          <div className="relative">
             <MessageCircle size={24} />
             {unreadCount > 0 && activeTab !== 'messages' && (
                 <span className="absolute -top-1 -right-2 bg-red-500 w-3 h-3 rounded-full border border-white"></span>
             )}
          </div>
          Messages
        </button>
        <button onClick={() => setActiveTab('profile')} className={`flex flex-col items-center gap-1 text-xs ${activeTab === 'profile' ? 'text-emerald-600' : 'text-gray-400'}`}>
          <User size={24} /> Profile
        </button>
      </nav>

      {/* Report Issue Modal */}
      {isReportModalOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl relative">
              <button 
                onClick={() => setIsReportModalOpen(false)} 
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
              
              <h3 className="text-xl font-bold flex items-center gap-2 text-red-600 mb-2">
                 <AlertTriangle className="fill-red-100" /> Report Issue
              </h3>
              <p className="text-sm text-gray-500 mb-4">Please describe the problem with the vehicle or trip. This will alert the admin immediately.</p>
              
              <textarea
                 className="w-full border p-3 rounded-lg h-32 focus:ring-2 focus:ring-red-500 outline-none resize-none bg-red-50 border-red-100 text-gray-700"
                 placeholder="e.g. Tire puncture, Engine overheating, Traffic jam..."
                 value={reportText}
                 onChange={e => setReportText(e.target.value)}
                 autoFocus
              />
              
              <div className="flex gap-3 mt-6">
                 <button 
                    onClick={() => setIsReportModalOpen(false)}
                    className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-bold hover:bg-gray-50"
                 >
                    Cancel
                 </button>
                 <button 
                    onClick={submitIssueReport}
                    disabled={!reportText.trim()}
                    className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-200"
                 >
                    Submit Report
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};