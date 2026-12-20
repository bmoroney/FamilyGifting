export interface Status {
    receiver_id: string | null;
    my_ideas: string[];
    receiver_ideas: string[];
    picked: number;
    total: number;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, {
        ...init,
        headers: { 'Content-Type': 'application/json' },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
    return body as T;
}

export const getStatus = (personId: string) =>
    request<Status>(`/api/status/${encodeURIComponent(personId)}`);

export const spin = (giverId: string) =>
    request<{ receiver_id: string }>('/api/spin', {
        method: 'POST',
        body: JSON.stringify({ giver_id: giverId }),
    });

export const saveIdeas = (personId: string, ideas: string[]) =>
    request<{ ideas: string[] }>(`/api/ideas/${encodeURIComponent(personId)}`, {
        method: 'PUT',
        body: JSON.stringify({ ideas }),
    });

export interface AdminPerson {
    id: string;
    name: string;
    receiver_id: string | null;
    picked_at: string | null;
    ideas: string[];
}

export const getAdminOverview = (password: string) =>
    request<{ season: string; people: AdminPerson[] }>('/api/admin/overview', {
        method: 'POST',
        body: JSON.stringify({ password }),
    });

export const resetGame = (password: string) =>
    request<{ ok: true }>('/api/reset', {
        method: 'POST',
        body: JSON.stringify({ password }),
    });
