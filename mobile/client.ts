import type { Client, RequestPayload } from "./types";

/**
 * Cliente do modo conectado: fala com a Edge Function `mobile-api` do Supabase.
 * A sessão fica só em memória -- reabrir o app exige novo login e nenhum token
 * ou dado clínico vai para o backup do aparelho.
 */
export function createConnectedClient(supabaseUrl: string): Client {
  let token = "";
  return {
    mode: "connected",
    async call<T>(op: string, payload: RequestPayload = {}): Promise<T> {
      let response: Response;
      try {
        response = await fetch(`${supabaseUrl}/functions/v1/mobile-api`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ op, ...payload }),
          signal: AbortSignal.timeout(30000),
        });
      } catch {
        throw new Error(
          "Sem conexão com o serviço. Verifique sua internet e tente novamente.",
        );
      }
      const body = await response
        .json()
        .catch(() => ({ error: "Serviço indisponível. Tente novamente." }));
      if (response.status === 401) {
        token = "";
        window.dispatchEvent(new Event("session-expired"));
      }
      if (!response.ok || body.error) throw new Error(body.error || "Serviço indisponível.");
      if (body.result?.success === false) throw new Error(body.result.error);
      if (body.token) token = body.token;
      return body.result as T;
    },
  };
}
