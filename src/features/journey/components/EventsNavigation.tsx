import { useState } from "react";

const NAV_LINKS = [
  { label: "Mission", href: "#mission" },
  { label: "Programs", href: "#programs" },
  { label: "Books", href: "#books" },
  { label: "Approach", href: "#approach" },
  { label: "Stories", href: "#stories" },
];

export function EventsNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="journey-nav">
      <div className="journey-nav__inner">
        <a href="#top" className="journey-nav__brand">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="journey-nav__logo"
          >
            <path
              d="M14 2.5L23.5 8v12L14 25.5 4.5 20V8L14 2.5z"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M14 8.5l5 2.9v5.2l-5 2.9-5-2.9v-5.2l5-2.9z"
              fill="currentColor"
            />
          </svg>
          <span className="journey-nav__wordmark">Cryptita Plays</span>
        </a>

        <button
          type="button"
          className="journey-nav__menu-btn"
          aria-expanded={menuOpen}
          aria-controls="journey-nav-links"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>

        <nav
          id="journey-nav-links"
          className="journey-nav__links"
          data-open={menuOpen ? "true" : "false"}
          aria-label="Primary"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="journey-nav__link"
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#contact"
            className="journey-nav__cta"
            onClick={() => setMenuOpen(false)}
          >
            Contact us
          </a>
        </nav>
      </div>
    </header>
  );
}
