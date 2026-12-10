import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../../firebase/firebase";

const panel =
  "rounded-2xl border border-[#E9E1D5] bg-white shadow-sm dark:border-[#39352F] dark:bg-[#24211D]";
const muted = "text-[#777168] dark:text-[#B9B0A5]";
const field =
  "w-full rounded-xl border border-[#DED5C9] bg-[#FFFEFC] px-3 py-2.5 text-sm text-[#29251F] outline-none focus:border-[#781F00] dark:border-[#51483D] dark:bg-[#191713] dark:text-[#F2EDE5]";

const time = (m) => m.createdAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;

// Live query that returns the matching documents.
function useRecords(name, key, uid, onError) {
  const [records, setRecords] = useState([]);

  useEffect(() => {
    if (!uid) return;

    return onSnapshot(
      query(collection(db, name), where(key, "==", uid)),
      (snapshot) => setRecords(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => {
        console.error(`${name} error:`, err);
        onError("Unable to load messages or contacts.");
      }
    );
  }, [name, key, uid, onError]);

  return records;
}

export default function CookChiefMessages({ userUid, displayName, recipes = [] }) {
  const [error, setError] = useState("");
  const [chosenUid, setChosenUid] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const sent = useRecords("cookMessages", "senderUid", userUid, setError);
  const received = useRecords("cookMessages", "recipientUid", userUid, setError);
  const assignments = useRecords("cookAssignments", "cookUid", userUid, setError);

  // Chief Cooks known from records this Cook is allowed to read.
  const contacts = new Map();
  [...recipes, ...assignments].forEach((r) => {
    if (r.createdBy) contacts.set(r.createdBy, r.createdByName || "Chief Cook");
  });
  [...received]
    .sort((a, b) => time(a) - time(b))
    .forEach((m) => contacts.set(m.senderUid, m.senderName || "Chief Cook"));

  const activeUid = chosenUid || contacts.keys().next().value || "";

  const conversation = [...sent, ...received]
    .filter((m) => m.senderUid === activeUid || m.recipientUid === activeUid)
    .sort((a, b) => time(a) - time(b));

  async function send(event) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !activeUid || sending) return;

    setSending(true);
    setError("");

    try {
      await addDoc(collection(db, "cookMessages"), {
        senderUid: userUid,
        recipientUid: activeUid,
        senderName: displayName,
        message,
        createdAt: serverTimestamp(),
      });
      setDraft("");
    } catch (err) {
      console.error("Send message error:", err);
      setError(
        err.code === "permission-denied"
          ? "Message not sent. This person may no longer be an approved Chief Cook."
          : "Message not sent. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="messages" className={`${panel} scroll-mt-24 p-5`}>
      <h3 className="font-bold text-[#3B261C] dark:text-[#F1E9DF]">✉ Message the Chief Cook</h3>

      {error && <p className="mt-3 text-xs text-red-600 dark:text-red-400">{error}</p>}

      {!activeUid ? (
        <p className={`mt-3 text-sm ${muted}`}>
          A Chief Cook will appear here once they publish a recipe, assign you one or message you.
        </p>
      ) : (
        <>
          <select
            aria-label="Chief Cook"
            value={activeUid}
            onChange={(e) => {
              setChosenUid(e.target.value);
              setDraft("");
              setError("");
            }}
            className={`mt-3 ${field}`}
          >
            {[...contacts].map(([uid, name]) => (
              <option key={uid} value={uid}>{name}</option>
            ))}
          </select>

          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
            {conversation.length === 0 && <p className={`text-sm ${muted}`}>No messages yet.</p>}
            {conversation.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-3 text-sm ${
                  m.senderUid === userUid
                    ? "ml-8 bg-[#781F00] text-white"
                    : "mr-8 bg-[#F7F2E9] dark:bg-[#302B25]"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.message}</p>
              </div>
            ))}
          </div>

          <form onSubmit={send} className="mt-3 space-y-2">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a private message..."
              className={field}
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="w-full rounded-xl bg-[#781F00] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </form>
        </>
      )}
    </section>
  );
}