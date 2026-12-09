'use client';

import { createAuthClient } from 'better-auth/react';

// Cliente do Better Auth para o navegador. Fala com /api/auth/* no mesmo domínio.
export const authClient = createAuthClient();

export type AuthUser = typeof authClient.$Infer.Session.user;

type AuthResult<T> = { data: T | null; error: { message: string; code?: string } | null };

const toError = (error: { message?: string; code?: string } | null | undefined) =>
  error ? { message: error.message || 'Erro de autenticação', code: error.code } : null;

// Cadastro com email e senha
export const signUp = async (email: string, password: string, fullName: string) => {
  const { data, error } = await authClient.signUp.email({ email, password, name: fullName });
  return { data, error: toError(error) } as AuthResult<typeof data>;
};

// Login com email e senha
export const signIn = async (email: string, password: string) => {
  const { data, error } = await authClient.signIn.email({ email, password });
  return { data, error: toError(error) } as AuthResult<typeof data>;
};

// Logout
export const signOut = async () => {
  const { error } = await authClient.signOut();
  return { error: toError(error) };
};
