"use client";
import { useState } from "react";
import {
  Check,
  FileCheck,
  Layers,
  Palette,
  SlidersHorizontal,
  ShieldCheck,
  Plus,
  Upload,
  CheckCircle2,
} from "lucide-react";
import { Link, useApp } from "@/core";
import { ProductArt, HeroArt } from "@/art";
import { GalleryCard } from "@/pages";

const groups = [
  ["all", "Everything"],
  ["events", "For the start line"],
  ["brand", "For your brand"],
  ["awards", "For the big moments"],
];
export function Home() {
  const { catalog } = useApp(),
    [group, setGroup] = useState("all");
  const featured = catalog.divisions
    .map((d: any, i: number) => ({
      d,
      i,
      p: catalog.products.find((p: any) => p.divisionId === d.id),
    }))
    .filter(
      ({ i }: any) =>
        group === "all" ||
        (group === "events"
          ? [1, 2]
          : group === "brand"
            ? [0, 3]
            : [4, 5]
        ).includes(i % 6),
    );
  return (
    <main>
      <section className="hero-section">
        <div className="hero shell">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="eyebrow-line" />
              YOUR IDEAS. MADE REAL.
            </p>
            <h1>
              Big ideas.
              <br />
              Beautifully
              <br />
              <span className="printed-word">
                printed
                <svg viewBox="0 0 280 15" aria-hidden="true">
                  <path d="M3 10Q130 -2 275 8" />
                </svg>
                .
              </span>
            </h1>
            <p className="hero-description">
              For your brand, your event, your next big thing.
              <br className="desktop-break" /> Custom print that looks the part.
              From the first
              <br className="desktop-break" /> design to the final detail.
            </p>
            <div className="hero-actions">
              <Link to="/products" className="button primary">
                Explore the print shop <Layers size={18} />
              </Link>
              <Link to="/gallery" className="button secondary">
                See what’s possible
              </Link>
            </div>
            <div className="hero-trust">
              <span>
                <Check size={16} /> Instant pricing
              </span>
              <span>
                <Check size={16} /> Proof before print
              </span>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>
      <div className="trust-bar">
        <div className="shell">
          <span>
            <SlidersHorizontal />
            Your size. Your specification.
          </span>
          <span>
            <Palette />
            Design online or upload artwork
          </span>
          <span>
            <FileCheck />
            Approved by you, made by us
          </span>
          <span>
            <ShieldCheck />
            Secure, per-order checkout
          </span>
        </div>
      </div>
      <section className="shell section shop-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A LITTLE PRINT. A LOT OF POSSIBILITY.</p>
            <h2>What are we making?</h2>
          </div>
          <Link to="/products" className="text-link">
            Shop all products <Plus size={17} />
          </Link>
        </div>
        <div className="collection-filters" aria-label="Product collections">
          {groups.map(([id, label]) => (
            <button
              key={id}
              aria-pressed={id === group}
              className={id === group ? "active" : ""}
              onClick={() => setGroup(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {featured.map(({ d, p, i }: any) => (
            <Link
              key={d.id}
              to={p ? "/products/" + p.slug : "/products"}
              className="product-card"
            >
              <div className="card-art-wrap">
                <ProductArt
                  kind={i}
                  color={
                    [
                      "#e9edff",
                      "#e0f0ea",
                      "#f0e9fa",
                      "#fbe8df",
                      "#edf0de",
                      "#e4edf3",
                    ][i % 6]
                  }
                />
              </div>
              <div className="product-card-content">
                <h3>
                  {d.name}
                  <span className="card-add">
                    <Plus size={19} />
                  </span>
                </h3>
                <p>{d.tagline}</p>
                <span className="card-link-label">Make it your own</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="studio-feature shell">
        <div
          className="studio-feature-visual"
          aria-label="Illustration of the online print editor"
        >
          <div className="mini-studio">
            <div className="mini-window-bar">
              <span />
              <span />
              <span />
              <b>Your next great print</b>
            </div>
            <div className="mini-studio-body">
              <div className="mini-tools">
                <span>
                  <TypeIcon />
                </span>
                <span>
                  <Layers size={18} />
                </span>
                <span>
                  <Upload size={18} />
                </span>
                <span className="mini-color" />
              </div>
              <div className="mini-artboard">
                <div className="selection-box">
                  <p>
                    MAKE
                    <br />
                    YOUR
                    <br />
                    <em>MARK.</em>
                  </p>
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <span className="mini-safe">YOUR ARTWORK. YOUR WAY.</span>
              </div>
            </div>
            <div className="mini-status">
              <CheckCircle2 size={16} /> Looking good. Ready for your proof.
            </div>
          </div>
          <span className="floating-proof">
            <ShieldCheck size={24} />
            <span>
              Your design.<strong>Your final say.</strong>
            </span>
          </span>
        </div>
        <div className="studio-feature-copy">
          <p className="eyebrow">A STUDIO AT YOUR FINGERTIPS</p>
          <h2>
            From “what if”
            <br />
            to <em>look at that.</em>
          </h2>
          <p>
            You bring the idea. Our artwork studio helps you get it just right.
            Start with a template, add your details, or upload a design you
            already love.
          </p>
          <ul>
            <li>
              <Check />
              Templates to get you started
            </li>
            <li>
              <Check />
              Personalise a whole batch with CSV
            </li>
            <li>
              <Check />
              Review and approve before production
            </li>
          </ul>
          <Link to="/products" className="button primary">
            Find your canvas <Palette size={18} />
          </Link>
        </div>
      </section>
      <section className="process-section">
        <div className="shell process-layout">
          <div>
            <p className="eyebrow">GOOD PRINT. SIMPLE PROCESS.</p>
            <h2>
              You imagine it.
              <br />
              We’ll make it.
            </h2>
            <p>
              A clear path from your first idea
              <br />
              to something you can hold.
            </p>
          </div>
          <div className="process-cards">
            {[
              [
                SlidersHorizontal,
                "Find your perfect fit",
                "Pick a product, set the size, choose your finish. Your price updates as you go.",
              ],
              [
                Palette,
                "Put your name on it",
                "Make it yours in the artwork studio, or upload your print-ready design.",
              ],
              [
                FileCheck,
                "Give it the green light",
                "Check your proof and approve the final details. Then it’s over to production.",
              ],
            ].map(([Icon, heading, text]: any) => (
              <div key={heading}>
                <span className="process-icon">
                  <Icon size={25} />
                </span>
                <h3>{heading}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="shell section wall-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FRESH FROM THE STUDIO WALL</p>
            <h2>A little inspiration goes a long way.</h2>
          </div>
          <Link to="/gallery" className="text-link">
            Explore the gallery <Plus size={17} />
          </Link>
        </div>
        <div className="gallery-grid">
          {catalog.galleryItems.slice(0, 3).map((g: any, i: number) => (
            <GalleryCard key={g.id} g={g} i={i} />
          ))}
        </div>
      </section>
      <section className="shell cta-band">
        <div className="cta-spark" aria-hidden="true">
          ✳
        </div>
        <div>
          <p className="eyebrow">THIS COULD BE THE START OF SOMETHING.</p>
          <h2>Make a great impression.</h2>
          <p>One idea. Endless ways to make it yours.</p>
        </div>
        <Link to="/products" className="button lime">
          Let’s make something <Layers size={18} />
        </Link>
      </section>
    </main>
  );
}
function TypeIcon() {
  return (
    <span className="type-icon" aria-hidden="true">
      T
    </span>
  );
}
