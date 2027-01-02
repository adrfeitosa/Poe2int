import { uiIc } from "../data/icons";

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function esc(value: unknown): string {
  return String(value ?? "–").replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
}

export function backHudBtn(label: string): string {
  return `<button type="button" class="btn-back" data-go-home aria-label="${esc(label)}">${uiIc("back")}<span>${esc(label)}</span></button>`;
}

let toastTimer: number | null = null;

export function toast(msg: string, tone: "ok" | "warn" | "err" | "" = ""): void {
  const root = byId("toast-root");
  if (!root) return;
  root.innerHTML = `<div class="toast ${tone}">${esc(msg)}</div>`;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { root.innerHTML = ""; }, 3000);
}

export interface ModalField {
  id: string;
  label: string;
  placeholder?: string;
  value?: string;
  required?: boolean;
}

export function openFormModal(
  title: string,
  fields: ModalField[],
  confirmLabel = "Confirmar"
): Promise<Record<string, string> | null> {
  const root = byId("modal-root");
  if (!root) return Promise.resolve(null);

  return new Promise(resolve => {
    const close = (result: Record<string, string> | null) => {
      root.hidden = true;
      root.innerHTML = "";
      resolve(result);
    };

    root.hidden = false;
    root.innerHTML = `
      <div class="modal-backdrop" data-modal-close>
        <div class="modal-card" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <div class="modal-head">
            <h3>${esc(title)}</h3>
            <button type="button" class="btn-xs" data-modal-close aria-label="Fechar">✕</button>
          </div>
          <form class="stack" id="custom-modal-form">
            ${fields.map(f => `
              <div class="field">
                <label for="mf-${esc(f.id)}">${esc(f.label)}</label>
                <input id="mf-${esc(f.id)}" name="${esc(f.id)}" value="${esc(f.value ?? "")}" placeholder="${esc(f.placeholder ?? "")}" ${f.required ? "required" : ""}>
              </div>
            `).join("")}
            <div class="row" style="justify-content:flex-end;margin-top:4px">
              <button type="button" class="btn-sm" data-modal-close>Cancelar</button>
              <button type="submit" class="btn-sm btn-primary">${esc(confirmLabel)}</button>
            </div>
          </form>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-modal-close]").forEach(el => {
      el.addEventListener("click", e => {
        if (e.target === el || el.tagName === "BUTTON") close(null);
      });
    });

    const firstInput = root.querySelector("input");
    firstInput?.focus();

    const form = root.querySelector<HTMLFormElement>("#custom-modal-form");
    form?.addEventListener("submit", e => {
      e.preventDefault();
      const data: Record<string, string> = {};
      const fd = new FormData(form);
      for (const f of fields) data[f.id] = String(fd.get(f.id) ?? "").trim();
      close(data);
    });
  });
}

export function setInlineMsg(id: string, text: string, tone: "ok" | "warn" | "err" | "" = ""): void {
  const el = byId(id);
  if (!el) return;
  el.textContent = text;
  el.className = tone ? `msg ${tone}` : "msg";
}
