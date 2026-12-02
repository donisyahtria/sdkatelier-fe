import { useEffect, useRef, useState } from "react";
import { navigationItems } from "../data/navigation";
import "../floating-navigation.css";

export default function FloatingNavigation({ rootRef, preview = false }) {
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const home = preview ? "/preview" : "/";

  useEffect(() => {
    const header = rootRef.current?.querySelector(".topbar");
    if (!header) return;
    const observer = new IntersectionObserver(([entry]) => {
      const pastHeader =
        !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
      setVisible(pastHeader);
      if (!pastHeader) {
        setOpen(false);
        if (containerRef.current?.contains(document.activeElement)) {
          header.querySelector("a")?.focus({ preventScroll: true });
        }
      }
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, [rootRef]);

  useEffect(() => {
    if (!open) return;
    const outsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", outsideClick);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outsideClick);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div
      ref={containerRef}
      className={`floating-navigation ${visible ? "is-visible" : ""}`}
      inert={!visible}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        className="floating-navigation-toggle"
        aria-expanded={open}
        aria-controls="floating-navigation-links"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? "CLOSE" : "MENU"}</span>
        <span className="floating-navigation-symbol" aria-hidden="true">
          {open ? "−" : "+"}
        </span>
      </button>
      <nav
        id="floating-navigation-links"
        className="floating-navigation-panel"
        aria-label="Navigasi cepat"
        data-lenis-prevent
        hidden={!open}
      >
        <span className="floating-navigation-caption">EXPLORE THE STUDIO</span>
        {navigationItems.map(([id, label], index) => (
          <a
            key={id}
            href={`${home}#${id}`}
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus({ preventScroll: true });
            }}
          >
            <span>{label}</span>
            <span className="floating-navigation-number" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
          </a>
        ))}
      </nav>
    </div>
  );
}
