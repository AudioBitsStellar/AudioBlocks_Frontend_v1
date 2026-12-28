import { useEffect, useState } from 'react';
import { useDynamicContext } from '@dynamic-labs/sdk-react-core';
import Cookies from 'js-cookie';
import { toast } from 'sonner';
import { trackEvent } from '@/lib/analytics';
import apiClient from '@/lib/apiClient';
import { AUTH } from '@/lib/constants';

/**
 * Distinguishes a user declining/cancelling a wallet signature prompt from a
 * generic signing failure (e.g. provider disconnect, RPC error). Covers the
 * common shapes across injected-wallet providers: EIP-1193 code 4001, and
 * message text used by most wallets/providers for user-initiated rejection.
 */
function isUserRejectionError(err: unknown): boolean {
  const e = err as { code?: number; message?: string; reason?: string } | null | undefined;
  if (e?.code === 4001) return true;
  const message = String(e?.message ?? e?.reason ?? err ?? '').toLowerCase();
  return (
    message.includes('user rejected') ||
    message.includes('user denied') ||
    message.includes('rejected the request') ||
    message.includes('user cancelled') ||
    message.includes('user canceled')
  );
}

async function establishServerSession(token: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) throw new Error('The server could not verify this session');
}

/**
 * Persists the browser-readable access token only after the verified HttpOnly
 * session exists, so middleware never redirects a fresh login away and the
 * cookie carries the shared Secure/SameSite/expiry flags.
 */
function storeAuthCookie(token: string) {
  Cookies.set(AUTH.COOKIE_NAME, token, AUTH.COOKIE_OPTIONS);
}

export const Auth = () => {
  const { user } = useDynamicContext();
  const { primaryWallet, handleLogOut } = useDynamicContext();
  const [shouldTriggerSignature, setShouldTriggerSignature] = useState(false);
  const [loading, setLoading] = useState(false);

  // Get wallet address from primary wallet
  const address = primaryWallet?.address;

  useEffect(() => {
    const runSignatureFlow = async () => {
      if (!user?.userId || !primaryWallet || !address || !shouldTriggerSignature) return;

      const message = `Welcome to AudioBlocks! Sign this message to authenticate: ${new Date().toISOString()}`;

      try {
        setLoading(true);
        const signature: any = await primaryWallet.signMessage(message);

        await authenticateUser('listener', user.email!, address, signature, message);
      } catch (err: any) {
        console.log(err);
        if (isUserRejectionError(err)) {
          toast.error('Signature request was cancelled. Please sign the message to continue.');
        } else {
          toast.error('Failed to sign the authentication message. Please try again.');
        }
      } finally {
        setLoading(false);
        setShouldTriggerSignature(false); // Prevent future auto-triggers
      }
    };

    runSignatureFlow();
  }, [user?.userId, primaryWallet, address, shouldTriggerSignature]);

  const authenticateUser = async (
    role: string,
    email: string,
    walletAddress: any,
    signature: string,
    message: string
  ) => {
    try {
      const response = await apiClient.post('/api/auth/login', {
        role,
        email,
        walletAddress,
        signature,
        message,
      });

      const token = response.data.user.token;
      await establishServerSession(token);
      storeAuthCookie(token);
      toast.success(response.data?.message);
      return response.data;
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message;

      if (errorMsg?.toLowerCase().includes('user not found')) {
        try {
          const registerResponse = await apiClient.post('/api/auth/register', {
            role,
            email,
            walletAddress,
            signature,
            message,
          });

          const registerToken = registerResponse.data?.user?.token;
          await establishServerSession(registerToken);
          storeAuthCookie(registerToken);
          toast.success(registerResponse.data?.message);
          trackEvent('signup', { role, method: 'wallet_signature' });
          return registerResponse.data;
        } catch (registerError: any) {
          toast.error(registerError?.response?.data?.message || 'Registration failed');
          handleLogOut();
        }
      } else {
        handleLogOut();
        toast.error(error.response?.data?.message);
      }
    }
  };

  return { setShouldTriggerSignature, handleLogOut, loading };
};
