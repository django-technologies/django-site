import type { MetadataRoute } from 'next';

/**
 * Produto e empresa primeiro. Rotas históricas continuam publicadas, com prioridade baixa.
 * `/reports` fica fora do sitemap porque a página é `noindex` (arquivo histórico).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.djangotechnologies.com';
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/pessoa-juridica`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/pessoa-juridica/planos`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/pessoa-juridica/demonstracao`, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${base}/pessoa-fisica`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/about`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/pessoa-fisica/contact`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${base}/pessoa-fisica/memorando`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/pessoa-fisica/insights`, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${base}/pessoa-fisica/strategies`, changeFrequency: 'yearly', priority: 0.1 },
  ];
}
