import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export type DialogId = "openCall" | "visit";

const DIALOG_EVENT = "f27:dialog";

export function openDialog(id: DialogId) {
  window.dispatchEvent(new CustomEvent<DialogId>(DIALOG_EVENT, { detail: id }));
}

export function onDialog(handler: (id: DialogId) => void) {
  const listener = (e: Event) => handler((e as CustomEvent<DialogId>).detail);
  window.addEventListener(DIALOG_EVENT, listener);
  return () => window.removeEventListener(DIALOG_EVENT, listener);
}

/** Scroll to a home section; from another route, go home first. */
export function useGoTo() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (id: string) => {
      const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      if (pathname === "/") scroll();
      else {
        navigate("/");
        window.setTimeout(scroll, 120);
      }
    },
    [navigate, pathname],
  );
}

export const LOGO_PARTS = ["/brand/logo8.png", "/brand/logo10.png", "/brand/logo7.png", "/brand/logo9.png"];

export const VENUE_MAP =
  "https://www.google.com/maps/search/?api=1&query=Life+Cinemas+Cultural+Alfabeta+Montevideo";

/** Close a dialog on a click outside its box. */
export function closeOnBackdrop(e: React.MouseEvent<HTMLDialogElement>) {
  const d = e.currentTarget;
  if (e.target !== d) return;
  const box = d.getBoundingClientRect();
  if (e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right) d.close();
}
