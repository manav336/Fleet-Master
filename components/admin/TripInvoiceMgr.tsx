import React, { useState, useEffect } from 'react';
import { useFleet } from '../../context/FleetContext';
import { Trip, TripStatus, Invoice } from '../../types';
import { generateExcel, generatePDF } from '../../utils/invoiceUtils';
import { 
  Calendar, CheckSquare, FileText, Download, Printer, Folder, 
  Edit2, X, ChevronDown, ChevronRight, Layers, Database, 
  FileSpreadsheet, FileIcon, ArrowRight, ArrowLeft, Plus,
  Eye, Save, RotateCcw, Pen, Ban
} from 'lucide-react';

// --- SHARED UTILS ---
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
            if (val === undefined || val === null) val = '';
            printWindow.document.write(`<td>${val}</td>`);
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
        if (val === undefined || val === null) val = '';
        val = String(val);
        if (val.includes(',')) return `"${val}"`;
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

// --- TRIP MANAGER ---
export const TripManager: React.FC = () => {
  const { trips, drivers, vehicles, addTrip, updateTrip, updateTripStatus } = useFleet();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    fromLocation: '', toLocation: '', quantity: 0, amount: 0, driverId: '', vehicleId: '', partyName: '', date: new Date().toISOString().split('T')[0]
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const driver = drivers.find(d => d.id === formData.driverId);
    const vehicle = vehicles.find(v => v.id === formData.vehicleId);
    if (!driver || !vehicle) return;

    if (editingId) {
        const original = trips.find(t => t.id === editingId);
        if (original) {
            updateTrip({
                ...original,
                ...formData,
                driverName: driver.name,
                vehicleNumber: vehicle.number
            });
        }
        setEditingId(null);
    } else {
        addTrip({
        ...formData,
        driverName: driver.name,
        vehicleNumber: vehicle.number
        });
    }
    setFormData({ ...formData, fromLocation: '', toLocation: '', quantity: 0, amount: 0, partyName: '' });
  };

  const handleEdit = (t: Trip) => {
    setEditingId(t.id);
    setFormData({
        date: t.date,
        fromLocation: t.fromLocation,
        toLocation: t.toLocation,
        quantity: t.quantity,
        amount: t.amount,
        driverId: t.driverId,
        vehicleId: t.vehicleId,
        partyName: t.partyName
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancel = () => {
    setEditingId(null);
    setFormData({ ...formData, fromLocation: '', toLocation: '', quantity: 0, amount: 0, partyName: '' });
  };

  const handleCancelTrip = (e: React.MouseEvent, id: string) => {
      e.preventDefault();
      e.stopPropagation();
      if (window.confirm("Are you sure you want to CANCEL this trip?")) {
          updateTripStatus(id, TripStatus.CANCELLED, "Cancelled by Admin");
      }
  };

  const getExportData = () => {
    return trips.map(t => ({
      ...t,
      route: `${t.fromLocation} -> ${t.toLocation}`,
      statusClean: t.status.replace('_', ' ')
    }));
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">{editingId ? 'Edit Trip Details' : 'Create New Trip'}</h3>
            {editingId && <button onClick={handleCancel} className="text-sm text-red-500 hover:underline">Cancel Edit</button>}
        </div>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <input type="date" required value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} className="border p-2 rounded" />
          <input placeholder="From Location" required value={formData.fromLocation} onChange={e => setFormData({...formData, fromLocation: e.target.value})} className="border p-2 rounded" />
          <input placeholder="To Location" required value={formData.toLocation} onChange={e => setFormData({...formData, toLocation: e.target.value})} className="border p-2 rounded" />
          <input placeholder="Party Name" required value={formData.partyName} onChange={e => setFormData({...formData, partyName: e.target.value})} className="border p-2 rounded" />
          <input type="number" placeholder="Quantity" required value={formData.quantity || ''} onChange={e => setFormData({...formData, quantity: Number(e.target.value)})} className="border p-2 rounded" />
          <input type="number" placeholder="Amount ($)" required value={formData.amount || ''} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} className="border p-2 rounded" />
          <select required value={formData.driverId} onChange={e => setFormData({...formData, driverId: e.target.value})} className="border p-2 rounded">
            <option value="">Select Driver</option>
            {drivers.filter(d => d.isActive).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select required value={formData.vehicleId} onChange={e => setFormData({...formData, vehicleId: e.target.value})} className="border p-2 rounded">
            <option value="">Select Vehicle</option>
            {vehicles.filter(v => v.status === 'AVAILABLE' || v.id === formData.vehicleId).map(v => <option key={v.id} value={v.id}>{v.number} ({v.type})</option>)}
          </select>
          <button type="submit" className={`md:col-span-2 lg:col-span-4 text-white p-2 rounded font-bold ${editingId ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'}`}>
            {editingId ? 'Update Trip' : 'Assign Trip'}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
            <h3 className="text-lg font-bold">Active & Recent Trips</h3>
            <div className="flex gap-2">
                <button 
                    onClick={() => printTable('All Trips Report', ['Date', 'Party', 'Route', 'Driver', 'Vehicle', 'Status', 'Qty', 'Amount'], getExportData(), ['date', 'partyName', 'route', 'driverName', 'vehicleNumber', 'statusClean', 'quantity', 'amount'])}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white border text-gray-700 rounded hover:bg-gray-100 text-sm font-medium shadow-sm"
                >
                    <Printer size={16}/> Print
                </button>
                <button 
                    onClick={() => downloadCSV('all_trips', getExportData(), ['date', 'partyName', 'route', 'driverName', 'vehicleNumber', 'statusClean', 'quantity', 'amount'])}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium shadow-sm"
                >
                    <Download size={16}/> CSV
                </button>
            </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-600 uppercase">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Details</th>
                <th className="p-3">Route</th>
                <th className="p-3">Driver/Vehicle</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {trips.slice().reverse().map(trip => (
                <tr key={trip.id} className={`hover:bg-gray-50 ${editingId === trip.id ? 'bg-orange-50' : ''} ${trip.status === 'CANCELLED' ? 'bg-gray-100 opacity-60' : ''}`}>
                  <td className="p-3">{trip.date}</td>
                  <td className="p-3">
                    <div className="font-medium">{trip.partyName}</div>
                    <div className="text-gray-500">Qty: {trip.quantity} | ${trip.amount}</div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> {trip.fromLocation}</div>
                    <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> {trip.toLocation}</div>
                  </td>
                  <td className="p-3">
                    <div>{trip.driverName}</div>
                    <div className="text-xs text-gray-500">{trip.vehicleNumber}</div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold 
                      ${trip.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 
                        trip.status === 'STORED' ? 'bg-gray-100 text-gray-800' :
                        trip.status === 'CANCELLED' ? 'bg-red-100 text-red-800' :
                        trip.status === 'ASSIGNED' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {trip.status.replace('_', ' ')}
                    </span>
                    {trip.reportIssue && <div className="text-red-500 text-xs font-bold mt-1">⚠️ Issue Reported</div>}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end gap-2">
                        {trip.status !== 'CANCELLED' && trip.status !== 'STORED' && (
                            <>
                                <button type="button" onClick={() => handleEdit(trip)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded" title="Edit Trip">
                                    <Edit2 size={16} />
                                </button>
                                <button type="button" onClick={(e) => handleCancelTrip(e, trip.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded" title="Cancel Trip">
                                    <Ban size={16} />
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
    </div>
  );
};

// --- TDC MANAGER ---
export const TDCManager: React.FC = () => {
  const { trips, storeTripData, updateTrip } = useFleet();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editVals, setEditVals] = useState({ quantity: 0, amount: 0 });
  
  const pendingTrips = trips.filter(t => t.status === TripStatus.COMPLETED);

  const handleSelect = (id: string) => {
    if (editingCardId === id) return;
    if (selectedIds.includes(id)) setSelectedIds(selectedIds.filter(i => i !== id));
    else setSelectedIds([...selectedIds, id]);
  };

  const startEdit = (e: React.MouseEvent, trip: Trip) => {
      e.stopPropagation();
      setEditingCardId(trip.id);
      setEditVals({ quantity: trip.quantity, amount: trip.amount });
  };

  const saveEdit = (e: React.MouseEvent, trip: Trip) => {
      e.stopPropagation();
      updateTrip({ ...trip, quantity: editVals.quantity, amount: editVals.amount });
      setEditingCardId(null);
  };

  const cancelEdit = (e: React.MouseEvent) => {
      e.stopPropagation();
      setEditingCardId(null);
  };

  const handleStore = (all: boolean) => {
    if (all) storeTripData(pendingTrips.map(t => t.id));
    else {
      storeTripData(selectedIds);
      setSelectedIds([]);
    }
  };

  if (pendingTrips.length === 0) return <div className="p-10 text-center text-gray-500">No completed trips pending collection.</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-white p-4 rounded shadow-sm border">
        <div>
           <h3 className="text-lg font-bold">Trip Data Collection</h3>
           <p className="text-sm text-gray-500">{pendingTrips.length} trips waiting for storage</p>
        </div>
        <div className="space-x-2">
          <button onClick={() => handleStore(false)} disabled={selectedIds.length === 0} className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 disabled:opacity-50">Store Selected</button>
          <button onClick={() => handleStore(true)} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Store All</button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pendingTrips.map(trip => (
          <div key={trip.id} className={`bg-white p-4 rounded border cursor-pointer transition-all relative group ${selectedIds.includes(trip.id) ? 'ring-2 ring-green-500 bg-green-50' : 'hover:shadow-md'}`}
            onClick={() => handleSelect(trip.id)}
          >
            <div className="flex justify-between items-start mb-2">
               <span className="font-bold text-gray-700">{trip.date}</span>
               {editingCardId !== trip.id && (
                  <CheckSquare className={selectedIds.includes(trip.id) ? "text-green-600" : "text-gray-300"} />
               )}
            </div>
            
            <div className="space-y-1 text-sm">
               <p><span className="font-semibold">Party:</span> {trip.partyName}</p>
               <p><span className="font-semibold">Route:</span> {trip.fromLocation} ➝ {trip.toLocation}</p>
               
               {editingCardId === trip.id ? (
                   <div className="bg-orange-50 p-2 rounded border border-orange-200 mt-2 space-y-2" onClick={e => e.stopPropagation()}>
                       <div className="flex items-center justify-between">
                           <label className="text-xs font-bold text-orange-800">Qty:</label>
                           <input type="number" className="w-20 p-1 border rounded text-right" value={editVals.quantity} onChange={e => setEditVals({...editVals, quantity: Number(e.target.value)})} />
                       </div>
                       <div className="flex items-center justify-between">
                           <label className="text-xs font-bold text-orange-800">Amt:</label>
                           <input type="number" className="w-20 p-1 border rounded text-right" value={editVals.amount} onChange={e => setEditVals({...editVals, amount: Number(e.target.value)})} />
                       </div>
                       <div className="flex gap-2 justify-end pt-1">
                           <button onClick={(e) => cancelEdit(e)} className="p-1 text-red-500 hover:bg-red-100 rounded"><X size={14}/></button>
                           <button onClick={(e) => saveEdit(e, trip)} className="p-1 text-green-600 hover:bg-green-100 rounded"><Save size={14}/></button>
                       </div>
                   </div>
               ) : (
                   <div className="flex justify-between pt-2 border-t mt-2 group-hover:bg-gray-50 transition-colors p-1 rounded">
                     <span>Qty: {trip.quantity}</span>
                     <span className="font-bold">${trip.amount}</span>
                     <button 
                        onClick={(e) => startEdit(e, trip)}
                        className="absolute top-2 right-10 text-gray-400 hover:text-blue-600 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity bg-white shadow-sm border"
                     >
                        <Pen size={14}/>
                     </button>
                   </div>
               )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- INVOICE MODULE ---
export const InvoiceModule: React.FC<{ initialView?: 'GENERATOR' | 'DATASTORE' }> = ({ initialView = 'GENERATOR' }) => {
  const { 
    trips, invoices, vehicles, 
    createInvoice, updateInvoice, updateTrip,
    savedParties, savePartyDetails, 
    companySettings, updateCompanySettings 
  } = useFleet();
  
  const [currentMode, setCurrentMode] = useState<'STEP_1' | 'STEP_2' | 'DATASTORE'>(initialView === 'DATASTORE' ? 'DATASTORE' : 'STEP_1');
  const [dataStoreTab, setDataStoreTab] = useState<'INVOICES' | 'TRIPS'>('INVOICES');
  
  const [selectedParty, setSelectedParty] = useState('');
  const [selectedTripIds, setSelectedTripIds] = useState<string[]>([]);
  
  const [editTripId, setEditTripId] = useState<string | null>(null);
  const [tripEditForm, setTripEditForm] = useState({ quantity: 0, amount: 0 });

  const [formData, setFormData] = useState({
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    vehicleNumber: '',
    placeOfSupply: '',
    companyName: '', companyAddress: '', companyContact: '', companyGstin: '', companyBankName: '', companyAccountNumber: '', companyIfscCode: '',
    partyAddress: '', partyGstin: '', partyMobile: '',
    taxType: 'CGST_SGST' as 'IGST' | 'CGST_SGST',
  });

  const storedTrips = trips.filter(t => t.status === TripStatus.STORED);
  const parties = Array.from(new Set(storedTrips.map(t => t.partyName)));

  const toggleTripSelection = (id: string) => {
    if (selectedTripIds.includes(id)) setSelectedTripIds(selectedTripIds.filter(i => i !== id));
    else setSelectedTripIds([...selectedTripIds, id]);
  };

  const handleContinue = () => {
    let nextNum = 'INV-001';
    if (invoices.length > 0) {
        const lastInv = invoices[invoices.length - 1].invoiceNumber;
        const matches = lastInv.match(/(\d+)$/);
        if (matches) {
            const num = parseInt(matches[0]) + 1;
            nextNum = lastInv.replace(/(\d+)$/, num.toString().padStart(3, '0'));
        } else {
            nextNum = `${lastInv}-1`;
        }
    }
    const saved = savedParties[selectedParty];
    setFormData(prev => ({
      ...prev,
      invoiceNumber: nextNum,
      companyName: companySettings.name,
      companyAddress: companySettings.address,
      companyContact: companySettings.contact,
      companyGstin: companySettings.gstin,
      companyBankName: companySettings.bankName || '',
      companyAccountNumber: companySettings.accountNumber || '',
      companyIfscCode: companySettings.ifscCode || '',
      partyAddress: saved?.address || '',
      partyGstin: saved?.gstin || '',
      partyMobile: saved?.mobile || '',
      placeOfSupply: '',
    }));
    setCurrentMode('STEP_2');
  };

  const handleGenerate = () => {
    savePartyDetails({
      partyName: selectedParty,
      address: formData.partyAddress,
      gstin: formData.partyGstin,
      mobile: formData.partyMobile
    });
    updateCompanySettings({
      name: formData.companyName,
      address: formData.companyAddress,
      contact: formData.companyContact,
      gstin: formData.companyGstin,
      bankName: formData.companyBankName,
      accountNumber: formData.companyAccountNumber,
      ifscCode: formData.companyIfscCode
    });
    const selectedTrips = trips.filter(t => selectedTripIds.includes(t.id));
    const totalQty = selectedTrips.reduce((acc, t) => acc + t.quantity, 0);
    const totalAmt = selectedTrips.reduce((acc, t) => acc + t.amount, 0);
    const newInvoice: Invoice = {
      id: crypto.randomUUID(),
      invoiceNumber: formData.invoiceNumber,
      date: formData.date,
      vehicleNumber: formData.vehicleNumber,
      companyName: formData.companyName,
      companyAddress: formData.companyAddress,
      companyContact: formData.companyContact,
      companyGstin: formData.companyGstin,
      companyBankName: formData.companyBankName,
      companyAccountNumber: formData.companyAccountNumber,
      companyIfscCode: formData.companyIfscCode,
      partyName: selectedParty,
      partyAddress: formData.partyAddress,
      partyGstin: formData.partyGstin,
      partyMobile: formData.partyMobile,
      placeOfSupply: formData.placeOfSupply,
      tripIds: selectedTripIds,
      totalQuantity: totalQty,
      totalAmount: totalAmt,
      taxType: formData.taxType,
      cgstRate: 6, sgstRate: 6, igstRate: 12,
      status: 'GENERATED'
    };
    createInvoice(newInvoice);
    // REMOVED AUTO GENERATE PDF CALL
    // generatePDF(newInvoice, trips);
    setSelectedTripIds([]);
    setSelectedParty('');
    setCurrentMode('DATASTORE');
  };

  const handleEditTrip = (t: Trip) => {
    setEditTripId(t.id);
    setTripEditForm({ quantity: t.quantity, amount: t.amount });
  };

  const handleSaveTrip = (id: string) => {
    const original = trips.find(t => t.id === id);
    if(original) updateTrip({ ...original, ...tripEditForm });
    setEditTripId(null);
  };
  
  if (currentMode === 'DATASTORE') {
     return (
        <div className="space-y-6">
           <div className="bg-white p-4 rounded border">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-lg">DataStore</h3>
                 <div className="flex gap-2">
                     <button 
                        onClick={() => {
                            if (dataStoreTab === 'INVOICES') {
                                printTable('Invoices Report', ['Invoice No', 'Date', 'Party', 'Qty', 'Amount', 'Status'], invoices, ['invoiceNumber', 'date', 'partyName', 'totalQuantity', 'totalAmount', 'status']);
                            } else {
                                const data = trips.filter(t => t.status === 'STORED').map(t => ({...t, route: `${t.fromLocation} -> ${t.toLocation}`}));
                                printTable('Stored Trips', ['Date', 'Party', 'Route', 'Qty', 'Amount', 'Vehicle'], data, ['date', 'partyName', 'route', 'quantity', 'amount', 'vehicleNumber']);
                            }
                        }}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white border text-gray-700 rounded hover:bg-gray-100 text-sm font-bold"
                     >
                        <Printer size={16}/> Print List
                     </button>
                     <button 
                        onClick={() => {
                            if (dataStoreTab === 'INVOICES') {
                                downloadCSV('invoices_list', invoices, ['invoiceNumber', 'date', 'partyName', 'totalQuantity', 'totalAmount', 'status']);
                            } else {
                                const data = trips.filter(t => t.status === 'STORED').map(t => ({...t, route: `${t.fromLocation} -> ${t.toLocation}`}));
                                downloadCSV('stored_trips', data, ['date', 'partyName', 'route', 'quantity', 'amount', 'vehicleNumber']);
                            }
                        }}
                        className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded hover:bg-green-100 text-sm font-bold"
                     >
                        <FileSpreadsheet size={16}/> Export CSV
                     </button>
                     <div className="w-px bg-gray-300 mx-2"></div>
                     <button onClick={() => setCurrentMode('STEP_1')} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded shadow hover:bg-blue-700 font-bold text-sm">
                        <Plus size={16}/> New Invoice
                     </button>
                 </div>
              </div>
              <div className="flex gap-6 border-b">
                 <button onClick={() => setDataStoreTab('INVOICES')} className={`pb-3 px-2 text-sm font-bold transition-colors border-b-2 ${dataStoreTab === 'INVOICES' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>Invoices</button>
                 <button onClick={() => setDataStoreTab('TRIPS')} className={`pb-3 px-2 text-sm font-bold transition-colors border-b-2 ${dataStoreTab === 'TRIPS' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>Trips Data</button>
              </div>
           </div>

           {dataStoreTab === 'INVOICES' ? (
             <div className="space-y-3">
               {invoices.length === 0 && <div className="text-center py-10 text-gray-500 bg-white rounded border border-dashed">No invoices generated yet.</div>}
               {invoices.map(inv => (
                 <div key={inv.id} className="bg-white p-4 rounded border shadow-sm flex flex-col md:flex-row justify-between items-center gap-4 hover:shadow-md transition-shadow">
                    <div className="flex-1">
                       <div className="flex items-center gap-3">
                          <p className="font-bold text-lg text-gray-800">{inv.invoiceNumber}</p>
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">{inv.status}</span>
                       </div>
                       <p className="text-sm text-gray-500 font-medium">{inv.partyName}</p>
                       <p className="text-xs text-gray-400 mt-1">{inv.date} • {inv.totalQuantity} Items • ${inv.totalAmount.toFixed(2)}</p>
                    </div>
                    <div className="flex gap-2 items-center">
                       <button type="button" onClick={() => generatePDF(inv, trips)} className="p-2 text-gray-500 hover:bg-gray-100 rounded" title="View PDF"><Eye size={18}/></button>
                       <div className="h-6 w-px bg-gray-200 mx-1"></div>
                       <button type="button" onClick={() => generateExcel(inv, trips)} className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded hover:bg-green-100 text-sm font-medium transition-colors" title="Download Excel"><FileSpreadsheet size={16}/> Excel</button>
                       <button type="button" onClick={() => generatePDF(inv, trips)} className="flex items-center gap-2 px-3 py-2 bg-red-50 text-red-700 border border-red-200 rounded hover:bg-red-100 text-sm font-medium transition-colors" title="Download PDF"><FileIcon size={16}/> PDF</button>
                    </div>
                 </div>
               ))}
             </div>
           ) : (
             <div className="bg-white rounded border shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                     <thead className="bg-gray-50 uppercase text-xs text-gray-500 font-semibold border-b">
                        <tr>
                           <th className="p-4">Date</th>
                           <th className="p-4">Party</th>
                           <th className="p-4">Route</th>
                           <th className="p-4 text-right">Qty</th>
                           <th className="p-4 text-right">Amount</th>
                           <th className="p-4">Vehicle</th>
                           <th className="p-4 text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y">
                        {trips.filter(t => t.status === 'STORED').length === 0 && (
                           <tr><td colSpan={7} className="p-8 text-center text-gray-400">No stored trip data available. Go to TDC to store completed trips.</td></tr>
                        )}
                        {trips.filter(t => t.status === 'STORED').map(trip => (
                           <tr key={trip.id} className="hover:bg-gray-50 transition-colors">
                              <td className="p-4 text-gray-600">{trip.date}</td>
                              <td className="p-4 font-medium text-gray-800">{trip.partyName}</td>
                              <td className="p-4 text-gray-500">{trip.fromLocation} <span className="text-gray-300 mx-1">➝</span> {trip.toLocation}</td>
                              {editTripId === trip.id ? (
                                  <>
                                    <td className="p-4 text-right"><input type="number" className="w-20 border rounded p-1 text-right" value={tripEditForm.quantity} onChange={e => setTripEditForm({...tripEditForm, quantity: Number(e.target.value)})} /></td>
                                    <td className="p-4 text-right"><input type="number" className="w-20 border rounded p-1 text-right" value={tripEditForm.amount} onChange={e => setTripEditForm({...tripEditForm, amount: Number(e.target.value)})} /></td>
                                  </>
                              ) : (
                                  <>
                                    <td className="p-4 text-right font-mono">{trip.quantity}</td>
                                    <td className="p-4 text-right font-mono font-medium">${trip.amount}</td>
                                  </>
                              )}
                              <td className="p-4 text-gray-500 text-xs">{trip.vehicleNumber}</td>
                              <td className="p-4 text-right">
                                  <div className="flex justify-end gap-2">
                                    {editTripId === trip.id ? (
                                        <>
                                            <button type="button" onClick={() => setEditTripId(null)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><X size={16}/></button>
                                            <button type="button" onClick={() => handleSaveTrip(trip.id)} className="p-1.5 text-green-600 hover:bg-green-50 rounded"><Save size={16}/></button>
                                        </>
                                    ) : (
                                        <>
                                            <button type="button" onClick={() => handleEditTrip(trip)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Edit"><Edit2 size={16}/></button>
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
        </div>
     );
  }

  // STEP 1 & STEP 2 Views (Simplified for Brevity as Changes were mainly in DataStore)
  if (currentMode === 'STEP_1') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
           <h3 className="text-xl font-bold">Step 1: Select Trips</h3>
           <button onClick={() => setCurrentMode('DATASTORE')} className="px-4 py-2 bg-gray-200 rounded">View History</button>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <label className="block text-sm font-medium mb-2">Select Party</label>
          <select value={selectedParty} onChange={e => { setSelectedParty(e.target.value); setSelectedTripIds([]); }} className="w-full border p-3 rounded mb-6">
            <option value="">-- Select Party --</option>
            {parties.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {selectedParty && (
             <div className="space-y-2 mb-6">
                <h4 className="font-bold text-gray-700">Available Trips</h4>
                {storedTrips.filter(t => t.partyName === selectedParty && !invoices.some(inv => inv.tripIds.includes(t.id))).map(trip => (
                  <div key={trip.id} onClick={() => toggleTripSelection(trip.id)} className={`p-3 rounded border cursor-pointer flex justify-between items-center ${selectedTripIds.includes(trip.id) ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500' : 'hover:bg-gray-50'}`}>
                    <div><span className="font-mono text-xs text-gray-500">{trip.date}</span><p className="font-semibold">{trip.fromLocation} ➝ {trip.toLocation}</p></div>
                    <div className="flex items-center gap-4"><span className="font-bold">${trip.amount}</span>{selectedTripIds.includes(trip.id) && <CheckSquare className="text-blue-600" />}</div>
                  </div>
                ))}
                {storedTrips.filter(t => t.partyName === selectedParty && !invoices.some(inv => inv.tripIds.includes(t.id))).length === 0 && <p className="text-gray-400">No unbilled trips.</p>}
             </div>
          )}
          <div className="flex justify-end">
             <button onClick={handleContinue} disabled={!selectedParty || selectedTripIds.length === 0} className="px-8 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2">Continue <ArrowRight size={20}/></button>
          </div>
        </div>
      </div>
    );
  }

  const selectedTrips = trips.filter(t => selectedTripIds.includes(t.id));
  const totalAmt = selectedTrips.reduce((acc, t) => acc + t.amount, 0);
  const taxes = formData.taxType === 'IGST' ? totalAmt * 0.12 : totalAmt * 0.12;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
       <button onClick={() => setCurrentMode('STEP_1')} className="text-gray-500 hover:text-gray-800 flex items-center gap-2 mb-4"><ArrowLeft size={16}/> Back to Selection</button>
       <div className="bg-white rounded-lg shadow-lg overflow-hidden border">
         <div className="bg-slate-800 text-white p-6 flex justify-between items-center"><h2 className="text-2xl font-bold">Invoice Details</h2><div className="text-right"><p className="text-sm opacity-70">Total Amount</p><p className="text-2xl font-bold">${(totalAmt + taxes).toFixed(2)}</p></div></div>
         <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
               <div className="bg-gray-50 p-4 rounded border"><h4 className="font-bold text-gray-700 mb-2 border-b pb-1">Sender Details</h4>
                  <input className="w-full bg-transparent border-none font-bold text-lg p-0 mb-1 placeholder-gray-400" placeholder="Business Name" value={formData.companyName} onChange={e => setFormData({...formData, companyName: e.target.value})} />
                  <textarea rows={2} className="w-full bg-transparent border-none text-sm p-0 mb-1 resize-none placeholder-gray-400" placeholder="Address" value={formData.companyAddress} onChange={e => setFormData({...formData, companyAddress: e.target.value})} />
                  <input className="w-full bg-transparent border-none text-sm p-0 mb-1 placeholder-gray-400" placeholder="Contact Info" value={formData.companyContact} onChange={e => setFormData({...formData, companyContact: e.target.value})} />
                  <div className="flex items-center gap-2 mt-2"><span className="text-xs font-bold text-gray-500 whitespace-nowrap">My GSTIN:</span><input className="w-full bg-transparent border-b border-dashed border-gray-300 text-sm p-0 placeholder-gray-400 focus:border-blue-500" placeholder="Enter Company GSTIN" value={formData.companyGstin} onChange={e => setFormData({...formData, companyGstin: e.target.value})} /></div>
                  <div className="mt-3 pt-3 border-t border-gray-200"><p className="text-xs font-bold text-gray-500 mb-2">Bank Details (Printed on Invoice)</p><input className="w-full bg-transparent border-none text-sm p-0 mb-1 placeholder-gray-400" placeholder="Bank Name (e.g. HDFC Bank)" value={formData.companyBankName} onChange={e => setFormData({...formData, companyBankName: e.target.value})} /><input className="w-full bg-transparent border-none text-sm p-0 mb-1 placeholder-gray-400" placeholder="Account Number" value={formData.companyAccountNumber} onChange={e => setFormData({...formData, companyAccountNumber: e.target.value})} /><input className="w-full bg-transparent border-none text-sm p-0 mb-1 placeholder-gray-400" placeholder="IFSC Code" value={formData.companyIfscCode} onChange={e => setFormData({...formData, companyIfscCode: e.target.value})} /></div>
                  <p className="text-xs text-gray-400 mt-2">* Changes here will be saved as default</p>
               </div>
               <div><label className="block text-sm font-medium mb-1">Invoice Number</label><input className="w-full border p-2 rounded bg-gray-50" value={formData.invoiceNumber} readOnly /></div>
               <div><label className="block text-sm font-medium mb-1">Invoice Date</label><input type="date" className="w-full border p-2 rounded" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} /></div>
               <div><label className="block text-sm font-medium mb-1">Vehicle No</label><input list="vehicles" className="w-full border p-2 rounded" value={formData.vehicleNumber} onChange={e => setFormData({...formData, vehicleNumber: e.target.value})} placeholder="Select or Type" /><datalist id="vehicles">{vehicles.map(v => <option key={v.id} value={v.number} />)}</datalist></div>
               <div><label className="block text-sm font-medium mb-1">Place of Supply</label><input required className="w-full border p-2 rounded border-blue-300 bg-blue-50" value={formData.placeOfSupply} onChange={e => setFormData({...formData, placeOfSupply: e.target.value})} placeholder="e.g. Haryana" /></div>
            </div>
            <div className="space-y-6">
               <div className="bg-blue-50 p-4 rounded border border-blue-100"><h4 className="font-bold text-blue-800 mb-2 border-b border-blue-200 pb-1">Bill To (Party Details)</h4><div className="space-y-3"><input className="w-full p-2 rounded border" value={selectedParty} readOnly /><textarea rows={2} placeholder="Address" className="w-full p-2 rounded border" value={formData.partyAddress} onChange={e => setFormData({...formData, partyAddress: e.target.value})} /><input placeholder="GSTIN" className="w-full p-2 rounded border" value={formData.partyGstin} onChange={e => setFormData({...formData, partyGstin: e.target.value})} /><input placeholder="Mobile No" className="w-full p-2 rounded border" value={formData.partyMobile} onChange={e => setFormData({...formData, partyMobile: e.target.value})} /></div><p className="text-xs text-blue-600 mt-2">* Details will be auto-saved for next time.</p></div>
               <div><h4 className="font-bold text-gray-700 mb-2">Tax Configuration</h4><div className="flex gap-4"><label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="tax" checked={formData.taxType === 'CGST_SGST'} onChange={() => setFormData({...formData, taxType: 'CGST_SGST'})} /><span>CGST (6%) + SGST (6%)</span></label><label className="flex items-center gap-2 cursor-pointer"><input type="radio" name="tax" checked={formData.taxType === 'IGST'} onChange={() => setFormData({...formData, taxType: 'IGST'})} /><span>IGST (12%)</span></label></div></div>
            </div>
         </div>
         <div className="p-6 bg-gray-100 flex justify-end gap-4"><button onClick={() => setCurrentMode('STEP_1')} className="px-6 py-3 bg-white border rounded text-gray-700 font-bold hover:bg-gray-50">Cancel</button><button onClick={handleGenerate} className="px-6 py-3 bg-blue-600 text-white rounded font-bold hover:bg-blue-700 shadow-lg flex items-center gap-2"><CheckSquare size={18}/> Generate Invoice</button></div>
       </div>
    </div>
  );
};