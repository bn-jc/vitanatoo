export interface GalleryImage {
  url: string;
  caption?: string;
}

export interface Invitation {
  id: string;
  userId?: string;
  title: string;
  brideName: string;
  groomName: string;
  brideImage?: string | null;
  groomImage?: string | null;
  eventDate?: string;
  location?: string;
  message?: string;
  templateId?: string;
  status: 'DRAFT' | 'PUBLISHED';
  isPaid: boolean;
  paidAt?: string;
  tier: 'tier1' | 'tier2' | 'tier3';
  createdAt: string;
  payment?: any;
  gracePeriodInfo?: {
    isActive: boolean;
    remainingMs: number;
    gracePeriodHours: number;
  };

  // New features
  showCountdown: boolean;
  showVideo: boolean;
  videoUrl?: string; // Generic video (YouTube/Vimeo)
  showGuestbook: boolean;
  showGallery?: boolean;
  galleryLayout?: 'grid' | 'carousel' | 'masonry' | 'stacked';
  galleryImages: GalleryImage[];
  showStory: boolean;
  storyTitle?: string;
  storyContent?: string;
  storyImage?: string;
  showProgram: boolean;
  programItems: ProgramItem[];
  musicUrl?: string;
  splashImage?: string;
  showSeating: boolean;
  seatingRevealDate?: string;
  showRegistry: boolean;
  registryItems: RegistryItem[];
  registryAccounts: RegistryAccount[];
  
  // Advanced Styles Overrides
  customColors?: {
    primary?: string;
    secondary?: string;
    bg?: string;
    card?: string;
    text?: string;
    muted?: string;
  };
  photoShape?: 'arch' | 'diamond' | 'circle' | 'square' | 'polaroid' | 'squircle' | 'heart';
  layout?: 'centered';
  borderStyle?: 'none' | 'thin' | 'ornate';
  programAlignment?: 'left' | 'center' | 'right';
  requireMessageModeration?: boolean;
  specialEffect?: 'petals' | 'confetti' | 'none';
  showSplash?: boolean;
  splashStyle?: 'envelope' | 'clean' | 'hero' | 'gatefold';
  showParents?: boolean;

  brideFather?: string;
  brideMother?: string;
  groomFather?: string;
  groomMother?: string;
  welcomeText?: string;
  eventTitle?: string;
  parentsText?: string;
  programTitle?: string;
  galleryTitle?: string;
  messagesTitle?: string;
  rsvpTitle?: string;
  seatingTitle?: string;
  registryTitle?: string;
  splashIntro?: string;
  splashButton?: string;
  coupleTitle?: string;
  coupleSubtitle?: string;
  rsvpDeadlineDate?: string;
}

export interface RegistryItem {
  id: string;
  name: string;
  price?: string;
  link?: string;
  image?: string;
  claimed?: boolean;
  claimedBy?: string;
}

export interface RegistryAccount {
  id: string;
  type: 'MPESA' | 'EMOLA' | 'MKESH' | 'IBAN' | 'OTHER';
  bankName?: string;
  accountHolder: string;
  accountNumber: string;
}

export interface Message {
  id: string;
  invitationId: string;
  author: string;
  content: string;
  createdAt: string;
  approved: boolean;
}

export interface ProgramItem {
  id: string;
  time: string;
  title: string;
  location: string;
  map?: string;
}

export interface Guest {
  id: string;
  invitationId: string;
  name: string;
  phone?: string;
  count: number;
  status: 'PENDING' | 'CONFIRMED' | 'DECLINED';
  tableId?: string;
  createdAt?: string;
  openedCount?: number;
  message?: string;
}

export interface SentMessage {
  id: string;
  guestId: string;
  guest?: {
    name: string;
    phone: string | null;
  };
  invitationId: string;
  channel: 'SMS' | 'WHATSAPP';
  recipient: string;
  message: string;
  status: 'SENT' | 'FAILED';
  messageId?: string;
  createdAt: string;
}

export interface Table {
  id: string;
  invitationId: string;
  name: string;
  capacity: number;
}

export interface InviteColors {
  primary: string;
  secondary: string;
  bg: string;
  card: string;
  text: string;
  muted: string;
}

export interface InviteFonts {
  heading: string;
  body: string;
}

export const DEMO_ID = 'demo-vitana-premium';

export const DEMO_INVITATION: Invitation = {
  id: DEMO_ID,
  title: 'Vitana Premium Demo: Sarah & Michael',
  brideName: 'Sarah',
  groomName: 'Michael',
  welcomeText: 'Convidam vos ao',
  eventTitle: 'Casamento',
  parentsText: 'Com a bênção de Deus e de',
  brideMother: 'Helena Costa',
  brideFather: 'João Costa',
  groomMother: 'Catherine Bennett',
  groomFather: 'Robert Bennett',
  eventDate: '2026-12-25T17:00:00.000Z',
  location: 'Palácio de Queluz, Portugal',
  status: 'PUBLISHED',
  isPaid: true,
  tier: 'tier1',
  createdAt: '2026-05-16T12:00:00.000Z',
  templateId: 'vitana',
  showCountdown: true,
  showVideo: false,
  showGuestbook: true,
  showGallery: true,
  galleryLayout: 'stacked',
  galleryImages: [
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-1.jpg" },
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-3.jpg" },
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-gallery-6.jpg" },
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg" },
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-bride.jpg" },
    { url: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-groom.jpg" }
  ],
  showStory: true,
  storyTitle: 'Nossa Jornada',
  storyContent: 'Tudo começou numa tarde chuvosa em Lisboa. O que parecia um encontro casual transformou-se no amor de uma vida.',
  storyImage: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg",
  showProgram: true,
  programItems: [
    { id: '1', time: '17:00', title: 'Cerimónia Religiosa', location: 'Capela Real' },
    { id: '2', time: '18:30', title: 'Cocktail de Boas-vindas', location: 'Jardins Superiores' },
    { id: '3', time: '20:00', title: 'Jantar de Gala', location: 'Salão do Trono' }
  ],
  musicUrl: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-music.mp3",
  splashImage: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-splash.jpg",
  brideImage: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-bride.jpg",
  groomImage: "https://pub-a7526f42737d4228977f97144378414d.r2.dev/demo-groom.jpg",
  showSeating: true,
  showRegistry: false,
  registryItems: [],
  registryAccounts: [],
  specialEffect: 'petals',
  showSplash: true,
  splashStyle: 'envelope',
  coupleTitle: 'Dois Caminhos, Um Destino',
  coupleSubtitle: 'Onde o amor se une para sempre'
};

// ── Invitations ──────────────────────────────────────────────────────────────

export async function getInvitations(): Promise<Invitation[]> {
  try {
    const res = await fetch("/api/invitations");
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function getInvitation(id: string): Promise<Invitation | null> {
  if (id === DEMO_ID) return DEMO_INVITATION;
  try {
    const res = await fetch(`/api/invitations/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function saveInvitation(inv: Invitation): Promise<Invitation | null> {
  try {
    const res = await fetch(`/api/invitations/${inv.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inv)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteInvitation(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/invitations/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

export async function createInvitation(data: Partial<Invitation>): Promise<Invitation | null> {
  const payload = {
    title: `Casamento de ${data.brideName || 'Noiva'} & ${data.groomName || 'Noivo'}`,
    brideName: 'Noiva',
    groomName: 'Noivo',
    brideFather: '',
    brideMother: '',
    groomFather: '',
    groomMother: '',
    brideImage: 'https://images.unsplash.com/photo-1549417229-aa67d3263c09?q=80&w=2070',
    groomImage: 'https://images.unsplash.com/photo-1550005814-239401968846?q=80&w=2070',
    status: 'DRAFT',
    templateId: 'vitana',
    registryItems: [],
    registryAccounts: [],
    showCountdown: true,
    showGuestbook: true,
    showGallery: true,
    galleryImages: [
      { url: "https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1974" },
      { url: "https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070" },
      { url: "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2069" }
    ],
    showStory: true,
    storyTitle: 'Nossa História',
    storyContent: 'Tudo começou com um olhar, um sorriso e a certeza de que tínhamos encontrado algo especial.',
    storyImage: 'https://images.unsplash.com/photo-1519225495810-75123329584b?q=80&w=1974',
    showProgram: true,
    programItems: [
      { id: '1', time: '14:00', title: 'Cerimónia Religiosa', location: 'Catedral de Maputo', map: 'https://maps.app.goo.gl/atedralMaputo' },
      { id: '2', time: '16:00', title: 'Copo de Água', location: 'Salão Nobre', map: 'https://maps.app.goo.gl/salaoNobre' }
    ],
    showRegistry: false,
    // No default music URL — couples should upload their own
    splashImage: 'https://images.unsplash.com/photo-1519741497674-611481863552?q=80&w=2070',
    showSplash: true,
    splashStyle: 'envelope',
    showSeating: false,
    // Video is off by default — couples enable it explicitly
    showVideo: false,
    videoUrl: undefined,
    coupleTitle: 'Dois Caminhos, Um Destino',
    coupleSubtitle: 'Onde o amor se une para sempre',
    ...data,
  };

  try {
    const res = await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao criar convite: HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error: any) {
    console.error("createInvitation failed:", error);
    throw error;
  }
}

// ── Guests ───────────────────────────────────────────────────────────────────

export async function getGuests(invitationId: string): Promise<Guest[]> {
  if (invitationId === DEMO_ID) {
    return [
      { id: 'g1', invitationId: DEMO_ID, name: 'Ana Silva', count: 2, status: 'CONFIRMED', tableId: 'table-family' },
      { id: 'g2', invitationId: DEMO_ID, name: 'João Santos', count: 1, status: 'PENDING', tableId: 'table-family' }
    ];
  }
  try {
    const res = await fetch(`/api/guests?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function saveGuest(guest: Guest): Promise<Guest | null> {
  const isUpdate = !!guest.id;
  try {
    const url = isUpdate ? `/api/guests/${guest.id}` : "/api/guests";
    const res = await fetch(url, {
      method: isUpdate ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(guest)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Erro ao salvar convidado (status ${res.status})`);
    }
    return await res.json();
  } catch (err: any) {
    throw err;
  }
}

export async function deleteGuest(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/guests/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

export async function getGuest(id: string): Promise<Guest | null> {
  try {
    const res = await fetch(`/api/guests/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

// ── Messages ─────────────────────────────────────────────────────────────────

export async function getMessages(invitationId: string): Promise<Message[]> {
  try {
    const res = await fetch(`/api/messages?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function addMessage(data: Omit<Message, 'id' | 'createdAt' | 'approved'> & { guestId?: string }): Promise<Message | null> {
  try {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteMessage(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/messages/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

export async function updateMessage(id: string, data: Partial<Message>): Promise<Message | null> {
  try {
    const res = await fetch(`/api/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

// ── Tables ───────────────────────────────────────────────────────────────────

export async function getTables(invitationId: string): Promise<Table[]> {
  if (invitationId === DEMO_ID) {
    return [{ id: 'table-family', invitationId: DEMO_ID, name: 'Família Sarah', capacity: 10 }];
  }
  try {
    const res = await fetch(`/api/tables?invitationId=${invitationId}`);
    if (!res.ok) return [];
    return await res.json();
  } catch { return []; }
}

export async function saveTable(table: Table): Promise<Table | null> {
  const isUpdate = !!table.id;
  try {
    const url = isUpdate ? `/api/tables/${table.id}` : "/api/tables";
    const res = await fetch(url, {
      method: isUpdate ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(table)
    });
    if (!res.ok) return null;
    return await res.json();
  } catch { return null; }
}

export async function deleteTable(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/tables/${id}`, { method: "DELETE" });
    return res.ok;
  } catch { return false; }
}

export async function claimRegistryItem(invitationId: string, itemId: string, claimedBy: string, guestId?: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/registry/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, claimedBy, action: "claim", guestId })
    });
    return res.ok;
  } catch { return false; }
}

export async function unclaimRegistryItem(invitationId: string, itemId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/registry/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, action: "unclaim" })
    });
    return res.ok;
  } catch { return false; }
}


// ── Outbound logs ─────────────────────────────────────────────────────────────

export async function getSentMessages(invitationId: string): Promise<SentMessage[]> {
  try {
    const res = await fetch(`/api/invitations/${invitationId}/sent-messages`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

export async function logWhatsAppShare(guestId: string, message: string): Promise<boolean> {
  return logSentMessage(guestId, "WHATSAPP", message);
}

export function cleanAndFormatPhone(phone: string): string {
  let clean = phone.replace(/\D/g, "");
  if (clean.startsWith("258") && clean.length === 12) {
    return clean;
  }
  if (clean.length === 9 && clean.startsWith("8")) {
    return `258${clean}`;
  }
  return clean;
}

export function getMessagePreview(template: string, name: string, invitationId: string, guestId: string, origin: string): string {
  const path = `/invite/${invitationId}?g=${guestId}`;
  const url = `${origin}${path}`;
  return template.replace(/\{\{nome\}\}/g, name).replace(/\{\{link\}\}/g, url);
}

export function openWhatsAppShare({ phone, message }: { phone: string; message: string }) {
  const cleanPhone = cleanAndFormatPhone(phone);
  const encodedText = encodeURIComponent(message);
  const waUrl = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
  window.open(waUrl, "_blank");
}

export function openSMSShare({ phone, message }: { phone: string; message: string }) {
  const cleanPhone = cleanAndFormatPhone(phone);
  const encodedText = encodeURIComponent(message);
  const isIos = typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const smsUrl = `sms:${cleanPhone}${isIos ? '&' : '?'}body=${encodedText}`;
  window.open(smsUrl, "_blank");
}

export async function logSentMessage(guestId: string, channel: 'SMS' | 'WHATSAPP', message: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/guests/${guestId}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel, message })
    });
    return res.ok;
  } catch {
    return false;
  }
}


