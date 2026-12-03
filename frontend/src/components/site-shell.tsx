"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ChevronDown,
  Layers,
  ShieldCheck,
  Printer,
} from "lucide-react";
import { Link, useApp } from "@/core";
import { LogoutButton } from "./logout-button";
import { ThemeToggle } from "./theme-toggle";
export function SiteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    { user, config } = useApp(),
    [menu, setMenu] = useState(false);
  const accountMenu = useRef<HTMLDetailsElement>(null);
  const workspace = path.startsWith("/studio/") || path.startsWith("/admin");
  useEffect(() => {
    setMenu(false);
    accountMenu.current?.removeAttribute("open");
  }, [path, user?.id]);
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!accountMenu.current?.contains(event.target as Node))
        accountMenu.current?.removeAttribute("open");
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && accountMenu.current?.open) {
        accountMenu.current.removeAttribute("open");
        accountMenu.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <div className={"site-frame " + (workspace ? "workspace-frame" : "")}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="top-strip">
        <span>
          <ShieldCheck size={14} /> Your approval. Before every print.
        </span>
        <span>
          {config.demo
            ? "DEMO STUDIO · NO REAL PAYMENTS"
            : "CUSTOM PRINT · MADE FOR YOU"}
        </span>
      </div>
      <header className="site-header">
        <div className="shell header-inner">
          <Link className="brand" to="/" aria-label="Digital Heroes home">
            <span className="brand-symbol" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>
              digital
              <span className="brand-word">
                heroes<span className="brand-period">.</span>
              </span>
            </span>
          </Link>
          <nav
            id="main-navigation"
            className={"main-nav " + (menu ? "open" : "")}
            aria-label="Main navigation"
          >
            <Link
              aria-current={path.startsWith("/products") ? "page" : undefined}
              className={path.startsWith("/products") ? "active" : ""}
              to="/products"
            >
              Print shop
            </Link>
            <Link
              aria-current={path === "/gallery" ? "page" : undefined}
              className={path === "/gallery" ? "active" : ""}
              to="/gallery"
            >
              Our work
            </Link>
            <Link
              aria-current={path === "/account" ? "page" : undefined}
              className={path === "/account" ? "active" : ""}
              to={user ? "/account" : "/login"}
            >
              My projects
            </Link>
            {user?.role === "ADMIN" && (
              <Link
                className={path.startsWith("/admin") ? "active" : ""}
                to="/admin"
              >
                Production
              </Link>
            )}
            {user && (
              <div className="mobile-menu-logout">
                <LogoutButton />
              </div>
            )}
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            {user ? (
              <>
                <details ref={accountMenu} className="account-menu">
                  <summary className="account-link" aria-label="Account menu">
                    <span>{user.fullName.charAt(0)}</span>
                    <strong>{user.fullName.split(" ")[0]}</strong>
                    <ChevronDown size={14} aria-hidden="true" />
                  </summary>
                  <div className="account-dropdown">
                    <strong>{user.fullName}</strong>
                    <Link to="/account">My account</Link>
                    {user.role === "ADMIN" && (
                      <Link to="/admin">Production workspace</Link>
                    )}
                    <LogoutButton />
                  </div>
                </details>
              </>
            ) : (
              <>
                <Link className="nav-signin" to="/login">
                  Sign in
                </Link>
                <Link
                  className="button primary small header-cta"
                  to="/products"
                >
                  Create a print <Layers size={16} />
                </Link>
              </>
            )}
            <button
              className="icon-button menu-button"
              aria-controls="main-navigation"
              aria-expanded={menu}
              aria-label={menu ? "Close menu" : "Open menu"}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <div id="main-content" tabIndex={-1}>
        {children}
      </div>
      {!workspace && (
        <footer className="site-footer">
          <div className="shell footer-top">
            <div>
              <Link to="/" className="footer-brand">
                digital heroes<span>.</span>
              </Link>
              <p>
                For the ideas that deserve
                <br />
                to be out in the world.
              </p>
              <span className="footer-studio">
                <Printer size={17} /> Your independent print studio
              </span>
            </div>
            <div>
              <strong>Make it yours</strong>
              <Link to="/products">Explore the print shop</Link>
              <Link to="/gallery">Browse our work</Link>
            </div>
            <div>
              <strong>Your space</strong>
              <Link to={user ? "/account" : "/signup"}>
                {user ? "My projects" : "Create an account"}
              </Link>
              <Link to="/login">Sign in</Link>
              {user?.role === "ADMIN" && (
                <Link to="/admin">Production workspace</Link>
              )}
            </div>
            <div className="footer-message">
              <span className="footer-spark" aria-hidden="true">
                ✳
              </span>
              <strong>
                Good ideas.
                <br />
                Great impressions.
              </strong>
              <Link to="/products" className="button lime small">
                Let’s make something
              </Link>
            </div>
          </div>
          <div className="shell footer-bottom">
            <span>© {new Date().getFullYear()} Digital Heroes</span>
            <span>DESIGNED BY YOU. MADE WITH CARE.</span>
            <span>Secure checkout · Proof-approved print</span>
          </div>
        </footer>
      )}
    </div>
  );
}
