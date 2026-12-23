// Guarda os dados da loja no Netlify Blobs, protegidos pela variável de ambiente SENHA
import { getStore } from '@netlify/blobs';

export default async (req) => {
  const senha = Netlify.env.get('SENHA');
  if (!senha || req.headers.get('x-senha') !== encodeURIComponent(senha))
    return new Response('Senha incorreta', { status: 401 });
  const store = getStore({ name: 'acaizei', consistency: 'strong' });

  if (req.method === 'GET') {
    const r = await store.getWithMetadata('dados', { type: 'json' });
    return Response.json({ dados: r?.data ?? null, etag: r?.etag ?? null });
  }
  if (req.method === 'PUT') {
    const { dados, etag } = await req.json();
    if (!Array.isArray(dados?.ins) || !Array.isArray(dados?.prod) || !dados?.cfg)
      return new Response('Dados inválidos', { status: 400 });
    // só grava se ninguém tiver salvado depois da última leitura
    const r = await store.setJSON('dados', dados, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
    return r.modified ? Response.json({ etag: r.etag }) : new Response('Conflito', { status: 409 });
  }
  return new Response('Método não permitido', { status: 405 });
};

export const config = {
  path: '/api/dados',
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
