'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, UserPlus, Lock, CheckCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { registerSchema, RegisterFormData } from '@/lib/validationAuth';
import { signUp, signOut } from '@/lib/auth-client';
import AuthGuard from '@/components/AuthGuard';
import AuthHero from '@/components/AuthHero';

export default function RegisterPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const { data: authData, error: authError } = await signUp(
        data.email,
        data.password,
        data.fullName
      );

      if (authError) {
        const msg = authError.message.toLowerCase();
        if (authError.code?.startsWith('USER_ALREADY_EXISTS') || msg.includes('already exists')) {
          setError('Este email já está cadastrado');
        } else if (authError.code === 'PASSWORD_TOO_SHORT') {
          setError('A senha deve ter pelo menos 8 caracteres');
        } else if (msg.includes('too many requests') || msg.includes('rate limit')) {
          setError('Muitas tentativas. Aguarde um momento e tente novamente.');
        } else {
          setError(authError.message);
        }
        return;
      }

      if (authData?.user) {
        await signOut();
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (error) {
      console.error('Erro no cadastro:', error);
      setError('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen auth-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />
        
        {/* Success Message */}
        <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-md mx-auto"
          >
            <Card className="bg-white/95 backdrop-blur-sm shadow-2xl border-0">
              <CardContent className="pt-6 text-center space-y-6">
                <div className="w-16 h-16 bg-green-100 rounded-full mx-auto flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-gray-800">
                    Conta criada com sucesso!
                  </h2>
                  <p className="text-gray-600">
                    Sua conta foi criada. Redirecionando para o login...
                  </p>
                </div>
                <div className="flex items-center justify-center space-x-2">
                  <Loader2 className="h-4 w-4 animate-spin text-fuchsia-600" />
                  <span className="text-sm text-gray-500">Redirecionando...</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <AuthGuard requireAuth={false}>
      <div className="min-h-screen auth-background relative overflow-hidden">
        <div className="absolute inset-0 bg-grid" aria-hidden="true" />

        {/* Main Content */}
        <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <div className="w-full max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              
              {/* Welcome Section - Mirrored from login */}
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center lg:text-left space-y-6"
              >
                <AuthHero title="Crie sua conta grátis" subtitle="Salve o histórico das suas análises e tenha um limite maior de pesquisas." />
              </motion.div>

              {/* Registration Form */}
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
                    <CardTitle className="text-2xl font-bold text-gray-800">Criar Conta</CardTitle>
                    <CardDescription className="text-gray-600">
                      Junte-se a nós hoje e comece a analisar perfis do Instagram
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
                          name="fullName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Nome Completo</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Digite seu nome completo"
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
                                    placeholder="Crie uma senha (mín. 8 caracteres)"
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

                        <FormField
                          control={form.control}
                          name="confirmPassword"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-gray-700 font-medium">Confirmar Senha</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    placeholder="Confirme sua senha"
                                    className="h-12 border-gray-200 focus:border-fuchsia-500 focus:ring-fuchsia-500 pr-12"
                                    {...field}
                                    disabled={isLoading}
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="absolute right-0 top-0 h-12 px-3 hover:bg-transparent"
                                  aria-label={showConfirmPassword ? 'Ocultar senha' : 'Mostrar senha'}
                                  aria-pressed={showConfirmPassword}
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    disabled={isLoading}
                                  >
                                    {showConfirmPassword ? (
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

                        <Button
                          type="submit"
                          className="w-full h-12 bg-gradient-brand hover:opacity-90 text-white font-semibold text-lg shadow-lg transition-all duration-200 hover:shadow-pink-500/30"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Criando Conta...
                            </>
                          ) : (
                            <>
                              <UserPlus className="mr-2 h-5 w-5" />
                              CADASTRAR
                            </>
                          )}
                        </Button>
                      </form>
                    </Form>

                    <div className="text-center pt-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600">
                        Já tem uma conta?{' '}
                        <Link href="/login" className="text-fuchsia-600 hover:text-fuchsia-700 font-medium">
                          Entre aqui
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