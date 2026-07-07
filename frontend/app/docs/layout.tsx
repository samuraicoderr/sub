"use client";

import React, { useState, useEffect } from"react";
import Link from"next/link";
import { usePathname, useRouter } from"next/navigation";
import { Search, Menu, X, Sun, Moon, ChevronRight } from"lucide-react";
import { useTheme } from"next-themes";

// Desktop Theme Toggle Component
function ThemeToggle() {
 const { theme, setTheme, systemTheme } = useTheme();
 const [mounted, setMounted] = useState(false);
 useEffect(() => setMounted(true), []);
 
 if (!mounted) return <div className="hidden md:block w-5 h-5"></div>;
 
 const currentTheme = theme === 'system' ? systemTheme : theme;
 
 return (
 <button 
 onClick={() => setTheme(currentTheme === 'dark' ? 'light' : 'dark')}
 className="hidden md:block text-slate-500 hover:text-slate-900 dark:text-slate-100 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
 >
 {currentTheme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
 </button>
 );
}

// Mobile Theme Toggle Component
function MobileThemeToggle() {
 const { theme, setTheme, systemTheme } = useTheme();
 const [mounted, setMounted] = useState(false);
 useEffect(() => setMounted(true), []);
 
 if (!mounted) return <div className="w-8 h-8"></div>;
 
 const currentTheme = theme === 'system' ? systemTheme : theme;
 
 return (
 <button 
 onClick={() => setTheme(currentTheme === 'dark' ? 'light' : 'dark')}
 className="text-slate-500 dark:text-slate-400 p-2 border border-slate-200 dark:border-slate-700 dark:border-slate-800 rounded-full shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-800 transition-colors"
 >
 {currentTheme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
 </button>
 );
}

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
 const pathname = usePathname();
 const router = useRouter();
 const isApiRef = pathname ==="/docs/api-reference";
 const [searchQuery, setSearchQuery] = useState("");

 const handleSearch = (e: React.FormEvent) => {
 e.preventDefault();
 if (searchQuery.trim()) {
 router.push(`/docs/api-reference?q=${encodeURIComponent(searchQuery)}`);
 } else {
 router.push(`/docs/api-reference`);
 }
 };

 const apiTags = [
"Audit Logs","Coupons","Customers","Dunning Attempts", 
"Entitlements","Invoices","Payments","Plans", 
"Subscriptions","Webhooks"
 ];

 const renderSidebarLinks = () => {
 if (isApiRef) {
 return (
 <div>
 <h4 className="font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 mb-3 text-sm">Endpoints</h4>
 <ul className="flex flex-col gap-1">
 {apiTags.map(tag => {
 const hash = tag.toLowerCase().replace(/\s+/g, '-');
 return (
 <li key={tag}>
 <Link 
 href={`/docs/api-reference#${hash}`}
 onClick={() => setMobileMenuOpen(false)} 
 className="block px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-900 rounded-md transition-colors"
 >
 {tag}
 </Link>
 </li>
 );
 })}
 </ul>
 </div>
 );
 }

 return (
 <>
 <div>
 <h4 className="font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 mb-3 text-sm">Get Started</h4>
 <ul className="flex flex-col gap-1">
 <li>
 <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className={`block px-3 py-2 text-sm ${!isApiRef ? 'font-semibold text-slate-900 dark:text-slate-100 dark:text-[#c5f045] bg-[#c5f045]/20 dark:bg-[#c5f045]/10' : 'font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-900'} rounded-md transition-colors`}>
 Introduction
 </Link>
 </li>
 <li>
 <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-900 rounded-md transition-colors">
 Authentication
 </Link>
 </li>
 <li>
 <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-50 hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-900 rounded-md transition-colors">
 Errors
 </Link>
 </li>
 </ul>
 </div>
 </>
 );
 };

 return (
 <div className="min-h-screen bg-white dark:bg-slate-900 dark:bg-[#0a0a0a] text-slate-900 dark:text-slate-100 dark:text-slate-50 font-sans selection:bg-[#c5f045]/30">
 {/* Top Navbar */}
 <header className="sticky top-0 z-50 bg-white dark:bg-slate-900/80 dark:bg-[#0a0a0a]/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 dark:border-slate-800">
 <div className="max-w-[90rem] mx-auto">
 {/* Top Row */}
 <div className="flex items-center justify-between h-16 px-4 md:px-8">
 <div className="flex items-center gap-4">
 <Link href="/" className="flex items-center gap-2">
 <div className="w-6 h-6 rounded-sm bg-[#c5f045] dark:bg-[#c5f045]/80 flex items-center justify-center">
 <span className="text-slate-900 text-xs font-black logo-font">S</span>
 </div>
 <span className="font-bold text-lg tracking-tight logo-font text-slate-900 dark:text-slate-100 dark:text-slate-50">Sub.</span>
 </Link>
 </div>

 <div className="hidden md:flex flex-1 max-w-xl mx-8">
 <form onSubmit={handleSearch} className="relative w-full">
 <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
 <Search size={16} className="text-slate-400 dark:text-slate-500 dark:text-slate-400" />
 </div>
 <input 
 type="text" 
 value={searchQuery}
 onChange={(e) => setSearchQuery(e.target.value)}
 placeholder="Search..." 
 className="block w-full pl-10 pr-16 py-2 border border-slate-200 dark:border-slate-700 dark:border-slate-800 rounded-full leading-5 bg-slate-50 dark:bg-slate-800 dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:bg-slate-900 dark:focus:bg-slate-950 focus:ring-2 focus:ring-[#c5f045]/50 focus:border-[#c5f045] sm:text-sm transition-all dark:text-slate-100"
 />
 </form>
 </div>

 <div className="flex items-center gap-4 text-slate-500 dark:text-slate-400">
  <button 
   className="md:hidden hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-100"
   onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
  >
  <Search size={20} />
  </button>
 <ThemeToggle />
 <button 
 className="md:hidden hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-100 ml-1"
 onClick={() => setMobileMenuOpen(true)}
 >
 <Menu size={20} />
 </button>
 <Link 
 href="/dashboard" 
 className="hidden md:inline-flex bg-[#c5f045] dark:bg-[#c5f045]/80 hover:bg-[#b0d938] dark:hover:bg-[#c5f045]/60 text-slate-900 border border-[#b0d938] dark:border-transparent px-4 py-1.5 rounded-full text-sm font-bold transition-colors"
 >
 Dashboard <ChevronRight size={16} className="ml-1 mt-0.5" />
 </Link>
 </div>
 </div>

 {/* Mobile Search Bar */}
 {mobileSearchOpen && (
   <div className="md:hidden px-4 pb-4 pt-2">
     <form onSubmit={handleSearch} className="relative w-full">
       <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
         <Search size={16} className="text-slate-400 dark:text-slate-500" />
       </div>
       <input 
         type="text" 
         value={searchQuery}
         onChange={(e) => setSearchQuery(e.target.value)}
         placeholder="Search..." 
         className="block w-full pl-10 pr-4 py-2 border border-slate-200 dark:border-slate-800 rounded-full leading-5 bg-slate-50 dark:bg-slate-900 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-950 focus:ring-2 focus:ring-[#c5f045]/50 focus:border-[#c5f045] text-sm transition-all dark:text-slate-100"
         autoFocus
       />
     </form>
   </div>
 )}

 {/* Bottom Row: Tabs */}
 <div className="hidden md:flex items-center px-4 md:px-8 gap-8 border-t border-slate-100 dark:border-slate-800">
 <Link 
 href="/docs" 
 className={`text-sm py-3 transition-colors ${!isApiRef ? 'font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 border-b-2 border-[#c5f045]' : 'font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-100 border-b-2 border-transparent'}`}
 >
 Documentation
 </Link>
 <Link 
 href="/docs/api-reference" 
 className={`text-sm py-3 transition-colors ${isApiRef ? 'font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 border-b-2 border-[#c5f045]' : 'font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-100 border-b-2 border-transparent'}`}
 >
 API Reference
 </Link>
 </div>
 </div>
 </header>

 {/* Main Layout Grid */}
 <div className="max-w-[90rem] mx-auto px-4 md:px-8 flex items-start gap-8 relative">
 
 {/* Left Sidebar (Desktop) */}
 <aside className="hidden md:block w-64 shrink-0 py-10 sticky top-[113px] h-[calc(100vh-113px)] overflow-y-auto no-scrollbar">
 <nav className="flex flex-col gap-8 pr-4">
 {renderSidebarLinks()}
 </nav>
 </aside>

 {/* Mobile Sidebar Overlay */}
 <div className={`md:hidden fixed inset-0 z-[60] transition-all duration-300 ${mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
 <div className="absolute inset-0 bg-black/50 dark:bg-black/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
 <div className={`absolute inset-y-0 left-0 w-4/5 max-w-sm bg-white dark:bg-slate-900 dark:bg-[#0a0a0a] border-r border-slate-200 dark:border-slate-700 dark:border-slate-800 shadow-xl flex flex-col p-6 overflow-y-auto transition-transform duration-300 ease-in-out ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
 <div className="flex items-center justify-between mb-8">
 <Link href="/" className="flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
 <div className="w-6 h-6 rounded-sm bg-[#c5f045] dark:bg-[#c5f045]/80 flex items-center justify-center">
 <span className="text-slate-900 text-xs font-black logo-font">S</span>
 </div>
 <span className="font-bold text-lg tracking-tight logo-font text-slate-900 dark:text-slate-100 dark:text-slate-50">Sub.</span>
 </Link>
 <div className="flex items-center gap-2">
 <MobileThemeToggle />
 <button onClick={() => setMobileMenuOpen(false)} className="text-slate-500 dark:text-slate-400 p-2 border border-slate-200 dark:border-slate-700 dark:border-slate-800 rounded-full shadow-sm hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-800 transition-colors">
 <X size={16} />
 </button>
 </div>
 </div>
 
 <div className="relative mb-6">
  <select 
    value={isApiRef ? '/docs/api-reference' : '/docs'}
    onChange={(e) => {
       setMobileMenuOpen(false);
       router.push(e.target.value);
    }}
    className="w-full pl-3 pr-8 py-2 border border-slate-200 dark:border-slate-700 dark:border-slate-800 rounded-lg font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 text-sm bg-slate-50 dark:bg-slate-800 dark:bg-slate-900/50 appearance-none focus:outline-none focus:ring-2 focus:ring-[#c5f045]"
  >
    <option value="/docs">Documentation</option>
    <option value="/docs/api-reference">API Reference</option>
  </select>
  <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none">
    <ChevronRight size={16} className="rotate-90 text-slate-400 dark:text-slate-500" />
  </div>
 </div>

 <div className="flex-1">
 <nav className="flex flex-col gap-8">
 {renderSidebarLinks()}
 </nav>
 </div>
 </div>
 </div>

 {/* Main Content Area */}
 <main className="flex-1 min-w-0 py-10">
 {children}
 </main>

 {/* Right Sidebar (Table of Contents - Desktop Only) */}
 {!isApiRef && (
 <aside className="hidden xl:block w-48 shrink-0 py-10 sticky top-[113px] h-[calc(100vh-113px)] overflow-y-auto no-scrollbar">
 <div>
 <h4 className="font-bold text-slate-900 dark:text-slate-100 dark:text-slate-50 mb-3 text-xs uppercase tracking-wider">On this page</h4>
 <ul className="flex flex-col gap-2 text-sm">
 <li>
 <a href="#authentication" className="text-[#c5f045] font-semibold">Authentication</a>
 </li>
 <li>
 <a href="#required-headers" className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 dark:hover:text-slate-100 transition-colors">Required headers</a>
 </li>
 </ul>
 </div>
 </aside>
 )}

 </div>
 </div>
 );
}
