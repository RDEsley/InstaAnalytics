'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, LogIn, Lock, UserRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { loginSchema, LoginFormData } from '@/lib/validationAuth';
import { signIn } from '@/lib/auth-client';
import { enterGuestMode } from '@/lib/guest';
import AuthGuard from '@/components/AuthGuard';
import AuthHero from '@/components/AuthHero';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(false);
  const router = useRouter();

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: authData, error: authError } = await signIn(data.email, data.password, rememberMe);

      if (authError) {
        const msg = authError.message.toLowerCase();
        if (authError.code === 'INVALID_EMAIL_OR_PASSWORD' || msg.includes('invalid email or password')) {
          setError('Email ou senha incorretos');
        } else if (authError.code === 'EMAIL_NOT_VERIFIED') {
          setError('Por favor, confirme seu email antes de fazer login');
        } else if (msg.includes('too many requests') || msg.includes('rate limit')) {
          setError('Muitas tentativas. Aguarde um momento e tente novamente.');
        } else {
          setError(authError.message);
        }
        return;
      }

      if (authData?.user) {
        router.push('/');
      }
    } catch (error) {
      console.error('Erro no login:', error);
      setError('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestAccess = () => {
    enterGuestMode();
    router.push('/');
  };

  return (
    <AuthGuard requireAuth={false}>
      <div className="min-h-screen auth-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />

        {/* Main Content */}
        <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <div className="w-full max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              
              {/* Welcome Section */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center lg:text-left space-y-6"
              >
                <AuthHero title="Entenda o que funciona no Instagram" subtitle="Entre para analisar perfis públicos do Instagram e acompanhar seu histórico." />
              </motion.div>

              {/* Login Form */}
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="w-full max-w-md mx-auto"
              >
                <Card className="bg-white/95 backdrop-blur-sm shadow-2xl border-0">
                  <CardHeader className="text-center pb-6">
                    <div className="w-16 h-16 bg-fuchsia-600 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <span className="text-white font-bold text-xl">IA</span>
                    </div>
                    <CardTitle className="text-2xl font-bold text-gray-800">Bem-vindo de volta</CardTitle>
                    <CardDescription className="text-gray-600">
                      Entre na sua conta para continuar
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="space-y-6">
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        {error && (
                          <Alert variant="destructive" className="border-red-200 bg-red-50">
                            <AlertDescription className="text-red-700">{error}</AlertDescription>
                          </Alert>
                        )}

                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Email</FormLabel>
                              <FormControl>
                                <Input
                                  type="email"
                                  placeholder="Digite seu email"
                                  className="h-12 border-gray-200 focus:border-fuchsia-500 focus:ring-fuchsia-500"
                                  {...field}
                                  disabled={isLoading}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="password"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Senha</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Digite sua senha"
                                    className="h-12 border-gray-200 focus:border-fuchsia-500 focus:ring-fuchsia-500 pr-12"
                                    {...field}
                                    disabled={isLoading}
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-12 px-3 hover:bg-transparent"
                                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                  aria-pressed={showPassword}
                                    onClick={() => setShowPassword(!showPassword)}
                                    disabled={isLoading}
                                  >
                                    {showPassword ? (
                                      <EyeOff className="h-4 w-4 text-gray-500" aria-hidden="true" />
                                    ) : (
                                      <Eye className="h-4 w-4 text-gray-500" aria-hidden="true" />
                                    )}
                                  </Button>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id="remember"
                              checked={rememberMe}
                              onCheckedChange={(checked) => setRememberMe(checked === true)}
                              className="border-gray-300"
                            />
                            <label
                              htmlFor="remember"
                              className="text-sm text-gray-600 cursor-pointer"
                            >
                              Lembrar de mim
                            </label>
                          </div>
                        </div>

                        <Button
                          type="submit"
                          className="w-full h-12 bg-gradient-brand hover:opacity-90 text-white font-semibold text-lg shadow-lg transition-all duration-200 hover:shadow-pink-500/30"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Entrando...
                            </>
                          ) : (
                            <>
                              <LogIn className="mr-2 h-5 w-5" />
                              ENTRAR
                            </>
                          )}
                        </Button>
                      </form>
                    </Form>

                    <div className="space-y-2">
                      <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400">
                        <span className="h-px flex-1 bg-gray-200" />
                        ou
                        <span className="h-px flex-1 bg-gray-200" />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-12 border-fuchsia-500 text-fuchsia-700 hover:bg-fuchsia-50 font-semibold"
                        onClick={handleGuestAccess}
                        disabled={isLoading}
                      >
                        <UserRound className="mr-2 h-5 w-5" />
                        Entrar como visitante
                      </Button>
                      <p className="text-xs text-center text-gray-500">
                        Sem cadastro. O histórico fica só neste navegador e o número de análises é limitado.
                      </p>
                    </div>

                    <div className="text-center pt-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600">
                        Não tem uma conta?{' '}
                        <Link href="/register" className="text-fuchsia-600 hover:text-fuchsia-700 font-medium">
                          Cadastre-se aqui
                        </Link>
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
