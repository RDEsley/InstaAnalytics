"use client"

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AtSign, Loader2, Sparkles } from 'lucide-react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { formSchema } from '@/lib/validation';

interface InstagramFormProps {
  onSubmit: (username: string) => void;
  isLoading: boolean;
}

export default function InstagramForm({ onSubmit, isLoading }: InstagramFormProps) {
  const form = useForm<z.input<typeof formSchema>, unknown, z.output<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { username: '' },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((data) => onSubmit(data.username))} className="w-full" noValidate>
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div className="relative rounded-2xl bg-gradient-brand p-[2px] shadow-lg shadow-pink-500/10 focus-within:shadow-pink-500/25 transition-shadow">
                  <div className="relative flex items-center rounded-[14px] bg-white">
                    <AtSign className="pointer-events-none absolute left-4 h-5 w-5 text-gray-400" aria-hidden="true" />
                    <Input
                      aria-label="Nome de usuário do Instagram"
                      placeholder="nome.de.usuario"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="h-14 rounded-[14px] border-0 pl-12 pr-36 text-lg shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value.trim().replace(/^.*instagram\.com\//i, '').replace(/[/?#].*$/, ''))}
                      disabled={isLoading}
                    />
                    <Button
                      type="submit"
                      className="absolute right-2 h-10 rounded-xl bg-gradient-brand px-5 font-semibold text-white hover:opacity-90"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Analisando
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" /> Analisar
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </FormControl>
              <FormMessage className="pl-2" />
            </FormItem>
          )}
        />
        <p className="mt-2 pl-2 text-xs text-gray-500">
          Dica: você também pode colar o link do perfil (instagram.com/usuario).
        </p>
      </form>
    </Form>
  );
}
