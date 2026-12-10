import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom";

function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link className="site-header__brand" to="/">
          Cryptita Plays
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          <NavLink className="site-header__link" to="/" end>
            Home
          </NavLink>
          <NavLink className="site-header__link" to="/journey">
            Journey
          </NavLink>
          <NavLink className="site-header__link" to="/partners">
            Partners
          </NavLink>
          <NavLink className="site-header__link" to="/stories">
            Stories
          </NavLink>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        Cryptita Plays — Learning Constellation prototype shell
      </div>
    </footer>
  );
}

function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="container" style={{ paddingBlock: "48px" }}>
      <h1 style={{ letterSpacing: "-0.06em", marginBlock: "0 12px" }}>
        {title}
      </h1>
      <p style={{ color: "var(--muted)", maxWidth: "60ch" }}>{description}</p>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <SiteHeader />
      <Routes>
        <Route
          path="/"
          element={
            <PlaceholderPage
              title="Cryptita Plays"
              description="Standalone prototype shell. Visit /journey for the University and Community Journey Globe."
            />
          }
        />
        <Route
          path="/journey"
          element={
            <PlaceholderPage
              title="Learning Journey"
              description="Journey Globe feature will be mounted here in Phase 2."
            />
          }
        />
        <Route
          path="/partners"
          element={
            <PlaceholderPage
              title="Partners"
              description="Placeholder route for checking global CSS isolation."
            />
          }
        />
        <Route
          path="/stories"
          element={
            <PlaceholderPage
              title="Stories"
              description="Placeholder route for checking global CSS isolation."
            />
          }
        />
      </Routes>
      <SiteFooter />
    </BrowserRouter>
  );
}
