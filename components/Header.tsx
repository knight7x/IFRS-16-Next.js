'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

import { Show, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';

const NAV_ITEMS = [
  {
    label: 'Solutions',
    links: [
      { name: 'IFRS 16 Lessee', href: '/solutions/lessee', desc: 'ROU Asset & Liability Schedules' },
      { name: 'IFRS 16 Lessor', href: '/solutions/lessor', desc: 'Finance & Operating Leases' },
      { name: 'Sale & Leaseback', href: '/solutions/sale-and-leaseback', desc: 'Disposal & Rights Retained' }
    ]
  },
  {
    label: 'Capabilities',
    links: [
      { name: 'For Students', href: '/capabilities/students', desc: 'Finance and Accounting Students Exam Prep Tools' },
      { name: 'For Auditors', href: '/capabilities/auditors', desc: 'Audit-Ready Journal Entries' },
      { name: 'For Accountants', href: '/capabilities/accountants', desc: 'Automated Amortization' },
      { name: 'For Banks', href: '/capabilities/banks', desc: 'Portfolio Compliance' }
    ]
  },
  {
    label: 'Resources',
    links: [
      { name: 'Documentation', href: '/resources/documentation', desc: 'How the calculation engine works' },
      { name: 'Standards Guide', href: '/resources/standards-guide', desc: 'IFRS 16 framework breakdown' }
    ]
  },
  {
    label: 'Community',
    links: [
      { name: 'Discussions', href: '/community/discussions', desc: 'Ask questions and connect with other IFRS 16 practitioners' }
    ]
  },
  {
    label: 'Feedback',
    links: [
      { name: 'Communicate Findings', href: '/feedback', desc: 'Share discrepancies or edge cases' },
      { name: 'Request a Feature', href: '/feedback', desc: 'Tell us what to build next' },
      { name: 'Report a Bug', href: '/feedback', desc: 'Submit technical UI/UX issues' }
    ]
  }
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  
  useEffect(() => {
    const isDarkMode = localStorage.getItem('theme') === 'dark';
    
    setIsDark(isDarkMode);
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Removed Simulated Auth State

  const toggleTheme = () => {
    const newIsDark = !isDark;
    setIsDark(newIsDark);
    if (newIsDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <header className="bg-[#0B1A28] text-white sticky top-0 z-50 border-b border-slate-700/50 shadow-lg relative">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-20 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href="/" className="flex flex-col leading-none cursor-pointer overflow-hidden min-w-0 shrink">
          <span className="text-base sm:text-xl font-bold tracking-tight text-white truncate">
            LeaseAccounting
          </span>
          <span className="text-[8px] sm:text-[10px] text-slate-400 tracking-widest uppercase mt-0.5 truncate">
            IFRS 16 Compliance Engine
          </span>
        </Link>

        {/* Desktop Nav with Hover Dropdowns */}
        <nav className="hidden md:flex items-center gap-2 h-full">
          {NAV_ITEMS.map((item) => (
            <div key={item.label} className="group relative h-full flex items-center px-4">
              <button className="text-sm text-slate-300 group-hover:text-white transition-colors duration-200 font-medium flex items-center gap-1.5">
                {item.label}
                <svg className="w-4 h-4 text-slate-400 group-hover:text-white transition-transform duration-200 group-hover:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              <div className="absolute top-full left-0 mt-0 w-72 bg-white dark:bg-[#1A1A1B] rounded-b-xl shadow-2xl border border-slate-200 dark:border-[#343536] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 overflow-hidden">
                <div className="p-2">
                  {item.links.map((link) => (
                    <Link key={link.name} href={link.href} className="block p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-[#272729] transition-colors duration-150">
                      <div className="text-sm font-semibold text-[#0B1A28] dark:text-[#D7DADC]">{link.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{link.desc}</div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </nav>

        {/* Right Flank: Theme & Auth */}
        <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
          
          {/* Theme Toggle Button */}
          <button onClick={toggleTheme} className="flex flex-col items-center justify-center p-2 rounded-md hover:bg-slate-700 transition-colors text-slate-300 hover:text-white" title={isDark ? "Switch to light mode" : "Switch to dark mode"}>
            {isDark ? (
              <>
                <svg className="w-5 h-5 sm:mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span className="hidden sm:block text-[9px] leading-none">Light mode</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 sm:mb-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
                <span className="hidden sm:block text-[9px] leading-none">Dark mode</span>
              </>
            )}
          </button>

          {/* Auth Dropdown */}
          <div className="hidden md:flex group relative h-20 items-center pl-2 border-l border-slate-700">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button style={{
                  fontSize: '14px',
                  color: '#e6edf3',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  marginRight: '12px'
                }}>
                  Sign In
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button style={{
                  backgroundColor: '#00C2D4',
                  color: '#000000',
                  fontWeight: '600',
                  fontSize: '14px',
                  padding: '8px 18px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer'
                }}>
                  Create Account
                </button>
              </SignUpButton>
            </Show>

            <Show when="signed-in">
              <UserButton />
            </Show>
          </div>

          {/* Mobile menu toggle */}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2 rounded-md hover:bg-slate-700 transition-colors">
            <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={mobileOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
            </svg>
          </button>
        </div>
      </div>

       {/* Mobile Nav Drawer (Slider) */}
       <>
         {/* Overlay */}
         {mobileOpen && (
           <div 
             className="md:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" 
             onClick={() => setMobileOpen(false)} 
           />
         )}
         
         {/* Slide-out Sidebar */}
         <div className={`md:hidden fixed inset-y-0 right-0 z-50 w-[85%] sm:w-[400px] bg-[#0B1A28] border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-out flex flex-col ${mobileOpen ? 'translate-x-0' : 'translate-x-full'}`}>
           <div className="p-4 flex items-center justify-between border-b border-slate-700 bg-[#0B1A28]">
             <span className="font-bold text-white text-lg">Menu</span>
             <button onClick={() => setMobileOpen(false)} className="p-2 -mr-2 text-slate-400 hover:text-white rounded-md hover:bg-slate-700 transition-colors">
               <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
               </svg>
             </button>
           </div>
           
           <div className="flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full">
             <div className="p-5 flex flex-col gap-6">
               
               {/* Auth Section moved to the top */}
               <div className="pb-6 border-b border-slate-700/50 flex flex-col gap-3">
                 <Show when="signed-out">
                   <SignInButton mode="modal">
                     <button className="w-full text-center text-[15px] bg-slate-800 hover:bg-slate-700 transition-colors text-white font-semibold px-4 py-3 rounded-lg shadow-sm">Sign In</button>
                   </SignInButton>
                   <SignUpButton mode="modal">
                     <button className="w-full text-center text-[15px] bg-[#00C2D4] hover:bg-[#00a8b8] transition-colors text-black font-semibold px-4 py-3 rounded-lg shadow-sm">Create Account</button>
                   </SignUpButton>
                 </Show>
                 <Show when="signed-in">
                   <div className="flex items-center gap-3 bg-slate-800/50 p-3 rounded-lg">
                     <UserButton />
                     <span className="text-sm font-medium text-slate-300">My Account</span>
                   </div>
                 </Show>
               </div>

               {/* Navigation Items */}
               <div className="flex flex-col gap-6">
                 {NAV_ITEMS.map((item) => (
                   <div key={item.label} className="flex flex-col gap-3">
                     <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">{item.label}</div>
                     <div className="flex flex-col gap-1 pl-3 border-l-2 border-slate-700/50">
                       {item.links.map((link) => (
                         <Link 
                           key={link.name} 
                           href={link.href} 
                           onClick={() => setMobileOpen(false)}
                           className="text-[15px] text-slate-300 hover:text-white py-2 transition-colors block"
                         >
                           {link.name}
                         </Link>
                       ))}
                     </div>
                   </div>
                 ))}
               </div>
               
             </div>
           </div>
         </div>
       </>
    </header>
  );
}
