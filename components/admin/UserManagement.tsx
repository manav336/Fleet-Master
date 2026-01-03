import React, { useState } from 'react';
import { useFleet } from '../../context/FleetContext';
import { User, UserRole } from '../../types';
import { UserPlus, Edit, Shield, Truck, Check, Ban, X, Save } from 'lucide-react';

export const UserManagement: React.FC = () => {
  const { drivers, admins, addDriver, updateDriver, addAdmin, updateAdmin, deleteDriver, deleteAdmin, currentUser } = useFleet();
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '',
    role: UserRole.DRIVER
  });

  const allUsers = [...admins, ...drivers];

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name,
        username: user.username,
        password: user.password || '',
        role: user.role
      });
    } else {
      setEditingUser(null);
      setFormData({
        name: '',
        username: '',
        password: '',
        role: UserRole.DRIVER
      });
    }
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.name) return;

    // Check username uniqueness if adding new or changing username
    if (!editingUser || editingUser.username !== formData.username) {
        const exists = allUsers.some(u => u.username === formData.username);
        if (exists) {
            alert("Username already exists!");
            return;
        }
    }

    if (editingUser) {
        // Handle Role Change (Complex because it involves moving between lists)
        if (editingUser.role === formData.role) {
            const updatedUser = { ...editingUser, ...formData, password: formData.password || editingUser.password };
            if (formData.role === UserRole.ADMIN) updateAdmin(updatedUser);
            else updateDriver(updatedUser);
        } else {
            // Role changed: Delete from old, Add to new
            if (editingUser.role === UserRole.ADMIN) deleteAdmin(editingUser.id);
            else deleteDriver(editingUser.id);

            const newUser = { ...formData, isActive: true, password: formData.password || editingUser.password };
            if (formData.role === UserRole.ADMIN) addAdmin(newUser as any);
            else addDriver({ ...newUser, avatar: `https://ui-avatars.com/api/?name=${formData.name}` } as any);
        }
    } else {
        // Add New
        if (!formData.password) {
            alert("Password is required for new users.");
            return;
        }
        const newUser = { ...formData, isActive: true };
        if (formData.role === UserRole.ADMIN) addAdmin(newUser as any);
        else addDriver({ ...newUser, avatar: `https://ui-avatars.com/api/?name=${formData.name}` } as any);
    }
    setShowModal(false);
  };

  const toggleStatus = (user: User) => {
    // Prevent disabling yourself
    if (user.id === currentUser?.id) {
        alert("You cannot disable your own account.");
        return;
    }
    
    const updated = { ...user, isActive: !user.isActive };
    if (user.role === UserRole.ADMIN) updateAdmin(updated);
    else updateDriver(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">User Management</h2>
          <p className="text-sm text-gray-500">Control system access, roles, and security.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 shadow-sm"
        >
          <UserPlus size={18} /> Add User
        </button>
      </div>

      <div className="bg-white rounded-lg shadow border overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-gray-600 uppercase text-xs font-semibold">
            <tr>
              <th className="p-4">User</th>
              <th className="p-4">Role</th>
              <th className="p-4">Username</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y text-sm">
            {allUsers.map(user => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="p-4 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${user.role === UserRole.ADMIN ? 'bg-blue-500' : 'bg-emerald-500'}`}>
                     {user.role === UserRole.ADMIN ? <Shield size={14}/> : <Truck size={14}/>}
                  </div>
                  <div>
                      <p className="font-bold text-gray-800">{user.name}</p>
                      {user.id === currentUser?.id && <span className="text-[10px] bg-gray-200 px-1 rounded text-gray-600">You</span>}
                  </div>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === UserRole.ADMIN ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="p-4 font-mono text-gray-600">{user.username}</td>
                <td className="p-4">
                   {user.isActive ? (
                       <span className="flex items-center gap-1 text-green-600 text-xs font-bold"><Check size={14}/> Active</span>
                   ) : (
                       <span className="flex items-center gap-1 text-red-500 text-xs font-bold"><Ban size={14}/> Disabled</span>
                   )}
                </td>
                <td className="p-4 text-right">
                   <div className="flex justify-end gap-2">
                      <button onClick={() => handleOpenModal(user)} className="p-2 text-gray-500 hover:bg-gray-100 rounded" title="Edit User">
                         <Edit size={16}/>
                      </button>
                      <button 
                        onClick={() => toggleStatus(user)} 
                        className={`p-2 rounded ${user.isActive ? 'text-orange-500 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`}
                        title={user.isActive ? "Disable Access" : "Enable Access"}
                      >
                         {user.isActive ? <Ban size={16}/> : <Check size={16}/>}
                      </button>
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
           <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
                 <h3 className="font-bold text-lg">{editingUser ? 'Edit User' : 'Create New User'}</h3>
                 <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <input className="w-full border rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required placeholder="e.g. John Doe" />
                 </div>
                 
                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                    <div className="flex gap-4">
                       <label className={`flex-1 border rounded p-3 flex items-center justify-center gap-2 cursor-pointer transition-colors ${formData.role === UserRole.ADMIN ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold' : 'hover:bg-gray-50'}`}>
                          <input type="radio" className="hidden" name="role" checked={formData.role === UserRole.ADMIN} onChange={() => setFormData({...formData, role: UserRole.ADMIN})} />
                          <Shield size={18}/> Administrator
                       </label>
                       <label className={`flex-1 border rounded p-3 flex items-center justify-center gap-2 cursor-pointer transition-colors ${formData.role === UserRole.DRIVER ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold' : 'hover:bg-gray-50'}`}>
                          <input type="radio" className="hidden" name="role" checked={formData.role === UserRole.DRIVER} onChange={() => setFormData({...formData, role: UserRole.DRIVER})} />
                          <Truck size={18}/> Driver
                       </label>
                    </div>
                 </div>

                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input className="w-full border rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} required placeholder="Login ID" />
                 </div>

                 <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{editingUser ? 'Reset Password (Optional)' : 'Password'}</label>
                    <input type="password" className="w-full border rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required={!editingUser} placeholder={editingUser ? "Leave blank to keep current" : "Secure password"} />
                 </div>

                 <div className="pt-4 flex gap-3">
                    <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2 border rounded text-gray-600 hover:bg-gray-50">Cancel</button>
                    <button type="submit" className="flex-1 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-bold flex items-center justify-center gap-2">
                       <Save size={18}/> {editingUser ? 'Save Changes' : 'Create User'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
};