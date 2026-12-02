import { useEffect, useState } from 'react';;
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

type AuthMode = 'signIn' | 'signUp';

export default function HomeScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setCheckingSession(false);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setErrorMessage(error.message);
      setSession(data.session);
      setCheckingSession(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleAuth() {
    setBusy(true);
    setErrorMessage('');
    setNotice('');

    try {
      const cleanEmail = email.trim();

      if (mode === 'signUp') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });

        if (error) throw error;

        if (!data.session) {
          setNotice('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Something went wrong.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) setErrorMessage(error.message);
  }

  if (checkingSession) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (session) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>You're signed in</Text>
          <Text style={styles.body}>Email: {session.user.email}</Text>
          <Text style={styles.body}>
            Your journal will be connected to this account
          </Text>

          {errorMessage ? (
            <Text style={styles.error}>{errorMessage}</Text>
          ) : null}

          <Pressable style={styles.button} onPress={handleSignOut}>
            <Text style={styles.buttonText}>Sign out</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const signingUp = mode === 'signUp';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {signingUp ? 'Create an account' : 'Sign in'}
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

        {errorMessage ? (
          <Text style={styles.error}>{errorMessage}</Text>
        ) : null}

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <Pressable
          style={[styles.button, busy && styles.disabledButton]}
          onPress={handleAuth}
          disabled={busy || !email.trim() || !password}
        >
          <Text style={styles.buttonText}>
            {busy
              ? 'Please wait...'
              : signingUp
                ? 'Create account'
                : 'Sign in'
              }
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setErrorMessage('');
            setNotice('');
            setMode(signingUp ? 'signIn' : 'signUp');
          }}
          >
            <Text style={styles.switchMode}>
              {signingUp
                ? 'Already have an account? Sign in'
                : 'New here? Create an account'}
            </Text>
          </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    gap: 16,
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
  },
  body: {
    fontSize: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#9aa39a',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#55745f',
    borderRadius: 10,
    padding: 14,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  switchMode: {
    color: '#385c43',
    textAlign: 'center',
    padding: 8,
  },
  error: {
    color: '#b42318',  
  },
  notice: {
    color: '#385c43',
  },
});