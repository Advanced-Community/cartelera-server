import { API_BASE_URL } from "./api-config";

const EMPRESA_CONTEXT: Record<string, { id: string; nombre: string }> = {
  curex: { id: "2", nombre: "CUREX C.A" },
  morrocel: { id: "1", nombre: "MORROCEL C.A" },
  mantenimiento: { id: "3", nombre: "MANTENIMIENTO" },
};

type WindowWithFetchPatch = {
  __empresaContextFetcher?: boolean;
};

function patchFetch() {
  if (typeof window === "undefined") return;
  const win = window as unknown as WindowWithFetchPatch;
  if (win.__empresaContextFetcher) return;

  win.__empresaContextFetcher = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;

    if (typeof url !== "string" || !url.startsWith(API_BASE_URL)) {
      return originalFetch(input, init);
    }

    const headers = new Headers(init?.headers);
    const token = localStorage.getItem("curex_token");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    try {
      const user = JSON.parse(localStorage.getItem("curex_user") || "null");
      if (user?.rol === "admin" && !headers.has("x-empresa-id")) {
        const stored = localStorage.getItem("admin_selected_company");
        const company = stored && Object.prototype.hasOwnProperty.call(EMPRESA_CONTEXT, stored) ? stored : "curex";
        const ctx = EMPRESA_CONTEXT[company];
        headers.set("x-empresa-id", ctx.id);
        headers.set("x-empresa", ctx.nombre);
      }
    } catch {
      // ignora errores al parsear el usuario almacenado
    }

    return originalFetch(input instanceof URL ? url : input, { ...init, headers });
  };
}

patchFetch();

export {};