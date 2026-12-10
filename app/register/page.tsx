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
          setError('A senha deve ter pelo menos 6 caracteres');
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
      <div className="min-h-screen bg-gray-50 relative overflow-hidden">
        {/* Background Geometric Shapes - Same as login */}
        <div className="absolute inset-0 overflow-hidden opacity-40 lg:opacity-100" aria-hidden="true">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-yellow-400 rounded-full opacity-80"></div>
          <div className="absolute top-0 left-0 w-0 h-0 border-l-[200px] border-l-transparent border-r-[200px] border-r-transparent border-b-[200px] border-b-teal-500 opacity-90"></div>
          <div className="absolute -bottom-10 -left-10 w-0 h-0 border-l-[150px] border-l-yellow-400 border-r-[150px] border-r-transparent border-t-[150px] border-t-transparent"></div>
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-teal-500 transform rotate-45 translate-x-32 translate-y-32 opacity-80"></div>
          <div className="absolute top-1/3 right-1/4 w-32 h-32 bg-teal-300 rounded-full opacity-60"></div>
          <div className="absolute bottom-1/3 left-1/4 w-24 h-24 bg-yellow-300 transform rotate-45 opacity-70"></div>
        </div>
        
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
                  <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
                  <span className="text-sm text-gray-600">Redirecionando...</span>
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
      <div className="min-h-screen bg-gray-50 relative overflow-hidden">
        {/* Background Geometric Shapes - Identical to login */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Yellow circle - top right */}
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-yellow-400 rounded-full opacity-80"></div>
          
          {/* Teal triangle - top left */}
          <div className="absolute top-0 left-0 w-0 h-0 border-l-[200px] border-l-transparent border-r-[200px] border-r-transparent border-b-[200px] border-b-teal-500 opacity-90"></div>
          
          {/* Yellow triangle - bottom left */}
          <div className="absolute -bottom-10 -left-10 w-0 h-0 border-l-[150px] border-l-yellow-400 border-r-[150px] border-r-transparent border-t-[150px] border-t-transparent"></div>
          
          {/* Teal shape - bottom right */}
          <div className="absolute bottom-0 right-0 w-64 h-64 bg-teal-500 transform rotate-45 translate-x-32 translate-y-32 opacity-80"></div>
          
          {/* Additional decorative elements */}
          <div className="absolute top-1/3 right-1/4 w-32 h-32 bg-teal-300 rounded-full opacity-60"></div>
          <div className="absolute bottom-1/3 left-1/4 w-24 h-24 bg-yellow-300 transform rotate-45 opacity-70"></div>
        </div>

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
                <div className="space-y-4">
                  <h1 className="text-5xl lg:text-6xl font-bold text-teal-700 tracking-wide">
                    BEM-VINDO
                  </h1>
                  <div className="w-32 h-1 bg-teal-700 mx-auto lg:mx-0" aria-hidden="true"></div>
                </div>
                
                {/* Illustration - Same style as login */}
                <div className="relative mx-auto lg:mx-0 w-80 h-64 bg-white rounded-lg shadow-lg p-6 hidden lg:block" aria-hidden="true">
                  <div className="absolute top-4 left-4 flex space-x-2">
                    <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                    <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                  </div>
                  
                  <div className="mt-8 text-center">
                    <div className="w-16 h-16 bg-teal-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                      <UserPlus className="w-8 h-8 text-teal-600" />
                    </div>
                    <p className="text-xl font-semibold text-teal-700 mb-2">JUNTE-SE</p>
                    <div className="w-20 h-1 bg-teal-600 mx-auto"></div>
                  </div>
                  
                  {/* Decorative elements */}
                  <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-yellow-400 rounded-full"></div>
                  <div className="absolute -top-2 -right-6 w-8 h-8 bg-teal-400 transform rotate-45"></div>
                </div>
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
                    <div className="w-16 h-16 bg-teal-700 rounded-full mx-auto mb-4 flex items-center justify-center" aria-hidden="true">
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
                                  autoComplete="name"
                                  placeholder="Digite seu nome completo"
                                  className="h-12 bg-white focus-visible:ring-teal-600"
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
                                  autoComplete="email"
                                  placeholder="Digite seu email"
                                  className="h-12 bg-white focus-visible:ring-teal-600"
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
                              <div className="relative">
                                <FormControl>
                                  <Input
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder="Crie uma senha (mín. 6 caracteres)"
                                    className="h-12 bg-white focus-visible:ring-teal-600 pr-12"
                                    {...field}
                                    disabled={isLoading}
                                  />
                                </FormControl>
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
                              <div className="relative">
                                <FormControl>
                                  <Input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    autoComplete="new-password"
                                    placeholder="Confirme sua senha"
                                    className="h-12 bg-white focus-visible:ring-teal-600 pr-12"
                                    {...field}
                                    disabled={isLoading}
                                  />
                                </FormControl>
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
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button
                          type="submit"
                          className="w-full h-12 bg-yellow-400 hover:bg-yellow-500 text-gray-800 font-semibold text-lg shadow-lg transition-all duration-200 transform hover:scale-105"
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
                        <Link href="/login" className="text-teal-700 hover:text-teal-800 font-medium underline-offset-2 hover:underline">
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