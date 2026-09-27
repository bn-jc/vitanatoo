import { Activity, CheckCircle2, XCircle, MessageSquare } from "lucide-react";
import type { Guest, Message } from "@/lib/invitations";
import { formatRelativeTime } from "@/lib/date-utils";

const MAX_ITEMS = 6;

type ActivityItem =
  | { kind: "rsvp"; id: string; at: string; guest: Guest }
  | { kind: "message"; id: string; at: string; message: Message };

interface RecentActivityProps {
  guests: Guest[];
  messages: Message[];
  requireMessageModeration?: boolean;
}

/**
 * The latest things guests did: RSVPs they answered themselves (Guest.respondedAt,
 * which owner edits never set) and guestbook messages, newest first.
 */
export function getRecentActivity(guests: Guest[], messages: Message[], limit = MAX_ITEMS): ActivityItem[] {
  const rsvps: ActivityItem[] = guests
    .filter(g => g.respondedAt && g.status !== "PENDING")
    .map(g => ({ kind: "rsvp", id: `g-${g.id}`, at: g.respondedAt as string, guest: g }));
  const notes: ActivityItem[] = messages.map(m => ({ kind: "message", id: `m-${m.id}`, at: m.createdAt, message: m }));
  return [...rsvps, ...notes]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit);
}

export default function RecentActivity({ guests, messages, requireMessageModeration }: RecentActivityProps) {
  const items = getRecentActivity(guests, messages);

  return (
    <div className="recent-activity glass">
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
        <Activity size={19} style={{ color: "hsl(var(--p))" }} />
        <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.25rem", fontWeight: 700, margin: 0 }}>
          Atividade Recente
        </h3>
      </div>

      {items.length === 0 ? (
        <p style={{ color: "hsl(var(--fg2))", fontSize: "0.85rem", lineHeight: 1.5, margin: 0 }}>
          Ainda sem atividade. As respostas dos convidados e as mensagens do mural aparecem aqui.
        </p>
      ) : (
        <ul className="recent-activity-list">
          {items.map(item => (
            <li key={item.id} className="recent-activity-item">
              <ActivityIcon item={item} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <ActivityText item={item} requireMessageModeration={requireMessageModeration} />
              </div>
              <time dateTime={item.at} className="recent-activity-time">{formatRelativeTime(item.at)}</time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ActivityIcon({ item }: { item: ActivityItem }) {
  if (item.kind === "message") return <MessageSquare size={17} style={{ color: "hsl(var(--p))", flexShrink: 0 }} />;
  return item.guest.status === "CONFIRMED"
    ? <CheckCircle2 size={17} style={{ color: "hsl(145 60% 45%)", flexShrink: 0 }} />
    : <XCircle size={17} style={{ color: "hsl(0 80% 60%)", flexShrink: 0 }} />;
}

function ActivityText({ item, requireMessageModeration }: { item: ActivityItem; requireMessageModeration?: boolean }) {
  if (item.kind === "rsvp") {
    const { guest } = item;
    if (guest.status === "DECLINED") {
      return <span><strong>{guest.name}</strong> não vai poder ir</span>;
    }
    return (
      <span>
        <strong>{guest.name}</strong> confirmou presença
        {guest.count > 1 && <span style={{ color: "hsl(var(--fg2))" }}> · {guest.count} pessoas</span>}
      </span>
    );
  }

  const { message } = item;
  const pending = requireMessageModeration && !message.approved;
  return (
    <>
      <span>
        <strong>{message.author}</strong> deixou uma mensagem no mural
        {pending && <span className="recent-activity-badge">Por aprovar</span>}
      </span>
      <span className="recent-activity-quote">&ldquo;{message.content}&rdquo;</span>
    </>
  );
}
