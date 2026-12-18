import { useState } from 'react';
import Icon from '../components/Icon';

/** Buyer-supplier real-time messaging with offer negotiation cards. */
export default function MessagesPage({
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onAcceptOffer,
}) {
  const [draft, setDraft] = useState('');
  const [showConversation, setShowConversation] = useState(true);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const handleSend = (e) => {
    e.preventDefault();
    if (!draft.trim() || !activeThread) return;
    onSendMessage(activeThread.id, draft.trim());
    setDraft('');
  };

  return (
    <div className="messages-layout bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden grid grid-cols-12 h-[540px]">
      {/* Thread List */}
      <div className={`thread-list col-span-4 border-r border-gray-200 flex flex-col ${showConversation ? 'conversation-open' : ''}`}>
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Supplier &amp; Buyer Chats</h3>
          <p className="text-xs text-gray-500 mt-0.5">Direct Hingna MIDC negotiations</p>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {threads.map((thread) => {
            const isSelected = thread.id === activeThread?.id;
            const lastMsg = thread.messages[thread.messages.length - 1];
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => { onSelectThread(thread.id); setShowConversation(true); }}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  isSelected ? 'bg-brand-50/60' : 'hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-gray-900">{thread.partner}</span>
                  {thread.unread > 0 && (
                    <span className="bg-brand-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full">
                      {thread.unread}
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-medium text-brand-600 mt-0.5">
                  {thread.requestTag}
                </div>
                <p className="text-xs text-gray-500 truncate mt-1">{lastMsg?.text}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Conversation */}
      <div className={`thread-conversation col-span-8 flex flex-col min-w-0 ${showConversation ? 'conversation-open' : ''}`}>
        {activeThread && (
          <>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <button type="button" aria-label="Back to chats" onClick={() => setShowConversation(false)} className="md:hidden mr-2 p-2"><Icon name="arrow-left" className="h-5 w-5" /></button>
              <div>
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  {activeThread.partner}
                  <Icon name="shield-check" className="w-4 h-4 text-brand-500" />
                </h3>
                <p className="text-xs text-gray-500">
                  {activeThread.area} • {activeThread.requestTag}
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-green-50 text-green-700">
                Online
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/40">
              {activeThread.messages.map((msg) => {
                const isMe = msg.sender === 'me';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-md rounded-2xl px-4 py-2.5 text-sm ${
                        isMe
                          ? 'bg-sidebar text-white rounded-br-sm'
                          : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm shadow-xs'
                      }`}
                    >
                      <p>{msg.text}</p>

                      {msg.offer && (
                        <div className="mt-2.5 p-3 rounded-xl bg-brand-50 border border-brand-100 text-gray-900">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span>{msg.offer.part}</span>
                            <span className="text-brand-600">{msg.offer.total}</span>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-xs text-gray-500">ETA {msg.offer.eta}</span>
                            <button
                              type="button"
                              onClick={() => onAcceptOffer?.(activeThread.partner, msg.offer)}
                              className="px-3 py-1 rounded-md bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Reserve Offer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1">{msg.time}</span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="p-4 border-t border-gray-100 bg-white flex items-center gap-3"
            >
              <button
                type="button"
                title="Attach spec sheet"
                className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                <Icon name="paperclip" className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type message, counter-offer, or dispatch note..."
                className="flex-1 min-w-0 px-4 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:outline-none focus:border-brand-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Icon name="send" className="w-4 h-4" /> Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
