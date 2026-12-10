
import { useEffect, useMemo, useState } from "react";

const inputClass =
  "w-full rounded-xl border border-[#e5ddd2] bg-white px-3 py-2.5 text-sm text-[#352b23] outline-none focus:border-[#9a7655] dark:border-[#494137] dark:bg-[#29251f] dark:text-[#f3eadf]";

const mutedClass = "text-sm text-[#81766b] dark:text-[#b8aa99]";

export default function CookDirectMessages({
  cooks = [],
  messages = [],
  currentUser = null,
  selectedCookUid = "",
  onSelectCook,
  onSendMessage,
  loading = false,
  sending = false,
  error = "",
}) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState("");

  const selectedCook = useMemo(
    () => cooks.find((cook) => cook.uid === selectedCookUid) || null,
    [cooks, selectedCookUid]
  );

  const conversation = useMemo(() => {
    if (!selectedCookUid || !currentUser?.uid) return [];

    return messages
      .filter((message) => {
        const isPair =
          (message.senderUid === currentUser.uid &&
            message.recipientUid === selectedCookUid) ||
          (message.senderUid === selectedCookUid &&
            message.recipientUid === currentUser.uid);

        return isPair;
      })
      .sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() || 0;
        const bTime = b.createdAt?.toMillis?.() || 0;
        return aTime - bTime;
      });
  }, [messages, selectedCookUid, currentUser?.uid]);

  useEffect(() => {
    setDraft("");
    setLocalError("");
  }, [selectedCookUid]);

  const send = async (event) => {
    event.preventDefault();
    setLocalError("");

    const message = draft.trim();

    if (!selectedCook) {
      setLocalError("Select a Cook first.");
      return;
    }

    if (!message) {
      setLocalError("Write a message before sending.");
      return;
    }

    if (typeof onSendMessage !== "function") {
      setLocalError("The messaging action is not connected yet.");
      return;
    }

    await onSendMessage(selectedCook, message);
    setDraft("");
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-[#352b23] dark:text-[#f3eadf]">
          Private Cook Messages
        </h2>
        <p className={mutedClass}>
          Communicate directly with one Cook. Messages are not displayed to
          other Cooks.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid min-h-[430px] gap-4 md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-[#e5ddd2] bg-white p-3 dark:border-[#494137] dark:bg-[#29251f]">
          <h3 className="mb-3 px-2 text-sm font-bold text-[#655e55] dark:text-[#c4b9aa]">
            Approved Cooks
          </h3>

          <div className="space-y-2">
            {cooks.map((cook) => {
              const active = cook.uid === selectedCookUid;

              return (
                <button
                  key={cook.uid}
                  type="button"
                  onClick={() => onSelectCook?.(cook)}
                  className={`w-full rounded-xl px-3 py-3 text-left transition ${
                    active
                      ? "bg-[#eee3d6] text-[#654a34] dark:bg-[#45382d] dark:text-[#f0d8bd]"
                      : "text-[#352b23] hover:bg-[#f7f3ed] dark:text-[#f3eadf] dark:hover:bg-[#211e1a]"
                  }`}
                >
                  <p className="text-sm font-semibold">
                    {cook.fullName || cook.name || "Cook"}
                  </p>
                  <p className="mt-1 truncate text-xs opacity-70">
                    {cook.email || ""}
                  </p>
                </button>
              );
            })}

            {cooks.length === 0 && (
              <p className={`px-2 ${mutedClass}`}>No Cooks available.</p>
            )}
          </div>
        </aside>

        <div className="flex min-h-[430px] flex-col overflow-hidden rounded-2xl border border-[#e5ddd2] bg-white dark:border-[#494137] dark:bg-[#29251f]">
          <div className="border-b border-[#e5ddd2] px-4 py-3 dark:border-[#494137]">
            {selectedCook ? (
              <>
                <h3 className="font-bold text-[#352b23] dark:text-[#f3eadf]">
                  {selectedCook.fullName || selectedCook.name || "Cook"}
                </h3>
                <p className={mutedClass}>
                  Private conversation
                </p>
              </>
            ) : (
              <p className={mutedClass}>Select a Cook to open a conversation.</p>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf8f5] p-4 dark:bg-[#211e1a]">
            {!selectedCook ? (
              <p className={mutedClass}>Your conversation will appear here.</p>
            ) : loading ? (
              <p className={mutedClass}>Loading messages...</p>
            ) : conversation.length === 0 ? (
              <p className={mutedClass}>
                No messages yet. Start the conversation.
              </p>
            ) : (
              conversation.map((message) => {
                const mine = message.senderUid === currentUser?.uid;

                return (
                  <div
                    key={message.id}
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        mine
                          ? "bg-[#76563b] text-white"
                          : "border border-[#e5ddd2] bg-white text-[#352b23] dark:border-[#494137] dark:bg-[#29251f] dark:text-[#f3eadf]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words text-sm">
                        {message.message}
                      </p>
                      <p
                        className={`mt-2 text-[10px] ${
                          mine ? "text-white/70" : "text-[#81766b] dark:text-[#b8aa99]"
                        }`}
                      >
                        {mine ? "You" : message.senderName || "Cook"}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={send}
            className="border-t border-[#e5ddd2] p-3 dark:border-[#494137]"
          >
            <div className="flex items-end gap-2">
              <textarea
                className={inputClass}
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  selectedCook ? "Write a private message..." : "Select a Cook first"
                }
                disabled={!selectedCook || sending}
              />
              <button
                type="submit"
                disabled={!selectedCook || sending || !draft.trim()}
                className="shrink-0 rounded-xl bg-[#76563b] px-4 py-3 text-sm font-bold text-white hover:bg-[#62452e] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </div>

            {localError && (
              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                {localError}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
