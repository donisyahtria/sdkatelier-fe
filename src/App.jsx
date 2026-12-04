import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { defaultContent } from "./data/content";
import { isSafeUrl } from "./lib/content";
import { RevealLine, MotionImage } from "./components/Motion";
import { usePageMotion } from "./hooks/usePageMotion";
import ProjectDialog from "./components/ProjectDialog";
import ProjectArchive from "./components/ProjectArchive";
import ServerContent from "./components/ServerContent";
import { featuredProjects, publicProjects } from "./lib/portfolio";
import { navigationItems } from "./data/navigation";
import FloatingNavigation from "./components/FloatingNavigation";

const AdminDashboard = lazy(() => import("./admin/AdminDashboard"));
const PreviewSite = lazy(() => import("./admin/PreviewSite"));

function Arrow({ diagonal = false, ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden="true"
      {...props}
    >
      {diagonal ? (
        <path d="M5 19 19 5M5 5h14v14" />
      ) : (
        <path d="M4 12h16m-6-6 6 6-6 6" />
      )}
    </svg>
  );
}

function SectionLabel({ children, className = "" }) {
  return (
    <span className={`section-label ${className}`} data-reveal="fade">
      <span aria-hidden="true" />
      {children}
    </span>
  );
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

function Header({ studio, preview = false }) {
  const home = preview ? "/preview" : "/";
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, []);
  return (
    <header className="topbar" data-reveal="fade">
      <a
        href={home}
        className="monogram"
        aria-label={`${studio.name} — beranda`}
      >
        s<span>.</span>
      </a>
      <span className="topbar-note">SPACES WITH SOUL.</span>
      <button
        className="menu-toggle"
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? "CLOSE −" : "MENU +"}
      </button>
      <nav
        id="main-nav"
        aria-label="Navigasi utama"
        className={open ? "is-open" : ""}
      >
        {navigationItems.map(([id, label]) => (
          <a
            key={id}
            href={`${home}#${id}`}
            onClick={() => setOpen(false)}
          >
            {label}
            <span className="nav-dot" />
          </a>
        ))}
      </nav>
    </header>
  );
}

function Hero({ hero, studio, reducedMotion }) {
  const videoRef = useRef(null);
  const [paused, setPaused] = useState(reducedMotion);
  const [failed, setFailed] = useState(false);
  useEffect(() => setPaused(reducedMotion), [reducedMotion]);
  useEffect(() => setFailed(false), [hero.media.src]);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (paused) video.pause();
    else video.play().catch(() => setPaused(true));
  }, [paused, hero.media.src]);
  const words = studio.name.split(" ");
  const showVideo = hero.media.type === "video" && !failed;
  const frozenGif = hero.media.type === "gif" && paused;
  return (
    <section className="hero" aria-label="SDK Atelier">
      <h1 className="wordmark" aria-label={studio.name} key={studio.name}>
        {words.map((word, index) => (
          <RevealLine
            className={`wordmark-word ${index === words.length - 1 ? "wordmark-studio" : ""}`}
            delay={200 + index * 100}
            key={index}
          >
            {Array.from(word).map((letter, i) => (
              <span className="letter" key={i} aria-hidden="true">
                {letter}
              </span>
            ))}
          </RevealLine>
        ))}
      </h1>
      <div className="hero-meta">
        <RevealLine delay={400}>INDEPENDENT DESIGN STUDIO</RevealLine>
        <RevealLine delay={600}>{hero.eyebrow}</RevealLine>
      </div>
      <div
        className="hero-frame"
        data-motion-paused={paused}
        data-reveal="hero"
        style={{ "--reveal-delay": "400ms" }}
      >
        {showVideo ? (
          <video
            className="hero-media"
            ref={videoRef}
            src={hero.media.src}
            poster={hero.media.poster}
            autoPlay={!reducedMotion}
            muted
            loop
            playsInline
            preload="metadata"
            onError={() => setFailed(true)}
            aria-label={hero.media.alt}
          />
        ) : frozenGif && !hero.media.poster ? (
          <div className="hero-media paused-placeholder">Motion paused</div>
        ) : (
          <img
            className={`hero-media ${hero.media.type === "image" ? "drifting-image" : ""}`}
            src={
              failed
                ? hero.media.poster || defaultContent.hero.media.src
                : frozenGif
                  ? hero.media.poster
                  : hero.media.src
            }
            alt={hero.media.alt}
            fetchPriority="high"
          />
        )}
        <div className="hero-shade" />
        <span className="hero-image-note">DESIGNED TO FEEL LIKE YOU.</span>
        <div className="hero-bottom">
          <span>{hero.caption}</span>
          <button
            className="motion-toggle"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? "Putar animasi hero" : "Jeda animasi hero"}
            aria-pressed={!paused}
          >
            <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
            {paused ? "PLAY" : "PAUSE"}
          </button>
        </div>
      </div>
      <h2 className="hero-statement">
        <RevealLine>{hero.title[0]}</RevealLine>
        <RevealLine delay={120}>{hero.title[1]}</RevealLine>
      </h2>
    </section>
  );
}

function About({ about }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="about section-space" aria-label="Tentang studio">
      <div className="about-title">
        <SectionLabel>THE STUDIO</SectionLabel>
        <h2>
          {about.heading.map((line, index) => (
            <RevealLine key={line} delay={index * 100}>
              {line}
            </RevealLine>
          ))}
        </h2>
        <span className="small-note">
          CONSIDERED DESIGN.
          <br />
          EVERYDAY BEAUTY.
        </span>
      </div>
      <div id="about" className="about-body">
        <span className="about-side-note">A LITTLE ABOUT US</span>
        <figure className="about-photo">
          <MotionImage src={about.images[0].src} alt={about.images[0].alt} />
          <figcaption>01 / A sense of belonging.</figcaption>
        </figure>
        <div className="about-copy">
          <MotionImage
            src={about.images[1].src}
            alt={about.images[1].alt}
            delay={160}
          />
          <p>{about.text}</p>
          <div id="about-more" hidden={!expanded}>
            <p>{about.more}</p>
          </div>
          <button
            className="pill-button"
            aria-expanded={expanded}
            aria-controls="about-more"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "LESS ABOUT US" : "MORE ABOUT US"}
            <span aria-hidden="true">{expanded ? "−" : "+"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

function Projects({ projects, email, preview = false }) {
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const filtered = projects.filter(
    (project) => filter === "All" || project.category === filter,
  );
  const visible = filtered;
  return (
    <section id="projects" className="projects section-space">
      <div className="section-heading">
        <SectionLabel>SELECTED PROJECTS</SectionLabel>
        <h2 className="editorial-title">
          <RevealLine>Revealing the</RevealLine>
          <RevealLine delay={100}>
            potential <i>of every</i>
          </RevealLine>
          <RevealLine as="strong" delay={200}>
            SPACE.
          </RevealLine>
        </h2>
      </div>
      <div className="project-toolbar">
        <span>A SELECTION OF SPACES WE'VE SHAPED</span>
        <div className="project-filters" aria-label="Filter proyek">
          {["All", "Residential", "Commercial"].map((item) => (
            <button
              key={item}
              onClick={() => {
                setFilter(item);
              }}
              className={filter === item ? "active" : ""}
              aria-pressed={filter === item}
            >
              {item}
              <span>
                {String(
                  item === "All"
                    ? projects.length
                    : projects.filter((project) => project.category === item)
                        .length,
                ).padStart(2, "0")}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="project-list">
        {visible.map((project, index) => (
          <article
            className={`project-row ${index % 2 ? "project-reversed" : ""}`}
            key={project.id}
          >
            <button
              className="project-info"
              onClick={() => setSelected(project)}
              aria-label={`Lihat proyek ${project.name}`}
            >
              <span className="project-index">
                ({String(projects.indexOf(project) + 1).padStart(2, "0")})
              </span>
              <span className="project-info-center">
                <span className="category-tag">{project.category}</span>
                <h3>{project.name}</h3>
                <span className="project-location">
                  {project.location} · {project.year}
                </span>
              </span>
              <span className="project-view">
                EXPLORE PROJECT <Arrow diagonal />
              </span>
            </button>
            {project.images.slice(0, 2).map((src, i) => (
              <button
                className="project-image"
                key={`${src}-${i}`}
                onClick={() => setSelected(project)}
                aria-label={`Lihat ${project.name}, foto ${i + 1}`}
              >
                <MotionImage
                  src={src}
                  alt={`${project.name} — interior ${project.category.toLowerCase()}`}
                  zoom={false}
                />
                <span className="image-arrow">
                  <Arrow diagonal />
                </span>
              </button>
            ))}
          </article>
        ))}
      </div>
      {!visible.length && (
        <p className="project-empty">
          Belum ada proyek pilihan untuk kategori ini.
        </p>
      )}
      <ProjectArchiveLink preview={preview} />
      {selected && (
        <ProjectDialog
          key={selected.id}
          project={selected}
          onClose={() => setSelected(null)}
          email={email}
        />
      )}
    </section>
  );
}

function Services({ services, email }) {
  const [active, setActive] = useState(null);
  return (
    <section id="services" className="services section-space">
      <div className="section-heading">
        <SectionLabel>WHAT WE DO</SectionLabel>
        <h2 className="editorial-title">
          <RevealLine>A thoughtful &</RevealLine>
          <RevealLine delay={100}>personal</RevealLine>
          <RevealLine as="strong" delay={200}>
            PROCESS.
          </RevealLine>
        </h2>
      </div>
      <div className="services-list">
        {services.map((service, index) => (
          <div
            className={`service-row ${active === index ? "expanded" : ""}`}
            key={service.title}
          >
            <span className="service-stage">{service.stage}</span>
            <div className="service-main">
              <h3>
                <button
                  aria-expanded={active === index}
                  aria-controls={`service-${index}`}
                  onClick={() => setActive(active === index ? null : index)}
                >
                  <span>{service.title}</span>
                  <span className="service-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="service-toggle" aria-hidden="true">
                    {active === index ? "−" : "+"}
                  </span>
                </button>
              </h3>
              <div id={`service-${index}`} hidden={active !== index}>
                <p>{service.description}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="service-cta">
        <p>Good spaces begin with a conversation.</p>
        <a
          className="pill-button"
          href={`mailto:${email}?subject=Let's%20talk%20about%20my%20space`}
        >
          LET'S TALK ABOUT YOUR SPACE
          <Arrow diagonal />
        </a>
      </div>
    </section>
  );
}

function Journal({ studio, journal }) {
  const hasInstagram = isSafeUrl(studio.instagramUrl);
  return (
    <section className="journal section-space">
      <div className="journal-top">
        <SectionLabel>THE IN-BETWEEN</SectionLabel>
        <span>DETAILS, INSPIRATIONS & EVERYDAY MOMENTS</span>
      </div>
      <div className="journal-collage">
        <MotionImage src={journal.images[0].src} alt={journal.images[0].alt} />
        <span
          className="journal-word"
          data-parallax="marquee"
          aria-label={journal.title}
        >
          <span className="marquee-track" aria-hidden="true">
            <span>{journal.title}&nbsp;&nbsp;</span>
            <span>{journal.title}&nbsp;&nbsp;</span>
          </span>
        </span>
        <MotionImage
          src={journal.images[1].src}
          alt={journal.images[1].alt}
          delay={150}
        />
      </div>
      <div className="journal-bottom">
        <span>{journal.caption}</span>
        {hasInstagram && (
          <a href={studio.instagramUrl} target="_blank" rel="noreferrer">
            FIND US ON INSTAGRAM
            <Arrow diagonal />
          </a>
        )}
      </div>
    </section>
  );
}

function ProjectArchiveLink({ preview = false }) {
  return (
    <div className="project-archive-cta">
      <SectionLabel>VIEW ALL PROJECTS</SectionLabel>
      <a
        href={preview ? "/preview?view=projects" : "/projects"}
        className="project-archive-link"
        aria-label="Lihat semua proyek"
      >
        <RevealLine>PROJECTS</RevealLine>
        <Arrow diagonal />
      </a>
    </div>
  );
}

function Footer({ studio, preview = false }) {
  const home = preview ? "/preview" : "/";
  return (
    <footer id="contact" className="footer section-space">
      <div className="contact-heading">
        <SectionLabel>HAVE A SPACE IN MIND?</SectionLabel>
        <a href={`mailto:${studio.email}`} className="contact-title">
          <RevealLine>Let's make</RevealLine>
          <RevealLine delay={100}>room for you.</RevealLine>
          <Arrow diagonal />
        </a>
      </div>
      <div className="footer-links">
        <span>
          THOUGHTFUL INTERIORS.
          <br />
          MEANINGFUL CONNECTIONS.
        </span>
        <div>
          <span className="footer-label">SAY HELLO</span>
          <a href={`mailto:${studio.email}`}>{studio.email}</a>
          <span>Based in {studio.location}</span>
        </div>
        <div>
          <span className="footer-label">EXPLORE</span>
          <a href={`${home}#about`}>About the studio</a>
          <a href={preview ? "/preview?view=projects" : "/projects"}>
            All projects
          </a>
          <a href={`${home}#services`}>Our services</a>
        </div>
        <a href="#home" className="back-top">
          BACK TO TOP ↑
        </a>
      </div>
      <div className="footer-wordmark">
        <RevealLine>{studio.name}</RevealLine>
        <Arrow diagonal />
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {studio.name.toUpperCase()}
        </span>
        <span>SPACES WITH SOUL.</span>
        <span>DESIGNED WITH INTENTION.</span>
      </div>
    </footer>
  );
}

function PublicSite({ content, archive = false, preview = false }) {
  const rootRef = useRef(null);
  const reducedMotion = useReducedMotion();
  usePageMotion(rootRef, reducedMotion);
  useEffect(() => {
    // CMS content mounts after the browser's initial attempt to scroll to a hash.
    const hash = window.location.hash;
    if (!hash) return;
    let cancelled = false;
    let frame;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        if (window.location.hash !== hash) return;
        document.getElementById(hash.slice(1))?.scrollIntoView({
          behavior: "instant",
          block: "start",
        });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [archive, preview]);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <div className="site-shell" id="home" ref={rootRef}>
        <Header studio={content.studio} preview={preview} />
        <main id="main-content">
          {archive ? (
            <ProjectArchive
              projects={publicProjects(content, preview)}
              email={content.studio.email}
              preview={preview}
            />
          ) : (
            <>
              <Hero
                hero={content.hero}
                studio={content.studio}
                reducedMotion={reducedMotion}
              />
              <About about={content.about} />
              <Projects
                projects={featuredProjects(content)}
                email={content.studio.email}
                preview={preview}
              />
              <Services
                services={content.services}
                email={content.studio.email}
              />
              <Journal studio={content.studio} journal={content.journal} />
            </>
          )}
        </main>
        <Footer studio={content.studio} preview={preview} />
        <FloatingNavigation rootRef={rootRef} preview={preview} />
      </div>
    </>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/$/, "") || "/";
  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  const preview = path === "/preview";
  const archive =
    path === "/projects" ||
    (preview &&
      new URLSearchParams(window.location.search).get("view") === "projects");
  useEffect(() => {
    document.title = `${path.startsWith("/admin") ? "Admin" : preview ? "Preview draft" : archive ? "Projects" : "Spaces with soul"} — SDK Atelier`;
  }, [path, preview, archive]);
  if (isAdmin)
    return (
      <Suspense
        fallback={<div className="site-loading">Membuka dashboard…</div>}
      >
        <AdminDashboard />
      </Suspense>
    );
  if (!["/", "/projects", "/preview"].includes(path))
    return (
      <div className="archive-empty">
        <h1>Halaman tidak ditemukan.</h1>
        <a className="pill-button" href="/">
          Kembali ke homepage
        </a>
      </div>
    );
  if (preview) return <Suspense fallback={<div className="site-loading">Memeriksa preview…</div>}>
    <PreviewSite Site={PublicSite} archive={archive} />
  </Suspense>;
  return <ServerContent Site={PublicSite} archive={archive} />;
}
