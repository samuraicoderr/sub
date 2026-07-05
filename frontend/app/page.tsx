"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Code, Layers, ShieldCheck, Users, Zap, CheckCircle2, Server, Braces, Terminal, RefreshCw, Database } from "lucide-react";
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
    // Scroll animations temporarily disabled per user request
    /*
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
    */
  }, { scope: container });

  return (
    <main ref={container} className="min-h-screen bg-background text-foreground overflow-hidden selection:bg-primary-soft selection:text-primary font-sans">
      
      {/* 1. Announcement Banner */}
      <div className="fixed top-0 left-0 w-full z-50 bg-white border-b border-border py-2 px-4 flex items-center justify-between md:justify-center min-h-[3.5rem] gap-2 md:gap-6">
        <div className="flex flex-row items-center gap-2 sm:gap-3 justify-start">
          <span className="text-[10px] font-bold text-green-700 bg-green-50 border border-green-300 px-2 py-0.5 rounded-sm tracking-wider uppercase flex-shrink-0">Update</span>
          <span className="text-slate-700 font-medium text-xs sm:text-sm leading-tight">
            <span className="hidden sm:inline">Don't miss out! Automate split bills and family allowances with PayPlan.</span>
            <span className="sm:hidden">Automate split bills with PayPlan.</span>
          </span>
        </div>
        <div className="flex-shrink-0 flex justify-end">
          <Link href="#payplan" className="bg-[#c5f045] hover:bg-[#b0d938] text-slate-900 px-4 sm:px-5 py-1.5 rounded-full text-xs sm:text-sm font-bold border border-[#b0d938] transition-colors whitespace-nowrap">
            Try Now
          </Link>
        </div>
      </div>

      {/* Floating Navbar */}
      <nav className="fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-5xl">
        <div className="bg-white/80 backdrop-blur-lg border border-border rounded-full flex items-center justify-between px-6 py-3 transition-all">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-sm bg-[#c5f045] flex items-center justify-center">
              <span className="text-slate-900 text-sm font-black logo-font">S</span>
            </div>
            <span className="font-bold text-base tracking-tight logo-font text-slate-900">Sub</span>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <Link href="/docs" className="hover:text-slate-900 transition-colors">API Reference</Link>
            <Link href="#payplan" className="hover:text-slate-900 transition-colors">PayPlan App</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="bg-[#c5f045] hover:bg-[#b0d938] text-slate-900 px-5 py-2.5 rounded-full text-sm font-bold border border-[#b0d938] transition-all">
              Launch Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section (Bento Grid) */}
      <section className="pt-40 pb-20 px-6 bg-[#f8f7f5] min-h-[95vh] flex flex-col justify-center border-b border-border">
        <div className="max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          
          {/* Left Content */}
          <div className="flex flex-col items-start text-left max-w-xl gsap-reveal">
            <h1 className="text-5xl md:text-[4rem] font-bold tracking-tight text-slate-900 leading-[1.05] mb-6">
              You don't have to build <br className="hidden md:block"/> 
              <span className="italic font-normal text-slate-700">billing from scratch</span>
            </h1>
            
            <p className="text-base text-slate-500 mb-10 leading-relaxed font-medium">
              Seamlessly integrating robust subscription APIs to empower your engineering team and elevate your recurring revenue experience to new heights.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto mb-12">
              <Link 
                href="/dashboard" 
                className="w-full sm:w-auto bg-[#c5f045] hover:bg-[#b0d938] text-slate-900 px-8 py-4 rounded-full font-bold border border-[#b0d938] transition-colors text-center text-sm"
              >
                Start Building Free
              </Link>
              <Link 
                href="/docs" 
                className="w-full sm:w-auto bg-transparent hover:bg-white text-slate-900 px-8 py-4 rounded-full font-bold border border-slate-300 transition-colors flex items-center justify-center gap-2 text-sm"
              >
                Explore API <ArrowRight size={16}/>
              </Link>
            </div>
            
            <div className="flex items-center gap-4 w-full mt-4">
              <div className="flex -space-x-3">
                <div className="w-10 h-10 rounded-full border-2 border-[#f8f7f5] bg-blue-100 flex-shrink-0">
                   <img src="https://i.pravatar.cc/100?img=33" className="w-full h-full rounded-full object-cover" alt="User"/>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-[#f8f7f5] bg-green-100 flex-shrink-0">
                   <img src="https://i.pravatar.cc/100?img=47" className="w-full h-full rounded-full object-cover" alt="User"/>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-[#f8f7f5] bg-purple-100 flex-shrink-0">
                   <img src="https://i.pravatar.cc/100?img=12" className="w-full h-full rounded-full object-cover" alt="User"/>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-[#f8f7f5] bg-slate-900 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                  8+
                </div>
              </div>
              <div className="text-sm">
                <p className="font-bold text-slate-900 text-sm">5 Star Developer Rated</p>
                <div className="flex items-center text-yellow-400 text-sm mt-1">
                  ★ ★ ★ ★ ★ <span className="text-slate-500 ml-2 font-medium">4.8/5.0</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right Bento Box */}
          <div className="grid grid-cols-2 grid-rows-3 gap-4 h-[600px] gsap-reveal">
            
            {/* Top Left: Small card */}
            <div className="bg-[#f1efe9] rounded-lg border border-slate-300 p-6 flex flex-col justify-between">
              <h3 className="text-3xl font-bold text-slate-900">4</h3>
              <p className="text-sm font-medium text-slate-600">Core API calls to get started</p>
            </div>
            
            {/* Top Right: Dark card */}
            <div className="bg-[#111111] rounded-lg border border-slate-800 p-6 text-white flex flex-col justify-between">
              <div>
                <p className="text-sm text-slate-400 font-medium mb-1">Current MRR</p>
                <h3 className="text-2xl font-bold">$7,324.12</h3>
              </div>
              <div className="flex justify-between items-end">
                <div className="text-sm text-slate-400 font-mono">cus_98x... •••• 4242</div>
                <div className="w-8 h-8 rounded-sm bg-[#c5f045] flex items-center justify-center">
                  <span className="text-slate-900 text-sm font-black logo-font">S</span>
                </div>
              </div>
            </div>
            
            {/* Bottom Left: Image Card (span 2 rows) */}
            <div className="row-span-2 rounded-lg border border-slate-300 overflow-hidden relative">
              <Image src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop" layout="fill" objectFit="cover" alt="Team building" />
              <div className="absolute inset-0 bg-black/10"></div>
            </div>
            
            {/* Middle Right: Analytics Card */}
            <div className="bg-[#f1efe9] rounded-lg border border-slate-300 p-6 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-1 text-sm font-bold bg-white px-2 py-1 rounded-sm text-slate-700 border border-slate-200">
                  <span className="text-green-500">▲</span> 99.9%
                </div>
                <div className="w-8 h-8 rounded-sm bg-slate-900 text-white flex items-center justify-center">
                  <Zap size={14}/>
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-500 font-medium mb-1">Uptime SLA</p>
                <h3 className="text-xl font-bold text-slate-900">Bulletproof</h3>
              </div>
            </div>
            
            {/* Bottom Right: Green Card */}
            <div className="bg-[#c5f045] rounded-lg border border-[#a8cf38] p-6 flex flex-col justify-between relative overflow-hidden">
              <div className="absolute -right-6 -bottom-6 opacity-10">
                <Braces size={140} />
              </div>
              <h3 className="text-3xl font-bold text-slate-900 relative z-10">2M+</h3>
              <p className="text-sm font-medium text-slate-800 relative z-10">Satisfied Global Webhooks</p>
            </div>
            
          </div>
        </div>
      </section>

      {/* 3. Trusted By Section */}
      <section className="py-24 px-6 bg-white border-b border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-12 md:gap-16 gsap-reveal">
          <div className="md:w-1/4 md:border-r border-slate-200 md:pr-12 text-center md:text-left">
            <h2 className="text-xl font-bold text-slate-900 leading-tight">
              Trusted by our customers & partners
            </h2>
          </div>
          <div className="md:w-3/4 grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 opacity-60 grayscale hover:grayscale-0 transition-all duration-700">
            {/* Mock Logos */}
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Layers size={20} className="text-blue-500"/> Google</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Zap size={20} className="text-slate-800"/> prismic</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><ShieldCheck size={20} className="text-teal-500"/> netlify</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Users size={20} className="text-orange-500"/> Lattice</div>
            
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Database size={20} className="text-purple-500"/> attio</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Server size={20} className="text-blue-400"/> Clearbit</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Code size={20} className="text-red-500"/> hotjar</div>
            <div className="flex items-center gap-2 font-bold text-sm text-slate-700 justify-center whitespace-nowrap"><Terminal size={20} className="text-indigo-500"/> draftbit</div>
          </div>
        </div>
      </section>

      {/* 4. The Problem (Flowchart Style) */}
      <section className="py-32 px-6 bg-[#faf9f6] relative overflow-hidden border-b border-slate-200">
        <div className="max-w-6xl mx-auto gsap-reveal">
          <div className="text-center mb-16 max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-slate-900">Building subscriptions is a messy workflow</h2>
            <p className="text-base text-slate-500 font-medium">You think you just need a payment gateway. But every edge case spawns a new engineering task.</p>
          </div>

          <div className="relative bg-white rounded-lg p-8 md:p-16 border border-slate-200 overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/gridme.png')] opacity-[0.15]"></div>
            
            {/* Flowchart Container */}
            <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-0 min-h-[300px]">
              
              {/* Start Node */}
              <div className="bg-slate-900 text-white p-6 rounded-lg border border-slate-800 w-56 z-20 text-center flex flex-col items-center">
                <Code className="mb-3" size={24}/>
                <h3 className="font-bold text-base">Integrate Gateway</h3>
                <p className="text-sm text-slate-400 mt-1 font-medium">One-time payments work</p>
              </div>

              {/* Connecting dashed line */}
              <div className="hidden md:block flex-1 h-0 border-t-2 border-dashed border-slate-300 relative">
                <ArrowRight size={24} className="absolute -top-3 right-4 text-slate-400"/>
              </div>
              <div className="md:hidden h-12 border-l-2 border-dashed border-slate-300 relative"></div>

              {/* Messy Middle Nodes */}
              <div className="relative w-full md:w-auto z-20">
                <div className="border border-dashed border-slate-300 rounded-lg p-6 bg-slate-50">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-white border border-slate-200 p-4 rounded-sm text-center flex flex-col items-center text-sm font-bold text-slate-700">
                      <RefreshCw className="text-slate-400 mb-2" size={20}/> Proration Logic
                    </div>
                    <div className="bg-white border border-slate-200 p-4 rounded-sm text-center flex flex-col items-center text-sm font-bold text-slate-700">
                      <ShieldCheck className="text-slate-400 mb-2" size={20}/> Card Failures
                    </div>
                    <div className="bg-white border border-slate-200 p-4 rounded-sm text-center flex flex-col items-center text-sm font-bold text-slate-700">
                      <Users className="text-slate-400 mb-2" size={20}/> Plan Upgrades
                    </div>
                    <div className="bg-white border border-slate-200 p-4 rounded-sm text-center flex flex-col items-center text-sm font-bold text-slate-700">
                      <Zap className="text-slate-400 mb-2" size={20}/> Webhook Retries
                    </div>
                  </div>
                </div>
                {/* Lines branching out */}
                <svg className="absolute -right-8 top-1/2 -translate-y-1/2 w-12 h-32 hidden md:block" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M0,64 L24,64 L24,16 L48,16" className="text-slate-300" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M0,64 L24,64 L24,112 L48,112" className="text-slate-300" />
                </svg>
              </div>

              <div className="md:hidden h-12 border-l-2 border-dashed border-slate-300 relative"></div>

              {/* End State */}
              <div className="flex flex-col gap-4 ml-0 md:ml-12 z-20">
                <div className="bg-red-50 text-slate-900 p-6 rounded-lg border border-red-200 w-56 text-center flex flex-col items-center">
                  <Terminal className="mb-3 text-red-500" size={24}/>
                  <h3 className="font-bold text-base">Billing System</h3>
                  <p className="text-sm text-slate-500 mt-1 font-medium">You built this instead of your core product.</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* 5. The Solution (Node/Hub Design) */}
      <section className="py-32 px-6 bg-[#09090b] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto gsap-reveal relative z-10">
          <div className="text-center mb-16 md:mb-24">
            <h2 className="text-3xl md:text-5xl font-bold mb-6 text-slate-100">Stop problems before they start</h2>
            <p className="text-base text-slate-400 max-w-2xl mx-auto font-medium">
              Sub aims to proactively manage and mitigate billing challenges, ensuring that your subscriptions remain reliable and secure.
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-12 md:gap-4 relative min-h-[400px]">
            
            {/* Left Problems (Red) */}
            <div className="flex flex-col gap-4 w-full md:w-72 z-20">
              <div className="flex items-center gap-3 bg-[#181113] border border-red-900/50 p-4 rounded-lg text-red-200 text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-red-900/80 flex items-center justify-center text-[10px] text-red-100 flex-shrink-0">!</div> System Downtime
              </div>
              <div className="flex items-center gap-3 bg-[#181113] border border-red-900/50 p-4 rounded-lg text-red-200 text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-red-900/80 flex items-center justify-center text-[10px] text-red-100 flex-shrink-0">!</div> Inefficient Processes
              </div>
              <div className="flex items-center gap-3 bg-[#181113] border border-red-900/50 p-4 rounded-lg text-red-200 text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-red-900/80 flex items-center justify-center text-[10px] text-red-100 flex-shrink-0">!</div> Frequent Outages
              </div>
              <div className="flex items-center gap-3 bg-[#181113] border border-red-900/50 p-4 rounded-lg text-red-200 text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-red-900/80 flex items-center justify-center text-[10px] text-red-100 flex-shrink-0">!</div> Compliance Issues
              </div>
            </div>

            {/* Connecting Lines (Left) - Using SVG for curved lines */}
            <div className="hidden md:block absolute left-[16rem] right-1/2 top-0 bottom-0 pointer-events-none">
               <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                 <path d="M0,21 C50,21 50,50 100,50" fill="none" stroke="#450a0a" strokeWidth="2" />
                 <path d="M0,40 C50,40 50,50 100,50" fill="none" stroke="#450a0a" strokeWidth="2" />
                 <path d="M0,60 C50,60 50,50 100,50" fill="none" stroke="#450a0a" strokeWidth="2" />
                 <path d="M0,79 C50,79 50,50 100,50" fill="none" stroke="#450a0a" strokeWidth="2" />
               </svg>
            </div>

            {/* Center Hub */}
            <div className="z-20 relative flex items-center justify-center w-64 h-64 mx-auto my-8 md:my-0">
              {/* Hexagon Background Glow */}
              <div className="absolute inset-0 bg-[#c5f045]/10 blur-3xl rounded-full"></div>
              {/* Central Hexagon/Cube representation */}
              <div className="relative w-48 h-56 flex items-center justify-center">
                 <div className="absolute inset-0 border border-[#c5f045]/40 bg-[#0d1203] transform rotate-45 rounded-lg backdrop-blur-sm"></div>
                 <div className="relative z-10 grid grid-cols-3 gap-1 p-2 transform -rotate-12 hover:rotate-0 transition-transform duration-700">
                    {/* Tiny decorative cubes */}
                    {[...Array(9)].map((_, i) => (
                      <div key={i} className={`w-8 h-8 rounded-sm ${i === 4 ? 'bg-[#c5f045]' : 'bg-slate-700/50'}`}></div>
                    ))}
                 </div>
              </div>
            </div>

            {/* Connecting Lines (Right) - SVG */}
            <div className="hidden md:block absolute left-1/2 right-[16rem] top-0 bottom-0 pointer-events-none">
               <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                 <path d="M0,50 C50,50 50,28 100,28" fill="none" stroke="#5c7a10" strokeWidth="2" />
                 <path d="M0,50 C50,50 50,50 100,50" fill="none" stroke="#5c7a10" strokeWidth="2" />
                 <path d="M0,50 C50,50 50,72 100,72" fill="none" stroke="#5c7a10" strokeWidth="2" />
               </svg>
            </div>

            {/* Right Solutions (Brand Color) */}
            <div className="flex flex-col gap-6 w-full md:w-72 z-20">
              <div className="flex items-center gap-3 bg-[#111604] border border-[#c5f045]/30 p-4 rounded-lg text-[#e2f79f] text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-[#c5f045] flex items-center justify-center text-[10px] text-[#09090b] font-bold flex-shrink-0">✓</div> 99.9% Uptime
              </div>
              <div className="flex items-center gap-3 bg-[#111604] border border-[#c5f045]/30 p-4 rounded-lg text-[#e2f79f] text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-[#c5f045] flex items-center justify-center text-[10px] text-[#09090b] font-bold flex-shrink-0">✓</div> Scalable system
              </div>
              <div className="flex items-center gap-3 bg-[#111604] border border-[#c5f045]/30 p-4 rounded-lg text-[#e2f79f] text-sm font-medium">
                <div className="w-5 h-5 rounded-sm bg-[#c5f045] flex items-center justify-center text-[10px] text-[#09090b] font-bold flex-shrink-0">✓</div> Continuous analytics
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* PayPlan Showcase */}
      <section id="payplan" className="py-32 px-6 bg-[#f8f7f5] border-y border-border">
        <div className="max-w-6xl mx-auto text-center gsap-reveal">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm bg-white text-slate-800 text-sm font-bold mb-8 tracking-widest border border-slate-200">
            BUILT ON SUB
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-slate-900">Meet PayPlan</h2>
          <p className="text-base text-slate-500 max-w-2xl mx-auto mb-16 leading-relaxed font-medium">
            Automate split bills, family allowances and group contributions. No awkward reminders. Money moves automatically.
          </p>
          
          <div className="relative max-w-5xl mx-auto rounded-lg overflow-hidden border border-slate-200 group cursor-pointer">
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors z-10"></div>
            <Image 
              src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=1200&auto=format&fit=crop" 
              alt="PayPlan Interface" 
              width={1200} 
              height={600} 
              className="w-full object-cover transform group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-8 md:p-12 text-left z-20">
              <div className="transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                <h3 className="text-2xl font-bold text-white mb-4">Consumer app, developer infra.</h3>
                <p className="text-white/80 text-base max-w-2xl mb-8 leading-relaxed font-medium">PayPlan uses Sub's underlying API to manage complex multi-party recurring billing without building any core billing logic itself.</p>
                <div>
                  <Link href="#" className="bg-white hover:bg-[#c5f045] text-slate-900 px-8 py-3.5 rounded-full text-sm font-bold inline-flex items-center gap-2 border border-white transition-colors">Learn More <ArrowRight size={16}/></Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA & Footer */}
      <section className="pt-32 pb-12 px-6 bg-white border-t border-border text-center">
        <div className="max-w-4xl mx-auto mb-32 gsap-reveal">
          <h2 className="text-3xl md:text-5xl font-bold mb-8 leading-tight text-slate-900">Why waste time building a subscription infrastructure for your product when you can just plug into Sub?</h2>
          <p className="text-base text-slate-500 mb-12 font-medium">Start today. Ship sooner. Scale confidently.</p>
          <Link href="/dashboard" className="bg-[#c5f045] hover:bg-[#b0d938] text-slate-900 px-10 py-4 rounded-full font-bold border border-[#b0d938] transition-all text-sm inline-block">Launch Dashboard</Link>
        </div>

        <div className="max-w-6xl mx-auto border-t border-slate-200 pt-12 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-sm bg-[#c5f045] flex items-center justify-center border border-[#a8cf38]">
              <span className="text-slate-900 text-sm font-black logo-font">S</span>
            </div>
            <span className="font-bold text-base tracking-tight logo-font text-slate-900">Sub</span>
          </div>
          
          <div className="flex gap-8 text-sm text-slate-600 font-semibold">
            <Link href="#" className="hover:text-slate-900 transition-colors">Product</Link>
            <Link href="/docs" className="hover:text-slate-900 transition-colors">Developers</Link>
            <Link href="#" className="hover:text-slate-900 transition-colors">Resources</Link>
            <Link href="#" className="hover:text-slate-900 transition-colors">Company</Link>
          </div>
          
          <div className="text-sm text-slate-500 text-right font-medium">
            <p className="mb-1">Built by Team X.</p>
            <p>Powered by Nomba APIs.</p>
          </div>
        </div>
      </section>

    </main>
  );
}
