import React, { useState, useRef, useEffect } from 'react';
import { useFleet } from '../context/FleetContext';
import { Send, Paperclip, Image as ImageIcon, FileText, Check, CheckCheck, Download } from 'lucide-react';
import { Message, UserRole } from '../types';

interface ChatSystemProps {
  otherUserId: string; // If admin, this is driverId. If driver, this is 'admin'
  otherUserName: string;
}

export const ChatSystem: React.FC<ChatSystemProps> = ({ otherUserId, otherUserName }) => {
  const { currentUser, messages, sendMessage, markAsRead } = useFleet();
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingAttachmentType, setPendingAttachmentType] = useState<'IMAGE' | 'PDF' | null>(null);

  // Normalize IDs for the conversation
  // Admin is always 'admin', Driver is their specific ID
  const myId = currentUser?.role === UserRole.ADMIN ? 'admin' : currentUser?.id || '';
  const partnerId = otherUserId; // This should be passed in correctly (either 'admin' or driverId)

  // Filter messages between current user and the specific "other" user
  const chatMessages = messages.filter(m => 
    (m.senderId === myId && m.receiverId === partnerId) ||
    (m.senderId === partnerId && m.receiverId === myId)
  ).sort((a, b) => a.timestamp - b.timestamp);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages]);

  // Mark as read when opening chat or receiving new message from partner
  useEffect(() => {
    const unreadFromPartner = chatMessages.some(m => m.senderId === partnerId && !m.read);
    if (unreadFromPartner) {
        // We read messages sent BY the partner, TO us (myId)
        markAsRead(partnerId, myId);
    }
  }, [chatMessages, partnerId, myId, markAsRead]);

  const handleSend = () => {
    if (!inputText.trim()) return;
    
    sendMessage({
      senderId: myId,
      senderName: currentUser?.role === UserRole.ADMIN ? 'Administrator' : currentUser!.name,
      receiverId: partnerId,
      text: inputText,
    });
    setInputText('');
  };

  const triggerFileInput = (type: 'IMAGE' | 'PDF') => {
    setPendingAttachmentType(type);
    if (fileInputRef.current) {
        fileInputRef.current.accept = type === 'IMAGE' ? 'image/*' : 'application/pdf';
        fileInputRef.current.click();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !pendingAttachmentType) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          const base64 = event.target?.result as string;
          sendMessage({
              senderId: myId,
              senderName: currentUser?.role === UserRole.ADMIN ? 'Administrator' : currentUser!.name,
              receiverId: partnerId,
              text: pendingAttachmentType === 'IMAGE' ? '📷 Image Attachment' : '📄 Document Attachment',
              attachmentType: pendingAttachmentType,
              attachmentUrl: base64
          });
      };
      reader.readAsDataURL(file);
      e.target.value = ''; // Reset input
      setPendingAttachmentType(null);
  };

  return (
    <div className="flex flex-col h-full bg-white border rounded-lg shadow-sm">
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        onChange={handleFileSelect}
      />
      <div className="p-4 border-b bg-gray-50 rounded-t-lg flex justify-between items-center">
        <div>
            <h3 className="font-semibold text-gray-700">Chat with {otherUserName}</h3>
            <p className="text-xs text-gray-400">{currentUser?.role === UserRole.ADMIN ? 'Viewing Driver Chat' : 'Support Line'}</p>
        </div>
        <div className="flex -space-x-2">
            {/* Visual fluff for chat header */}
            <div className="w-8 h-8 rounded-full bg-blue-100 border-2 border-white flex items-center justify-center text-xs font-bold text-blue-600">
                {otherUserName.charAt(0)}
            </div>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50" ref={scrollRef}>
        {chatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-2">
             <div className="bg-gray-100 p-4 rounded-full"><Send size={24} className="opacity-20"/></div>
             <p className="text-sm">No messages yet. Start conversation.</p>
          </div>
        )}
        {chatMessages.map(msg => {
          const isMe = msg.senderId === myId;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[70%] rounded-2xl px-4 py-3 shadow-sm ${isMe ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-gray-800 border rounded-bl-none'}`}>
                {msg.attachmentType && (
                  <div className="mb-2">
                    {msg.attachmentType === 'IMAGE' ? (
                      <div className="relative group">
                          <img src={msg.attachmentUrl} alt="attachment" className="rounded-lg w-full max-w-sm h-auto border border-white/20" />
                          <a 
                             href={msg.attachmentUrl} 
                             download={`image-${msg.timestamp}.png`}
                             className="absolute bottom-2 right-2 bg-black/50 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                             title="Download Image"
                          >
                             <Download size={16}/>
                          </a>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 bg-black/10 p-2 rounded">
                        <FileText size={16} />
                        <span className="text-xs underline font-medium truncate max-w-[150px]">Document.pdf</span>
                        <a 
                            href={msg.attachmentUrl} 
                            download={`document-${msg.timestamp}.pdf`}
                            className="ml-2 bg-white/20 p-1 rounded hover:bg-white/30"
                            title="Download PDF"
                        >
                            <Download size={14}/>
                        </a>
                      </div>
                    )}
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                <div className={`flex items-center justify-end gap-1 mt-1 ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
                    <span className="text-[10px] opacity-80">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMe && (
                        msg.read ? <CheckCheck size={12} className="opacity-100"/> : <Check size={12} className="opacity-70"/>
                    )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t bg-white flex items-center gap-2 rounded-b-lg">
        <button onClick={() => triggerFileInput('IMAGE')} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors" title="Attach Image">
          <ImageIcon size={20} />
        </button>
        <button onClick={() => triggerFileInput('PDF')} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors" title="Attach Document">
          <Paperclip size={20} />
        </button>
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message..."
          className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
        />
        <button onClick={handleSend} disabled={!inputText.trim()} className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};