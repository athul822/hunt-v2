import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

/**
 * Sign in using Email and Password.
 */
export async function signInWithEmail(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Supabase Sign-In Error:', error.message);
      throw error;
    }

    return data;
  } catch (err: any) {
    console.error('Email sign-in flow failed:', err);
    throw err;
  }
}

/**
 * Sign up using Email and Password.
 */
export async function signUpWithEmail(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error('Supabase Sign-Up Error:', error.message);
      throw error;
    }

    return data;
  } catch (err: any) {
    console.error('Email sign-up flow failed:', err);
    throw err;
  }
}

/**
 * Google OAuth Sign-in (Kept for future phase transition)
 */
export async function signInWithGoogle() {
  try {
    const redirectUrl = makeRedirectUri({
      scheme: 'expostartkit',
      path: 'auth-callback',
    });
    
    console.log('OAuth Redirect URL configured:', redirectUrl);

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      console.error('Supabase Auth Sign-In Request Error:', error.message);
      throw error;
    }

    if (!data?.url) {
      throw new Error('No OAuth redirect URL returned from Supabase');
    }

    const authSessionResult = await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectUrl
    );

    if (authSessionResult.type === 'success') {
      const { url } = authSessionResult;
      
      const params = parseFragment(url);
      const { access_token, refresh_token } = params;

      if (access_token && refresh_token) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });
        if (sessionError) throw sessionError;
        return true;
      } else {
        console.warn('Auth callback returned, but token parameters are missing.');
      }
    }
    return false;
  } catch (err: any) {
    console.error('Google OAuth sign-in flow failed:', err);
    throw err;
  }
}

function parseFragment(url: string): Record<string, string> {
  const parts = url.split('#');
  let searchStr = '';
  if (parts.length >= 2) {
    searchStr = parts[1];
  } else {
    const queryParts = url.split('?');
    if (queryParts.length >= 2) {
      searchStr = queryParts[1];
    }
  }

  if (!searchStr) return {};

  const params: Record<string, string> = {};
  const pairs = searchStr.split('&');
  for (const pair of pairs) {
    const [key, val] = pair.split('=');
    if (key) {
      params[decodeURIComponent(key)] = decodeURIComponent(val || '');
    }
  }
  return params;
}
