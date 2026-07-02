"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Code, CreditCard, Layers, ShieldCheck, Users, Zap, CheckCircle2, MessageSquare, Phone, Link as LinkIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const container = useRef<HTMLDivElement>(null);

  // Initialize Lenis for smooth scrolling
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    });

    function raf(time: number) {
      lenis.raf(time);
      ScrollTrigger.update();
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    // Link GSAP ScrollTrigger to Lenis
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.destroy();
      gsap.ticker.remove((time) => lenis.raf(time * 1000));
    };
  }, []);

  // GSAP Animations
  useGSAP(() => {
    // Reveal animations for all elements with .gsap-reveal
    const revealElements = gsap.utils.toArray('.gsap-reveal');
    revealElements.forEach((el: any) => {
      gsap.from(el, {
        y: 50,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          toggleActions: "play none none reverse",
        }
      });
    });

    // Staggered reveal for broken loop cards
    //
    gsap.from(".broken-loop-card", {
      y: 50,
      opacity: 0,
      duration: 0.8,
      stagger: 0.2,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ".broken-loops-container",
        start: "top 80%",
      }
    });



    // Hero title color interpolation on scroll
    gsap.to(".hero-title", {
      color: "var(--color-primary)",
      scrollTrigger: {
        trigger: ".hero-section",
        start: "top top",
        end: "bottom top",
        scrub: true,
      }
    });

  }, { scope: container });

  // Hover animation handlers for buttons using GSAP
  const handleButtonMouseEnter = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    gsap.to(e.currentTarget, { scale: 1.05, duration: 0.3, ease: "power2.out" });
  };
  const handleButtonMouseLeave = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    gsap.to(e.currentTarget, { scale: 1, duration: 0.3, ease: "power2.out" });
  };

  const teamMembers = [
    { name: "Marcus Mango", role: "Head of Marketing", image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=600&auto=format&fit=crop" },
    { name: "Jane Doe", role: "Lead Engineer", image: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=600&auto=format&fit=crop" },
    { name: "Sarah Smith", role: "Product Manager", image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=600&auto=format&fit=crop" },
  ];

  return (
    <main ref={container} className="min-h-screen bg-background text-foreground overflow-hidden selection:bg-primary-soft selection:text-primary">
      
      {/* Floating Navbar */}
      <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-5xl">
        <div className="bg-white/70 backdrop-blur-md border border-border  rounded-full flex items-center justify-between px-6 py-3 transition-all">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-sm bg-primary flex items-center justify-center">
              <span className="text-white text-xs font-bold logo-font">X</span>
            </div>
            <span className="font-bold text-lg tracking-tight logo-font">Team Remainder</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-foreground/80">
            <Link href="#sub" className="hover:text-primary transition-colors">Sub Engine</Link>
            <Link href="#payplan" className="hover:text-primary transition-colors">PayPlan App</Link>
            <Link href="/docs" className="hover:text-primary transition-colors">API Reference</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/auth/login" className="text-sm font-medium hover:text-primary transition-colors hidden sm:block">
              Sign In
            </Link>
            <Link href="/dashboard" className="bg-primary hover:bg-primary-hover text-primary-foreground px-5 py-2.5 rounded-full text-sm font-semibold transition-all shadow-sm">
              Launch Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section (No Scroll Animation) */}
      <section className="hero-section pt-48 pb-32 px-6 flex flex-col items-center justify-center text-center max-w-5xl mx-auto relative min-h-screen">
        <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-1000 fill-mode-both">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-semibold mb-8 border border-primary-ring">
            <Zap size={14} />
            <span>Built for the Nomba Official Hackathon</span>
          </div>
          
          <h1 className="hero-title text-4xl md:text-6xl font-extrabold tracking-tight mb-8 leading-[1.1]">
            Eliminate Payment <br className="hidden md:block"/> Friction for Good.
          </h1>
          
          <p className="sm:text-md text-muted-foreground max-w-2xl mb-12 text-sm">
            Introducing a dual-layer payment universe: pure infrastructure for creators 
            and a beautiful interface for everyday consumers.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <Link 
              href="/dashboard" 
              className="w-full sm:w-auto bg-primary text-white px-6 py-3 rounded-full text-sm font-semibold shadow-lg flex items-center justify-center gap-2"
              onMouseEnter={handleButtonMouseEnter}
              onMouseLeave={handleButtonMouseLeave}
            >
              Launch Sub Dashboard <ArrowRight size={16} />
            </Link>
            <Link 
              href="#payplan" 
              className="w-full sm:w-auto bg-secondary text-foreground px-6 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2"
              onMouseEnter={handleButtonMouseEnter}
              onMouseLeave={handleButtonMouseLeave}
            >
              Watch PayPlan Demo
            </Link>
          </div>
        </div>
      </section>

      {/* The Problem: Two Broken Loops */}
      <section className="py-24 px-6 bg-white border-y border-border relative">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 gsap-reveal">
            <h2 className="text-3xl font-bold mb-4">The Story of Two Broken Loops</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Real-world builders and spenders are both hurting. We listened to their complaints.</p>
          </div>

          <div className="broken-loops-container grid md:grid-cols-2 gap-8">
            {/* Tunde Card */}
            <div className="broken-loop-card bg-[#fcfbf9] border-y border-r border-border rounded-r-lg p-8 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#b23a2a]"></div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-[#b23a2a]/10 flex items-center justify-center text-[#b23a2a]">
                  <Code size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">Meet Tunde</h3>
                  <p className="text-sm text-muted-foreground">Backend Engineer</p>
                </div>
              </div>
              <p className="text-foreground/80 leading-relaxed">
                Instead of shipping core features, Tunde spends his weeks manually writing code for payment retry loops, plan upgrades, and proration math. He is exhausted because his custom-built billing code still breaks whenever a card fails at midnight.
              </p>
            </div>

            {/* Funke Card */}
            <div className="broken-loop-card bg-[#fcfbf9] border-y border-r border-border rounded-r-lg p-8 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1.5 h-full bg-[#c97a0e]"></div>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-full bg-[#c97a0e]/10 flex items-center justify-center text-[#c97a0e]">
                  <Users size={20} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground">Meet Funke</h3>
                  <p className="text-sm text-muted-foreground">Busy Supervisor & Flatmate</p>
                </div>
              </div>
              <p className="text-foreground/80 leading-relaxed">
                Funke is tired of chasing people for monthly utility contributions. When she tries automated tools, her flatmates complain about rigid systems that lock them out the second a bank card blips, or apps forcing sign-ups just to pay a single bill.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Sub */}
      <section id="sub" className="py-24 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row gap-16 items-center">
            
            <div className="flex-1 gsap-reveal">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary text-xs font-bold mb-6">
                LAYER 1 • INFRASTRUCTURE
              </div>
              <h2 className="text-4xl font-bold mb-6 leading-tight">
                The Managed Billing Fabric Engineered for Developers
              </h2>
              <p className="text-md text-muted-foreground mb-8">
                Built to rescue developers like Tunde, Sub handles complex backend logic out of the box so software teams can launch recurring subscription products in minutes.
              </p>
              
              <ul className="space-y-6 mb-10">
                <li className="flex items-start gap-3">
                  <div className="mt-1 text-primary"><CheckCircle2 size={20} /></div>
                  <div>
                    <strong className="block text-foreground">Custom Billing Engines</strong>
                    <span className="text-muted-foreground text-sm">Deploy flexible pricing models instantly across daily, weekly, monthly, annual, or custom cycle configurations.</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 text-primary"><CheckCircle2 size={20} /></div>
                  <div>
                    <strong className="block text-foreground">Automated Proration Mathematics</strong>
                    <span className="text-muted-foreground text-sm">Instantly computes fractional financial changes for mid-cycle plan upgrades or downgrades without custom scripts.</span>
                  </div>
                </li>
              </ul>
            </div>

            <div className="flex-1 w-full gsap-reveal">
              <div className="bg-primary text-white p-8 rounded-sm shadow-2xl relative overflow-hidden transform transition-transform hover:scale-[1.02] duration-500">
                {/* Grid Pattern */}
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-accent mb-6">
                    <ShieldCheck size={24} />
                    <span className="font-bold text-sm tracking-wider uppercase">Securing Technical Rigour</span>
                  </div>
                  <h3 className="text-2xl font-bold mb-4">Mastering the Unhappy Path</h3>
                  <p className="text-white/80 mb-6 text-sm leading-relaxed">
                    Sub conquers absolute data isolation and smart dunning retry loops. When a card fails completely, Sub automatically spins up a temporary Nomba Virtual Account.
                  </p>
                  
                  {/* Glassy Mock UI Element */}
                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 space-y-3 shadow-inner">
                    <div className="flex justify-between items-center text-xs text-white/70 border-b border-white/10 pb-2">
                      <span>Webhook Log</span>
                      <span className="bg-accent text-accent-foreground px-2 py-0.5 rounded-full">200 OK</span>
                    </div>
                    <code className="text-xs font-mono text-primary-soft block">
                      {`{
  "event": "invoice.payment_failed",
  "action": "dunning.retry_scheduled"
}`}
                    </code>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Section 2: PayPlan */}
      <section id="payplan" className="py-24 px-6 bg-white border-y border-border relative">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col-reverse lg:flex-row gap-16 items-center">
            
            <div className="flex-1 w-full gsap-reveal">
              <div className="bg-foreground text-white p-8 rounded-sm shadow-2xl relative overflow-hidden transform transition-transform hover:scale-[1.02] duration-500">
                <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                
                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-accent mb-6">
                    <Layers size={24} />
                    <span className="font-bold text-sm tracking-wider uppercase">Merchant #1 Showcase</span>
                  </div>
                  <h3 className="text-2xl font-bold mb-4">Proving Infrastructure</h3>
                  <p className="text-white/80 mb-6 text-sm leading-relaxed">
                    PayPlan serves as our flagship live client. Watch PayPlan's dashboard change states in real-time, mapping consumer actions directly to our infrastructure's underlying states.
                  </p>
                  
                  {/* Glassy Mock UI Element */}
                  <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-4 mt-6">
                    <div className="flex items-start gap-3 bg-white/10 p-3 rounded-xl mb-2 border-l-2 border-accent">
                      <MessageSquare size={16} className="text-accent mt-0.5" />
                      <div>
                        <p className="text-xs text-white/90">"Hey, here is the link for this month's rent contribution."</p>
                        <p className="text-[10px] text-white/50 mt-1">Pay via Card or Nomba Virtual Account</p>
                      </div>
                    </div>
                  </div>
                  
                  <button className="mt-8 bg-accent text-accent-foreground px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-accent/90 transition-colors w-full flex items-center justify-center gap-2" onMouseEnter={handleButtonMouseEnter} onMouseLeave={handleButtonMouseLeave}>
                    Launch Interactive Demo <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 gsap-reveal">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-soft text-accent-foreground text-xs font-bold mb-6">
                LAYER 2 • CONSUMER APP
              </div>
              <h2 className="text-4xl font-bold mb-6 leading-tight">
                Seamless Recurring Payments Built for Consumers
              </h2>
              <p className="text-lg text-muted-foreground mb-8">
                Built to rescue organizers like Funke, PayPlan automates peer-to-peer split bills, family allowances, and group contributions.
              </p>
              
              <ul className="space-y-6">
                <li className="flex items-start gap-3">
                  <div className="mt-1 text-accent"><CheckCircle2 size={20} /></div>
                  <div>
                    <strong className="block text-foreground">Frictionless Viral Links</strong>
                    <span className="text-muted-foreground text-sm">Senders don't need a profile. Guests click a secure link, input details, and onboard smoothly during checkout.</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 text-accent"><CheckCircle2 size={20} /></div>
                  <div>
                    <strong className="block text-foreground">Group Split-Billing</strong>
                    <span className="text-muted-foreground text-sm">Create shared payment pools and let the system mathematically split and collect shares automatically.</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="mt-1 text-accent"><CheckCircle2 size={20} /></div>
                  <div>
                    <strong className="block text-foreground">Self-Healing Error Displays</strong>
                    <span className="text-muted-foreground text-sm">If a linked card fails, the UI skips scary errors and reveals a temporary bank transfer NUBAN to settle easily.</span>
                  </div>
                </li>
              </ul>
            </div>

          </div>
        </div>
      </section>

      {/* Team Members Section */}
      <section className="py-24 px-6 bg-secondary/30 border-y border-border relative">
        <div className="max-w-6xl mx-auto team-container">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-4">Meet the Team</h2>
            <p className="text-muted-foreground">The brilliant minds behind the dual-layer payment universe.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {teamMembers.map((member, idx) => (
              <div 
                key={idx} 
                className="team-member-card group relative h-[350px] w-full rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer"
              >
                {/* Background Image */}
                <Image 
                  src={member.image} 
                  alt={member.name}
                  fill
                  className="object-cover object-center group-hover:scale-110 transition-transform duration-700 ease-in-out"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                
                {/* Floating Info Pill */}
                <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-lg flex justify-between items-center transform translate-y-2 group-hover:translate-y-0 transition-all duration-500">
                  <div>
                    <h3 className="font-bold text-foreground text-sm">{member.name}</h3>
                    <p className="text-xs text-muted-foreground">{member.role}</p>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center text-foreground hover:bg-primary hover:text-white transition-colors">
                    <LinkIcon size={16} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tech Stack */}
      <section className="py-24 px-6 relative overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 gsap-reveal">
            <h2 className="text-3xl font-bold mb-4">Built with Precision</h2>
            <p className="text-muted-foreground">The architecture behind Team Remainder.</p>
          </div>

          <div className="max-w-4xl mx-auto border border-border bg-white rounded-2xl p-8  gsap-reveal">
            <h3 className="text-xl font-bold mb-6 flex items-center justify-center gap-2">
              <Code size={20} className="text-primary"/> Tech Stack
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-background border border-border p-4 rounded-xl text-center hover:border-primary transition-colors cursor-default">
                <div className="font-bold text-foreground">Nomba APIs</div>
                <div className="text-xs text-muted-foreground">Core Payment Infra</div>
              </div>
              <div className="bg-background border border-border p-4 rounded-xl text-center hover:border-primary transition-colors cursor-default">
                <div className="font-bold text-foreground">Next.js 15</div>
                <div className="text-xs text-muted-foreground">React Framework</div>
              </div>
              <div className="bg-background border border-border p-4 rounded-xl text-center hover:border-primary transition-colors cursor-default">
                <div className="font-bold text-foreground">GSAP</div>
                <div className="text-xs text-muted-foreground">Animations Engine</div>
              </div>
              <div className="bg-background border border-border p-4 rounded-xl text-center hover:border-primary transition-colors cursor-default">
                <div className="font-bold text-foreground">PostgreSQL</div>
                <div className="text-xs text-muted-foreground">Database</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="bg-background pt-24 pb-12 px-6 gsap-reveal">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-8 text-foreground">Ready to eliminate payment friction?</h2>
          <div className="flex justify-center gap-4">
            <Link 
              href="/dashboard" 
              className="w-full sm:w-auto bg-primary text-white px-8 py-4 rounded-full text-sm font-semibold shadow-xl flex items-center justify-center"
              onMouseEnter={handleButtonMouseEnter}
              onMouseLeave={handleButtonMouseLeave}
            >
              Launch Sub Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background text-foreground py-16 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto">
          {/* Main Footer Content */}
          <div className="flex flex-col md:flex-row justify-between gap-12 mb-16">
            {/* Logo & Tagline */}
            <div className="md:w-1/3">
              <div className="flex items-center gap-2 mb-6">
                <div className="w-6 h-6 rounded-sm bg-primary flex items-center justify-center">
                  <span className="text-white text-xs font-bold logo-font">X</span>
                </div>
                <span className="font-bold text-xl tracking-tight logo-font text-foreground">Team Remainder</span>
              </div>
              <p className="text-muted-foreground text-sm">
                Dual-layer payment universe. <br /> Built for creators and consumers.
              </p>
            </div>

            {/* Links Columns */}
            <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-4">Product</h4>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li><Link href="#sub" className="hover:text-primary transition-colors">Sub Engine</Link></li>
                  <li><Link href="#payplan" className="hover:text-primary transition-colors">PayPlan App</Link></li>
                  <li><Link href="/dashboard" className="hover:text-primary transition-colors">See a demo</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-4">Developers</h4>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li><Link href="/docs" className="hover:text-primary transition-colors">API Reference</Link></li>
                  <li><Link href="/architecture" className="hover:text-primary transition-colors">Architecture</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-4">Company</h4>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li><Link href="/about" className="hover:text-primary transition-colors">About Us</Link></li>
                  <li><Link href="/hackathon" className="hover:text-primary transition-colors">Nomba Hackathon</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-4">Legal</h4>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li><Link href="/privacy" className="hover:text-primary transition-colors">Privacy</Link></li>
                  <li><Link href="/terms" className="hover:text-primary transition-colors">Terms</Link></li>
                  <li><Link href="/data" className="hover:text-primary transition-colors">Data rules</Link></li>
                </ul>
              </div>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground pt-8 border-t border-border">
            <p>© 2026 Team Remainder — payment identity infrastructure.</p>
            <p>Built on Nomba APIs × Next.js · Secure by design.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
