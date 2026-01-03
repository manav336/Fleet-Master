import React, { useState } from 'react';
import { useFleet } from '../../context/FleetContext';
import { UserRole } from '../../types';
import { Edit, Plus, UserPlus, Car, X, Check, Save, Ban, Download, Printer } from 'lucide-react';

// Shared utility for printing tables
const printTable = (title: string, columns: string[], data: any[], keys: string[]) => {
    const printWindow = window.open('', '', 'height=600,width=800');
    if (!printWindow) return;
    
    printWindow.document.write('<html><head><title>Print</title>');
    printWindow.document.write('<style>body{font-family:sans-serif;} table{width:100%;border-collapse:collapse;margin-top:20px;} th,td{border:1px solid #ddd;padding:10px;text-align:left;} th{background-color:#f2f2f2;}</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write(`<h1>${title}</h1>`);
    printWindow.document.write('<table><thead><tr>');
    columns.forEach(col => printWindow.document.write(`<th>${col}</th>`));
    printWindow.document.write('</tr></thead><tbody>');
    data.forEach(row => {
        printWindow.document.write('<tr>');
        keys.forEach(key => {
            let val = row[key];
            if (key === 'isActive') val = val ? 'Active' : 'Disabled';
            if (key === 'status') val = val === 'ON_TRIP' ? 'On Trip' : val;
            printWindow.document.write(`<td>${val || ''}</td>`);
        });
        printWindow.document.write('</tr>');
    });
    printWindow.document.write('</tbody></table>');
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.print();
};

const downloadCSV = (title: string, data: any[], keys: string[]) => {
    const headers = keys.join(',');
    const rows = data.map(obj => keys.map(k => {
        let val = obj[k];
        if (typeof val === 'string' && val.includes(',')) return `"${val}"`;
        return val;
    }).join(',')).join('\n');
    const blob = new Blob([headers + '\n' + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const VehicleManager: React.FC = () => {
  const { vehicles, addVehicle, updateVehicle } = useFleet();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ number: '', type: '', capacity: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.number && form.type) {
      if (editingId) {
        const original = vehicles.find(v => v.id === editingId);
        if (original) updateVehicle({ ...original, ...form });
        setEditingId(null);
      } else {
        addVehicle({ ...form, status: 'AVAILABLE' });
      }
      setForm({ number: '', type: '', capacity: '' });
    }
  };

  const handleEdit = (v: any) => {
    setEditingId(v.id);
    setForm({ number: v.number, type: v.type, capacity: v.capacity });
  };

  const handleCancel = () => {
    setEditingId(null);
    setForm({ number: '', type: '', capacity: '' });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="flex justify-between items-center mb-4">
             <h3 className="text-lg font-bold flex items-center gap-2">
               <Car className="text-blue-500"/> {editingId ? 'Edit Vehicle' : 'Add Vehicle'}
             </h3>
        </div>
        
        <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="text-xs text-gray-500 mb-1 block">Vehicle Number</label>
            <input placeholder="Vehicle Number" className="border p-2 rounded w-full" value={form.number} onChange={e => setForm({...form, number: e.target.value})} required />
          </div>
          <div className="flex-1 w-full">
            <label className="text-xs text-gray-500 mb-1 block">Type</label>
            <input placeholder="Type (e.g. Truck 10T)" className="border p-2 rounded w-full" value={form.type} onChange={e => setForm({...form, type: e.target.value})} required />
          </div>
          <div className="flex-1 w-full">
            <label className="text-xs text-gray-500 mb-1 block">Capacity</label>
            <input placeholder="Capacity" className="border p-2 rounded w-full" value={form.capacity} onChange={e => setForm({...form, capacity: e.target.value})} required />
          </div>
          
          <div className="flex gap-2">
            {editingId && (
              <button type="button" onClick={handleCancel} className="bg-gray-200 text-gray-700 px-4 py-2 rounded hover:bg-gray-300 flex items-center gap-2">
                <X size={16}/> Cancel
              </button>
            )}
            <button type="submit" className={`px-6 py-2 rounded text-white flex items-center gap-2 ${editingId ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
              {editingId ? <><Save size={16}/> Update</> : <><Plus size={16}/> Add</>}
            </button>
          </div>
        </form>
      </div>

      <div className="flex flex-col gap-4">
         <div className="flex justify-end gap-2">
            <button 
                onClick={() => printTable('Vehicle List', ['Number', 'Type', 'Capacity', 'Status'], vehicles, ['number', 'type', 'capacity', 'status'])}
                className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-medium"
            >
                <Printer size={16}/> Print List
            </button>
            <button 
                onClick={() => downloadCSV('vehicles', vehicles, ['number', 'type', 'capacity', 'status'])}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 text-sm font-medium"
            >
                <Download size={16}/> Export CSV
            </button>
         </div>
         
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map(v => (
            <div key={v.id} className={`bg-white p-4 rounded-lg shadow-sm border flex justify-between items-center ${editingId === v.id ? 'ring-2 ring-orange-400' : ''}`}>
                <div>
                <h4 className="font-bold text-gray-800">{v.number}</h4>
                <p className="text-sm text-gray-500">{v.type} • {v.capacity}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full mt-2 inline-block ${v.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                    {v.status}
                </span>
                </div>
                <div className="flex gap-2">
                <button type="button" onClick={() => handleEdit(v)} className="text-blue-500 hover:bg-blue-50 p-2 rounded" title="Edit"><Edit size={18}/></button>
                </div>
            </div>
            ))}
         </div>
      </div>
    </div>
  );
};

export const DriverManager: React.FC = () => {
  const { drivers, addDriver, updateDriver } = useFleet();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', username: '', password: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.username && (form.password || editingId)) {
      if (editingId) {
        const original = drivers.find(d => d.id === editingId);
        if (original) {
          updateDriver({ 
            ...original, 
            name: form.name, 
            username: form.username, 
            password: form.password || original.password 
          });
        }
        setEditingId(null);
      } else {
        addDriver({ ...form, role: UserRole.DRIVER, isActive: true, avatar: `https://ui-avatars.com/api/?name=${form.name}` });
      }
      setForm({ name: '', username: '', password: '' });
      setShowForm(false);
    }
  };

  const handleEdit = (d: any) => {
    setEditingId(d.id);
    setForm({ name: d.name, username: d.username, password: '' }); 
    setShowForm(true);
  };

  const toggleStatus = (id: string, currentStatus: boolean) => {
    const driver = drivers.find(d => d.id === id);
    if (driver) updateDriver({ ...driver, isActive: !currentStatus });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-bold">Driver Management</h3>
        <button 
          onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({name:'', username:'', password:''}); }} 
          className="bg-blue-600 text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-blue-700"
        >
          {showForm && !editingId ? <><X size={18}/> Cancel</> : <><UserPlus size={18} /> Add Driver</>}
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-sm border animate-fade-in">
          <div className="flex justify-between items-center mb-4">
             <h4 className="font-bold text-gray-700">{editingId ? 'Edit Driver Details' : 'New Driver Registration'}</h4>
             {editingId && <button onClick={() => {setShowForm(false); setEditingId(null);}} className="text-xs text-gray-500 underline">Cancel Edit</button>}
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input placeholder="Full Name" className="border p-2 rounded" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <input placeholder="Username" className="border p-2 rounded" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required />
            <input placeholder={editingId ? "New Password (Optional)" : "Password"} type="password" className="border p-2 rounded" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required={!editingId} />
            <button type="submit" className={`md:col-span-3 text-white py-2 rounded font-medium ${editingId ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-600 hover:bg-green-700'}`}>
               {editingId ? 'Update Credentials' : 'Create Credentials'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex justify-end gap-2">
            <button 
                onClick={() => printTable('Driver List', ['Name', 'Username', 'Status'], drivers, ['name', 'username', 'isActive'])}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border text-gray-700 rounded hover:bg-gray-100 text-sm font-medium shadow-sm"
            >
                <Printer size={16}/> Print
            </button>
            <button 
                onClick={() => downloadCSV('drivers', drivers, ['name', 'username', 'isActive', 'role'])}
                className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium shadow-sm"
            >
                <Download size={16}/> CSV
            </button>
        </div>
        <table className="w-full text-left">
          <thead className="bg-gray-100 text-gray-600 uppercase text-sm">
            <tr>
              <th className="p-4">Driver</th>
              <th className="p-4">Username</th>
              <th className="p-4">Password</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {drivers.map(d => (
              <tr key={d.id} className="hover:bg-gray-50">
                <td className="p-4 flex items-center gap-3">
                  <img src={d.avatar} className="w-8 h-8 rounded-full" alt="" />
                  <span className="font-medium">{d.name}</span>
                </td>
                <td className="p-4 text-gray-600">{d.username}</td>
                <td className="p-4 text-gray-400 font-mono">••••••</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${d.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {d.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleEdit(d)} className="p-2 text-blue-600 hover:bg-blue-50 rounded" title="Edit Details"><Edit size={16}/></button>
                    <button 
                        type="button"
                        onClick={() => toggleStatus(d.id, d.isActive)}
                        className={`p-2 rounded ${d.isActive ? 'text-orange-600 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`}
                        title={d.isActive ? "Disable Account" : "Enable Account"}
                    >
                        {d.isActive ? <Ban size={16}/> : <Check size={16}/>}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};