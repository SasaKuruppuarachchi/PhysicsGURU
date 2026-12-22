/** /api/ask/* (Cloudflare Pages Function): the "Ask a teacher" API (D77), in server/ask.ts. */
import { handleAsk, type AskEnv } from '../../../server/ask.ts';

export const onRequest = ({ request, env }: { request: Request; env: AskEnv }) =>
  handleAsk(request, env);
