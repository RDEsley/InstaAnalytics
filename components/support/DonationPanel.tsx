"use client";

import { useId, useState } from 'react';
import { Check, Copy, Heart } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { donation, donationCode, formatDonation, parseDonation } from '@/lib/support/donation';
import { PixQrCode } from './PixQrCode';

type Choice = 'bank' | 'custom' | `${number}`;

/**
 * Doação por Pix ao desenvolvedor: valor sugerido ou livre, QR Code e código para copiar.
 * Nada é enviado ao servidor; o pagamento acontece no app do banco de quem doa.
 */
export function DonationPanel() {
  const groupId = useId();
  const amountId = useId();
  const [choice, setChoice] = useState<Choice>('bank');
  const [custom, setCustom] = useState('');
  const [copied, setCopied] = useState<'done' | 'failed' | 'idle'>('idle');

  const amount = choice === 'custom' ? parseDonation(custom) : choice === 'bank' ? null : Number(choice);
  const refused = choice === 'custom' && custom !== '' && amount === null;
  const code = donationCode(amount);
  const options: { label: string; value: Choice }[] = [
    ...donation.suggestedAmounts.map((value) => ({ label: formatDonation(value), value: `${value}` as const })),
    { label: 'Outro valor', value: 'custom' },
    { label: 'Decidir no banco', value: 'bank' },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied('done');
    } catch {
      // Sem permissão de área de transferência o código continua visível para copiar à mão.
      setCopied('failed');
    }
  }

  return (
    <section aria-label="Doar por Pix" className="glass-card mt-8 grid gap-5 rounded-3xl border p-5 sm:p-7">
      <p className="text-sm text-gray-600">
        Recebedor: <strong className="text-gray-900">{donation.receiver}</strong>
      </p>

      <div role="radiogroup" aria-labelledby={groupId} className="space-y-2">
        <span id={groupId} className="text-sm font-medium text-gray-900">Valor</span>
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <label
              key={option.value}
              className={cn(
                'cursor-pointer rounded-full border px-4 py-1.5 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                choice === option.value
                  ? 'border-gray-900 bg-gray-900 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-400'
              )}
            >
              <input
                type="radio"
                name="donation-amount"
                className="sr-only"
                value={option.value}
                checked={choice === option.value}
                onChange={() => {
                  setChoice(option.value);
                  setCopied('idle');
                }}
              />
              {option.label}
            </label>
          ))}
        </div>
      </div>

      {choice === 'custom' && (
        <div className="max-w-[14rem] space-y-1.5">
          <label htmlFor={amountId} className="text-sm font-medium text-gray-900">Valor em reais</label>
          <Input
            id={amountId}
            inputMode="decimal"
            placeholder="Ex.: 15,00"
            value={custom}
            aria-invalid={refused || undefined}
            aria-describedby={refused ? `${amountId}-error` : undefined}
            onChange={(e) => {
              setCustom(e.target.value);
              setCopied('idle');
            }}
          />
          {refused && (
            <p id={`${amountId}-error`} className="text-sm text-destructive">
              Use só números, como 15 ou 15,50 (máximo de {formatDonation(donation.maxAmount)}).
            </p>
          )}
        </div>
      )}

      <PixQrCode value={code} />
      <p className="text-center text-sm text-gray-600">
        {amount === null ? 'Você escolhe o valor no app do banco.' : (
          <>Valor: <strong className="text-gray-900">{formatDonation(amount)}</strong></>
        )}
      </p>

      <code className="select-all break-all rounded-xl border bg-white/70 p-3 text-xs leading-5 text-gray-700">{code}</code>
      <Button onClick={copy} className="h-11 w-full rounded-xl bg-gray-900 text-white hover:bg-gray-800">
        {copied === 'done' ? <><Check className="mr-2 h-4 w-4" /> Código copiado</> : <><Copy className="mr-2 h-4 w-4" /> Copiar código Pix</>}
      </Button>
      <p aria-live="polite" className="-mt-2 text-center text-sm text-gray-600">
        {copied === 'failed' ? 'Não deu para copiar. Selecione o código acima e copie.' : ''}
      </p>

      {copied === 'done' && (
        <div role="status" className="flex items-start gap-3 rounded-2xl bg-gradient-to-br from-pink-50 to-violet-50 p-4">
          <Heart className="mt-0.5 h-5 w-5 shrink-0 text-pink-500" aria-hidden="true" />
          <p className="text-sm leading-6 text-gray-700">
            <strong>Muito obrigado!</strong> Agora é só colar o código no Pix do seu banco. O InstaAnalytics não fica
            sabendo se o pagamento foi feito, então o agradecimento já fica aqui: sua ajuda faz diferença de verdade.
          </p>
        </div>
      )}

      <ol className="list-decimal space-y-1 pl-5 text-sm leading-6 text-gray-600">
        <li>No app do seu banco, abra o Pix e escolha “Ler QR Code” ou “Pix Copia e Cola”.</li>
        <li>
          Confira o nome do recebedor: <strong className="text-gray-900">{donation.receiver}</strong>. Se aparecer outro nome, não confirme.
        </li>
        <li>Confirme o valor e conclua. Muito obrigado.</li>
      </ol>
    </section>
  );
}
