import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import EmptyState from '../components/EmptyState';

export default function MessagesPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const loadThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/threads');
      const list = data.threads || [];
      setThreads(list);
      if (list.length > 0 && !selected) {
        setSelected(list[0]);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selected]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!selected) return;
    api
      .get(`/messages/request/${selected.serviceRequestId}`)
      .then((res) => setMessages(res.data.messages || []))
      .catch(() => {});
  }, [selected]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    try {
      await api.post('/messages', {
        serviceRequestId: selected.serviceRequestId,
        recipientId: selected.otherUser?._id,
        content: text,
      });
      setText('');
      const res = await api.get(`/messages/request/${selected.serviceRequestId}`);
      setMessages(res.data.messages || []);
      loadThreads();
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-6">Messages</h1>

      {loading ? (
        <div className="h-96 bg-slate-200 rounded-3xl animate-pulse" />
      ) : threads.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No active conversations"
          description="Messages between customers and workers for service requests appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm min-h-[520px]">
          {/* Threads List */}
          <div className="border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100">
            {threads.map((t) => {
              const active = selected?.serviceRequestId === t.serviceRequestId;
              return (
                <button
                  key={t.serviceRequestId}
                  type="button"
                  onClick={() => setSelected(t)}
                  className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${
                    active ? 'bg-brand-50/70 border-l-4 border-brand-600' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {t.otherUser?.name || 'User'}
                    </span>
                    {t.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-bold">
                        {t.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-brand-700 truncate mt-0.5">
                    {t.requestTitle}
                  </p>
                  <p className="text-xs text-slate-500 truncate mt-1">{t.lastMessage}</p>
                </button>
              );
            })}
          </div>

          {/* Active Chat */}
          <div className="md:col-span-2 flex flex-col h-[520px]">
            {selected && (
              <>
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                  <div>
                    <p className="font-bold text-sm text-slate-900">
                      {selected.otherUser?.name} ({selected.otherUser?.role})
                    </p>
                    <p className="text-xs text-slate-500">{selected.requestTitle}</p>
                  </div>
                  <Link
                    to={`/requests/${selected.serviceRequestId}`}
                    className="text-xs font-bold text-brand-600 hover:underline"
                  >
                    View Request →
                  </Link>
                </div>

                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {messages.map((m) => {
                    const mine = m.sender?._id === user?._id;
                    return (
                      <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                            mine
                              ? 'bg-brand-600 text-white'
                              : 'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}
                        >
                          <p>{m.content}</p>
                          <p className="text-[10px] opacity-70 mt-1">
                            {new Date(m.createdAt).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-4 border-t border-slate-200 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
