import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import {
  createJournalEntry,
  listJournalEntries,
} from '@/lib/journalEntries';
import type { JournalEntry } from '@/lib/journalEntries';

type AuthMode = 'signIn' | 'signUp';

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [journalTitle, setJournalTitle] = useState('');
  const [journalBody, setJournalBody] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);
  const [journalError, setJournalError] = useState('');

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setCheckingSession(false);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) setAuthError(error.message);
      setSession(data.session);
      setCheckingSession(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const userId = session?.user.id;

    if (!userId) {
      setEntries([]);
      setLoadingEntries(false);
      return;
    }

    let active = true;

    async function loadEntries() {
      setLoadingEntries(true);
      setJournalError('');

      try {
        const result = await listJournalEntries();
        if (active) setEntries(result);
      } catch (error) {
        if (active) {
          setJournalError(
            error instanceof Error
              ? error.message
              : 'Could not load your journal entries.'
          );
        }
      } finally {
        if (active) setLoadingEntries(false);
      }
    }

    void loadEntries();

    return () => {
      active = false;
    };
  }, [session?.user.id]);

  async function handleAuth() {
    setAuthBusy(true);
    setAuthError('');
    setAuthNotice('');

    try {
      const cleanEmail = email.trim();

      if (mode === 'signUp') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          setAuthNotice('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Authentication failed.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCreateEntry() {
    setJournalError('');

    if (!journalTitle.trim() || !journalBody.trim()) {
      setJournalError('Enter both a title and journal entry.');
      return;
    }

    setSavingEntry(true);

    try {
      const newEntry = await createJournalEntry({
        title: journalTitle,
        body: journalBody,
      });

      setEntries((currentEntries) => [newEntry, ...currentEntries]);
      setJournalTitle('');
      setJournalBody('');
    } catch (error) {
      setJournalError(
        error instanceof Error ? error.message : 'Could not save the entry.'
      );
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleRefresh() {
    setJournalError('');
    setLoadingEntries(true);

    try {
      const result = await listJournalEntries();
      setEntries(result);
    } catch (error) {
      setJournalError(
        error instanceof Error ? error.message : 'Could not load your entries.'
      );
    } finally {
      setLoadingEntries(false);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
  }

  if (checkingSession) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (!session) {
    const signingUp = mode === 'signUp';

    return (
      <SafeAreaView style={styles.centered}>
        <View style={styles.authCard}>
          <Text style={styles.heading}>
            {signingUp ? 'Create your account' : 'Sign in'}
          </Text>

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            autoCapitalize="none"
            autoComplete={signingUp ? 'new-password' : 'current-password'}
          />

          {authError ? <Text style={styles.error}>{authError}</Text> : null}
          {authNotice ? <Text style={styles.notice}>{authNotice}</Text> : null}

          <Pressable
            style={styles.button}
            onPress={handleAuth}
            disabled={authBusy || !email.trim() || !password}
          >
            <Text style={styles.buttonText}>
              {authBusy
                ? 'Please wait…'
                : signingUp
                  ? 'Create account'
                  : 'Sign in'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setAuthError('');
              setAuthNotice('');
              setMode(signingUp ? 'signIn' : 'signUp');
            }}
          >
            <Text style={styles.link}>
              {signingUp
                ? 'Already have an account? Sign in'
                : 'New here? Create an account'}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.heading}>Your journal</Text>
            <Text style={styles.muted}>{session.user.email}</Text>
          </View>

          <Pressable onPress={handleSignOut}>
            <Text style={styles.link}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.subheading}>New entry</Text>

          <TextInput
            style={styles.input}
            value={journalTitle}
            onChangeText={setJournalTitle}
            placeholder="Title"
            maxLength={120}
          />

          <TextInput
            style={[styles.input, styles.bodyInput]}
            value={journalBody}
            onChangeText={setJournalBody}
            placeholder="What would you like to write about?"
            multiline
            textAlignVertical="top"
          />

          {journalError ? (
            <Text style={styles.error}>{journalError}</Text>
          ) : null}

          <Pressable
            style={styles.button}
            onPress={handleCreateEntry}
            disabled={savingEntry || !journalTitle.trim() || !journalBody.trim()}
          >
            <Text style={styles.buttonText}>
              {savingEntry ? 'Saving…' : 'Save entry'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.subheading}>Previous entries</Text>
          <Pressable onPress={handleRefresh} disabled={loadingEntries}>
            <Text style={styles.link}>
              {loadingEntries ? 'Loading…' : 'Refresh'}
            </Text>
          </Pressable>
        </View>

        {loadingEntries && entries.length === 0 ? (
          <ActivityIndicator />
        ) : entries.length === 0 ? (
          <Text style={styles.muted}>No entries yet. Write your first one above.</Text>
        ) : (
          entries.map((entry) => (
            <View key={entry.id} style={styles.entryCard}>
              <Text style={styles.entryTitle}>{entry.title}</Text>
              <Text style={styles.entryDate}>
                {new Date(entry.created_at).toLocaleString()}
              </Text>
              <Text style={styles.entryBody}>{entry.body}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    padding: 24,
    gap: 24,
  },
  authCard: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  section: {
    gap: 12,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
  },
  subheading: {
    fontSize: 20,
    fontWeight: '600',
  },
  muted: {
    color: '#647067',
    fontSize: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#9aa39a',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  bodyInput: {
    minHeight: 140,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#55745f',
    borderRadius: 10,
    padding: 14,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    color: '#385c43',
    fontWeight: '600',
    paddingVertical: 8,
  },
  error: {
    color: '#b42318',
  },
  notice: {
    color: '#385c43',
  },
  entryCard: {
    gap: 8,
    borderWidth: 1,
    borderColor: '#d8ded8',
    borderRadius: 12,
    padding: 16,
  },
  entryTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  entryDate: {
    color: '#647067',
    fontSize: 13,
  },
  entryBody: {
    fontSize: 16,
    lineHeight: 23,
  },
});