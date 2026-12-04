"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, useGLTF, useProgress } from "@react-three/drei";
import { AnimatePresence, motion, useReducedMotion, useScroll } from "motion/react";
import Lottie from "lottie-react";
import * as THREE from "three";
import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight, Menu, X } from "lucide-react";

const orbit = {
  v: "5.7.4", fr: 60, ip: 0, op: 120, w: 100, h: 100, nm: "Julia orbit", ddd: 0, assets: [],
  layers: [{
    ddd: 0, ind: 1, ty: 4, nm: "Orbit", sr: 1,
    ks: {
      o: { a: 0, k: 88 },
      r: { a: 1, k: [
        { i: { x: [0.667], y: [1] }, o: { x: [0.333], y: [0] }, t: 0, s: [0], e: [360] },
        { t: 120, s: [360] },
      ] },
      p: { a: 0, k: [50, 50, 0] }, a: { a: 0, k: [0, 0, 0] }, s: { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes: [{ ty: "gr", it: [
      { ty: "el", d: 1, p: { a: 0, k: [0, 0] }, s: { a: 0, k: [66, 66] } },
      { ty: "st", c: { a: 0, k: [1, 0.81, 0.69, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 1.4 }, lc: 2, lj: 2 },
      { ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 }, sk: { a: 0, k: 0 }, sa: { a: 0, k: 0 } },
    ] }],
    ip: 0, op: 120, st: 0, bm: 0,
  }],
};

function LoadingBridge({ onProgress }) {
  const { active, progress } = useProgress();
  useEffect(() => onProgress(progress, active), [active, onProgress, progress]);
  return null;
}

function Bottle({ scrollProgress }) {
  const { scene } = useGLTF("/parfum.glb");
  const model = useMemo(() => {
    const source = scene.clone(true);
    source.traverse((part) => {
      if (!part.isMesh || !part.material) return;
      const polish = (material) => {
        const refined = material.clone();
        if (refined.name.toLowerCase().includes("glass")) {
          refined.roughness = Math.min(refined.roughness ?? 0.12, 0.12);
          refined.envMapIntensity = 1.65;
          refined.needsUpdate = true;
        }
        return refined;
      };
      part.material = Array.isArray(part.material) ? part.material.map(polish) : polish(part.material);
      part.castShadow = true;
    });
    const rig = new THREE.Group();
    rig.add(source);
    rig.updateWorldMatrix(true, true);
    const bounds = new THREE.Box3().setFromObject(rig);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const factor = 2.62 / Math.max(size.x, size.y, size.z);
    rig.scale.setScalar(factor);
    rig.position.set(-center.x * factor, -center.y * factor, -center.z * factor);
    return rig;
  }, [scene]);

  const group = useRef();
  const { viewport } = useThree();
  useFrame((state, delta) => {
    if (!group.current) return;
    const compact = viewport.width < 5;
    const scale = compact ? 0.7 : 1;
    const blend = 1 - Math.exp(-delta * 3);
    group.current.position.x += ((compact ? 0.62 : Math.min(viewport.width * 0.17, 2.1)) - group.current.position.x) * blend;
    group.current.position.y += ((compact ? -0.58 : 0) - group.current.position.y) * blend;
    group.current.scale.x += (scale - group.current.scale.x) * blend;
    group.current.scale.y += (scale - group.current.scale.y) * blend;
    group.current.scale.z += (scale - group.current.scale.z) * blend;
    const p = scrollProgress.get();
    const yaw = p * Math.PI * 4.5 + Math.sin(state.clock.elapsedTime * 0.28) * 0.055;
    group.current.rotation.y += (yaw - group.current.rotation.y) * (1 - Math.exp(-delta * 4.2));
    group.current.rotation.x = Math.sin(p * Math.PI * 2) * 0.055;
    group.current.rotation.z = Math.cos(p * Math.PI * 2) * 0.022;
  });

  return <group ref={group}><primitive object={model} /></group>;
}

function ProductStage({ scrollProgress, onProgress }) {
  return (
    <div className="product-stage" aria-hidden="true">
      <Canvas dpr={[1, 1.7]} camera={{ position: [0, 0, 5.8], fov: 34 }} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}>
        <LoadingBridge onProgress={onProgress} />
        <ambientLight intensity={0.72} />
        <directionalLight position={[4, 5, 5]} intensity={3.1} color="#ffe7d7" />
        <pointLight position={[-3.4, 0.2, 2.4]} intensity={24} distance={8} color="#ff8f7e" />
        <pointLight position={[2.8, -1.7, 1.2]} intensity={18} distance={7} color="#fff0d9" />
        <pointLight position={[0, 3.2, -1.7]} intensity={14} distance={6} color="#ef5261" />
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={3.2} color="#fff1df" position={[0, 3, -4]} scale={[6, 5, 1]} />
          <Lightformer form="rect" intensity={2.2} color="#ffc1a8" position={[-4, 0, 1]} scale={[2, 5, 1]} />
          <Lightformer form="rect" intensity={1.8} color="#ffffff" position={[4, 1, 2]} scale={[2, 4, 1]} />
        </Environment>
        <Suspense fallback={null}><Bottle scrollProgress={scrollProgress} /></Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload("/parfum.glb");

export default function Home() {
  const { scrollYProgress } = useScroll();
  const reducedMotion = useReducedMotion();
  const [introVisible, setIntroVisible] = useState(true);
  const [modelReady, setModelReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const startedAt = useRef(Date.now());
  const onProgress = useCallback((progress, active) => {
    setLoadProgress(Math.round(progress));
    if (progress >= 100 && !active) setModelReady(true);
  }, []);

  useEffect(() => {
    if (!modelReady) return undefined;
    const timer = window.setTimeout(() => setIntroVisible(false), Math.max(0, 1250 - (Date.now() - startedAt.current)));
    return () => window.clearTimeout(timer);
  }, [modelReady]);

  const percent = modelReady ? 100 : Math.min(99, Math.max(3, loadProgress));
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="landing">
      <div className="ambient-orbit" aria-hidden="true" />
      <motion.div className="scroll-progress" style={{ scaleX: scrollYProgress }} />
      <ProductStage scrollProgress={scrollYProgress} onProgress={onProgress} />

      <header className="site-header">
        <a className="wordmark" href="#accueil" onClick={closeMenu} aria-label="Julia, accueil">
          <span className="wordmark-mark">J</span><span>JULIA</span><span className="wordmark-city">PARIS · 01</span>
        </a>
        <nav className={menuOpen ? "navigation is-open" : "navigation"} aria-label="Navigation principale">
          <a href="#univers" onClick={closeMenu}>L’UNIVERS</a>
          <a href="#notes" onClick={closeMenu}>LES NOTES</a>
          <a className="nav-launch" href="#lancement" onClick={closeMenu}>BIENTÔT DISPONIBLE <ArrowUpRight size={14} /></a>
        </nav>
        <button className="menu-toggle" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={menuOpen}>
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <section id="accueil" className="hero-section">
        <div className="hero-topline"><span>EXTRAIT DE PARFUM · SORTIE DANS 02 MOIS</span><span>PARIS — 48°51′N 2°21′E</span></div>
        <div className="hero-copy">
          <motion.p className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reducedMotion ? 0 : 1.05, duration: 0.8 }}>
            UNE NOUVELLE SIGNATURE OLFACTIVE
          </motion.p>
          <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reducedMotion ? 0 : 1.18, duration: 0.9, ease: [0.2, 0.75, 0.25, 1] }}>
            Le rouge<br /><em>à fleur de peau.</em>
          </motion.h1>
          <motion.p className="hero-description" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reducedMotion ? 0 : 1.32, duration: 0.8 }}>
            Julia, une présence lumineuse. Le souvenir d’un instant qui s’attarde.
          </motion.p>
          <motion.a className="text-link" href="#univers" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reducedMotion ? 0 : 1.5, duration: 0.8 }}>
            <span>ENTRER DANS L’UNIVERS</span><ArrowDownRight size={17} strokeWidth={1.4} />
          </motion.a>
        </div>
        <div className="hero-product-caption"><span className="caption-line" /><span>JULIA Nº 01</span><span>50 ML · 1.7 FL.OZ</span></div>
        <div className="hero-bottomline">
          <span className="edition-label">LA BEAUTÉ DU PREMIER GESTE</span>
          <a href="#univers" className="scroll-cue"><span>FAITES DÉFILER POUR FAIRE TOURNER</span><ArrowDown size={15} strokeWidth={1.3} /></a>
          <span className="scroll-index">01 — 03</span>
        </div>
      </section>

      <section id="univers" className="story-section section-grid">
        <div className="section-index">01 <span>— L’UNIVERS</span></div>
        <motion.div className="story-copy reveal" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.9 }}>
          <p className="eyebrow">UNE ALLURE, UNE ÉMOTION</p>
          <h2>Tout commence<br />par <em>une trace.</em></h2>
          <p className="section-body">Un éclat de lumière sur le verre. Une chaleur sur la peau. Julia capture ce moment suspendu, entre douceur et audace.</p>
          <div className="signature">J<span>·</span></div>
        </motion.div>
        <div className="story-aside"><span className="aside-rule" /><p>Un parfum imaginé comme un souvenir à venir.</p><span className="aside-detail">PARIS, À PORTER</span></div>
        <div className="section-number">01<span>/</span>03</div>
      </section>

      <section id="notes" className="notes-section section-grid">
        <div className="section-index">02 <span>— LES NOTES</span></div>
        <motion.div className="notes-copy reveal" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.9 }}>
          <p className="eyebrow">LA COMPOSITION</p>
          <h2>Un sillage<br /><em>qui vous ressemble.</em></h2>
          <p className="section-body">Une première impression vive, un cœur velouté, puis une chaleur douce qui reste tout près.</p>
          <div className="notes-list">
            <div className="note-row"><span>01</span><span>ÉCLAT</span><i>la première lumière</i></div>
            <div className="note-row"><span>02</span><span>VELOURS</span><i>la peau en mémoire</i></div>
            <div className="note-row"><span>03</span><span>CHALEUR</span><i>la dernière empreinte</i></div>
          </div>
        </motion.div>
        <div className="notes-side-mark" aria-hidden="true"><span>J</span><span>PARFUM · PARIS</span></div>
        <div className="section-number">02<span>/</span>03</div>
      </section>

      <section id="lancement" className="launch-section section-grid">
        <div className="section-index">03 <span>— LE RENDEZ-VOUS</span></div>
        <motion.div className="launch-copy reveal" initial={{ opacity: 0, y: 34 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.9 }}>
          <p className="eyebrow">À BIENTÔT, JULIA</p>
          <h2>Le début<br />d’<em>une histoire.</em></h2>
          <p className="section-body">Le nouvel extrait de parfum Julia arrive dans deux mois. Gardez-en une place dans vos souvenirs.</p>
          <a className="launch-link" href="#accueil"><span>REMONTER AU FLACON</span><ArrowRight size={17} strokeWidth={1.4} /></a>
        </motion.div>
        <div className="launch-date"><span className="date-overline">SORTIE</span><strong>02</strong><span className="date-unit">MOIS</span><span className="date-rule" /><span className="date-note">LE TEMPS DU DÉSIR</span></div>
        <div className="section-number">03<span>/</span>03</div>
      </section>

      <footer className="site-footer"><span>JULIA · PARIS</span><span>UNE NOUVELLE SIGNATURE, BIENTÔT.</span><a href="#accueil">RETOUR EN HAUT <ArrowUpRight size={14} /></a></footer>

      <AnimatePresence>
        {introVisible && (
          <motion.div className="preloader" initial={{ opacity: 1 }} exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }} aria-live="polite" aria-label="Chargement de l’expérience Julia">
            <div className="preloader-brand"><span className="wordmark-mark">J</span><span>JULIA</span></div>
            <div className="loader-center"><div className="loader-orbit"><Lottie animationData={orbit} loop autoplay /></div><p>LAISSER VENIR LE SOUVENIR</p><span className="loading-percent">{String(percent).padStart(2, "0")}<i>%</i></span></div>
            <div className="preloader-bottom"><span>PARIS · EXTRAIT DE PARFUM</span><span>01 / 01</span></div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
