import { supabase } from '@/lib/supabase';

export type JournalEntry = {
    id: string;
    user_id: string;
    title: string;
    body: string;
    created_at: string;
    updated_at: string;
};

export type NewJournalEntry = {
    title: string;
    body: string;
};

export async function listJournalEntries(): Promise<JournalEntry[]> {
    const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) throw error;

    return (data ?? []) as JournalEntry[];
}

export async function createJournalEntry(
    input: NewJournalEntry
): Promise<JournalEntry> {
    const title = input.title.trim();
    const body = input.body.trim();

    if (!title || !body) {
        throw new Error('Enter both a title and journal entry.');
    }

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if(!user) throw new Error('Sign in before creating an entry.');

    const { data, error } = await supabase
        .from('journal_entries')
        .insert({
            user_id: user.id,
            title,
            body,
        })
        .select('*')
        .single();

    if (error) throw error;

    return data as JournalEntry;
}

export async function updateJournalEntry(
    id: string,
    input: NewJournalEntry
): Promise<JournalEntry> {
    const title = input.title.trim();
    const body = input.body.trim();

    if (!title || !body) {
        throw new Error('Enter both a title and journal entry.');
    }

    const { data, error } = await supabase
        .from('journal_entries')
        .update({ title, body })
        .eq('id', id)
        .select('*')
        .single();

    if (error) throw error;

    return data as JournalEntry;
}

export async function deleteJournalEntry(id: string): Promise<void> {
    const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', id)
        .select('id')
        .single();

    if (error) throw error;
}