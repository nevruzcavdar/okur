import { supabase } from '@/lib/supabase';
import { Book, BookLog, BookQuote } from '@/types/book';

export interface SocialProfile {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  location?: string;
  website?: string;
  avatar_url?: string | null;
  is_pro?: boolean;
}

export interface FriendEntry {
  friendshipId: number;
  status: 'pending' | 'accepted';
  /** incoming = they asked me, outgoing = I asked them */
  direction: 'incoming' | 'outgoing';
  profile: SocialProfile;
}

export interface FriendActivity {
  profile: SocialProfile;
  log: BookLog;
}

interface LogRow {
  user_id: string;
  book_id: string;
  book: Book;
  shelf: 'read' | 'want_to_read' | null;
  is_favorite: boolean;
  rating: number | null;
  review: string | null;
  read_date?: string | null;
  is_reread?: boolean | null;
  tags?: string[] | null;
  quotes?: BookQuote[] | null;
  updated_at: string;
}

function db() {
  if (!supabase) throw new Error('Supabase yapılandırılmamış.');
  return supabase;
}

function rowToLog(row: LogRow): BookLog {
  return {
    book: row.book,
    shelf: row.shelf ?? undefined,
    isFavorite: row.is_favorite,
    rating: row.rating ?? undefined,
    review: row.review ?? undefined,
    readDate: row.read_date ?? undefined,
    isReread: row.is_reread ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : undefined,
    quotes: Array.isArray(row.quotes) ? row.quotes : undefined,
    updatedAt: row.updated_at,
  };
}

const PROFILE_COLS = 'id, username, display_name, bio, location, website, avatar_url, is_pro';

/* ---------- Profiles ---------- */

export async function getMyProfile(userId: string): Promise<SocialProfile | null> {
  const { data } = await db().from('profiles').select(PROFILE_COLS).eq('id', userId).maybeSingle();
  return (data as SocialProfile | null) ?? null;
}

export async function getProfileByUsername(username: string): Promise<SocialProfile | null> {
  const { data } = await db()
    .from('profiles')
    .select(PROFILE_COLS)
    .eq('username', username.toLowerCase())
    .maybeSingle();
  return (data as SocialProfile | null) ?? null;
}

export async function updateMyProfile(
  userId: string,
  patch: {
    display_name?: string;
    bio?: string;
    location?: string;
    website?: string;
    avatar_url?: string | null;
    is_pro?: boolean;
  }
): Promise<void> {
  const { error } = await db()
    .from('profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

export async function isUsernameAvailable(name: string): Promise<boolean> {
  const { data, error } = await db().rpc('username_available', { name });
  if (error) throw error;
  return Boolean(data);
}

export async function deleteMyAccount(): Promise<void> {
  const { error } = await db().rpc('delete_my_account');
  if (error) throw error;
}

export async function searchProfiles(query: string, myId: string): Promise<SocialProfile[]> {
  const q = query.trim().replace(/[%,()]/g, '');
  if (q.length < 2) return [];
  const { data, error } = await db()
    .from('profiles')
    .select(PROFILE_COLS)
    .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
    .neq('id', myId)
    .limit(20);
  if (error) throw error;
  return (data ?? []) as SocialProfile[];
}

/* ---------- Friendships ---------- */

export async function getFriendships(myId: string): Promise<FriendEntry[]> {
  const { data, error } = await db()
    .from('friendships')
    .select('id, requester_id, addressee_id, status')
    .or(`requester_id.eq.${myId},addressee_id.eq.${myId}`);
  if (error) throw error;

  const rows = (data ?? []) as {
    id: number;
    requester_id: string;
    addressee_id: string;
    status: 'pending' | 'accepted';
  }[];
  if (rows.length === 0) return [];

  const otherIds = rows.map((r) => (r.requester_id === myId ? r.addressee_id : r.requester_id));
  const { data: profiles, error: pErr } = await db()
    .from('profiles')
    .select(PROFILE_COLS)
    .in('id', otherIds);
  if (pErr) throw pErr;
  const byId = new Map(((profiles ?? []) as SocialProfile[]).map((p) => [p.id, p]));

  return rows.flatMap((r) => {
    const otherId = r.requester_id === myId ? r.addressee_id : r.requester_id;
    const profile = byId.get(otherId);
    if (!profile) return [];
    return [
      {
        friendshipId: r.id,
        status: r.status,
        direction: r.requester_id === myId ? ('outgoing' as const) : ('incoming' as const),
        profile,
      },
    ];
  });
}

export async function sendFriendRequest(myId: string, otherId: string): Promise<void> {
  const { error } = await db()
    .from('friendships')
    .insert({ requester_id: myId, addressee_id: otherId, status: 'pending' });
  if (error) throw error;
}

export async function acceptFriendRequest(friendshipId: number): Promise<void> {
  const { error } = await db().from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
  if (error) throw error;
}

export async function removeFriendship(friendshipId: number): Promise<void> {
  const { error } = await db().from('friendships').delete().eq('id', friendshipId);
  if (error) throw error;
}

/* ---------- Library sync ---------- */

export async function pullLogs(userId: string): Promise<Record<string, BookLog>> {
  const { data, error } = await db().from('book_logs').select('*').eq('user_id', userId);
  if (error) throw error;
  const result: Record<string, BookLog> = {};
  for (const row of (data ?? []) as LogRow[]) result[row.book_id] = rowToLog(row);
  return result;
}

export async function pushLog(userId: string, log: BookLog): Promise<void> {
  const { error } = await db()
    .from('book_logs')
    .upsert({
      user_id: userId,
      book_id: log.book.id,
      book: { ...log.book, description: undefined },
      shelf: log.shelf ?? null,
      is_favorite: log.isFavorite,
      rating: log.rating ?? null,
      review: log.review ?? null,
      read_date: log.readDate ?? null,
      is_reread: Boolean(log.isReread),
      tags: log.tags ?? [],
      quotes: log.quotes ?? [],
      updated_at: log.updatedAt,
    });
  if (error) throw error;
}

export async function deleteLog(userId: string, bookId: string): Promise<void> {
  const { error } = await db().from('book_logs').delete().eq('user_id', userId).eq('book_id', bookId);
  if (error) throw error;
}

/** A friend's (or own) library; RLS only returns rows for accepted friends. */
export async function fetchUserLogs(userId: string): Promise<BookLog[]> {
  const { data, error } = await db()
    .from('book_logs')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as LogRow[]).map(rowToLog);
}

export async function fetchFriendsActivity(
  friends: SocialProfile[],
  limit = 20
): Promise<FriendActivity[]> {
  if (friends.length === 0) return [];
  const { data, error } = await db()
    .from('book_logs')
    .select('*')
    .in(
      'user_id',
      friends.map((f) => f.id)
    )
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  const byId = new Map(friends.map((f) => [f.id, f]));
  return ((data ?? []) as LogRow[]).flatMap((row) => {
    const profile = byId.get(row.user_id);
    return profile ? [{ profile, log: rowToLog(row) }] : [];
  });
}
