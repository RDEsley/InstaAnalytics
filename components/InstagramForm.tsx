"use client"

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { Loader2, Search } from 'lucide-react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formSchema } from '@/lib/validation';
import { analyzeInstagramProfile } from '@/lib/api';
import { FormData } from '@/lib/types';

interface InstagramFormProps {
  onAnalysisStart: () => void;
  onAnalysisComplete: (data: any) => void;
  onError: (error: string) => void;
}

export default function InstagramForm({
  onAnalysisStart,
  onAnalysisComplete,
  onError,
}: InstagramFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  // Define form
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
    },
  });

  // Handle form submission
  const onSubmit = async (data: FormData) => {
    try {
      setIsLoading(true);
      onAnalysisStart();
      
      const response = await analyzeInstagramProfile(data);
      
      if (response.success && response.data) {
        onAnalysisComplete(response.data);
      } else {
        onError(response.message || 'Falha ao analisar perfil');
      }
    } catch (error) {
      console.error('Erro no envio do formulário:', error);
      onError('Ocorreu um erro inesperado. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-2xl mx-auto"
    >
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <FormField
            control={form.control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">Nome de usuário do Instagram</FormLabel>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500"
                    aria-hidden="true"
                  />
                  <FormControl>
                    <Input
                      placeholder="Ex.: @natgeo"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="h-14 rounded-xl bg-white pl-12 pr-32 text-base sm:text-lg"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <Button
                    type="submit"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-4 sm:px-6"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                        Analisando...
                      </>
                    ) : (
                      'Analisar'
                    )}
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="text-center text-sm text-gray-600">
            Funciona com perfis públicos. Pode digitar com ou sem @.
          </p>
        </form>
      </Form>
    </motion.div>
  );
}