// Exportação dos resultados em CSV e JSON (no navegador).
import { AnalysisResult } from './types';
import { rankPosts } from './analytics';

/**
 * Escapa uma célula de CSV. Valores que começam com = + - @ são prefixados com '
 * para evitar "CSV injection" ao abrir o arquivo no Excel/Sheets
 * (legendas do Instagram são texto de terceiros).
 */
export const csvCell = (value: unknown): string => {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (result: AnalysisResult): string => {
  const header = ['posicao', 'data', 'tipo', 'curtidas', 'comentarios', 'engajamento', 'taxa_engajamento_%', 'vs_media_%', 'url', 'legenda'];
  const rows = rankPosts(result.posts, result.profile.followersCount).map((p) => [
    p.rank,
    p.timestamp,
    p.mediaType,
    p.likesHidden ? '' : p.likesCount,
    p.commentsCount,
    p.engagement,
    p.engagementRate,
    p.vsAverage,
    p.url,
    p.caption.replace(/\s+/g, ' ').slice(0, 500),
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
};

const download = (content: string, filename: string, type: string) => {
  // BOM para o Excel reconhecer UTF-8 (acentos).
  const blob = new Blob([type.includes('csv') ? '﻿' + content : content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const fileBase = (result: AnalysisResult) =>
  `instaanalytics-${result.profile.username}-${result.timestamp.slice(0, 10)}`;

export const downloadCsv = (result: AnalysisResult) =>
  download(toCsv(result), `${fileBase(result)}.csv`, 'text/csv;charset=utf-8');

export const downloadJson = (result: AnalysisResult) =>
  download(JSON.stringify(result, null, 2), `${fileBase(result)}.json`, 'application/json');
