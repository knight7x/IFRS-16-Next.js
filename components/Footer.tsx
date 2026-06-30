import Link from 'next/link';

export default function Footer() {
  const columns = [
    {
      title: 'STANDARDS',
      links: [
        { name: 'IFRS 16 Leases', href: '/standards/ifrs-16' }
      ]
    },
    {
      title: 'RESOURCES', 
      links: [
        { name: 'Documentation', href: '/resources/documentation' },
        { name: 'IFRS 16 Guide', href: '/resources/standards-guide' }
      ]
    },
    {
      title: 'ABOUT',
      links: [
        { name: 'The Architect', href: '/about/the-architect' },
        { name: 'Contact Us', href: '/about/contact' }
      ]
    },
    {
      title: 'LEGAL',
      links: [
        { name: 'Privacy Policy', href: '/legal/privacy' },
        { name: 'Terms of Use', href: '/legal/terms' },
        { name: 'Cookies Policy', href: '/legal/cookies' }
      ]
    }
  ];

  return (
    <footer className="bg-[#0B1A28] text-slate-400 
      border-t border-slate-700/50">
      <div className="max-w-7xl mx-auto px-4 
        md:px-6 py-12">
        <div className="grid grid-cols-2 
          md:grid-cols-5 gap-8 mb-10">
          
          {/* Brand column */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="text-white font-bold 
              text-base mb-2 block hover:opacity-90 transition-opacity">
              LeaseAccounting
              <span className="text-[#00C2D4]">
                .software
              </span>
            </Link>
            <p className="text-xs text-slate-500 
              leading-relaxed">
              Professional IFRS 16 compliance 
              tools for finance teams, auditors, 
              and Finance and Accounting Students.
            </p>
          </div>

          {/* Link columns */}
          {columns.map((col, idx) => (
            <div key={col.title || idx}>
              {col.title && (
                <h4 className="text-white text-xs 
                  font-semibold tracking-widest 
                  uppercase mb-4">
                  {col.title}
                </h4>
              )}
              {!col.title && (
                <div className="h-4 mb-4 hidden md:block"></div>
              )}
              <ul className="space-y-2">
                {col.links.map(link => (
                  <li key={link.name}>
                    <Link href={link.href} 
                      className="text-sm 
                        hover:text-white 
                        transition-colors 
                        duration-150">
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-slate-700 
          pt-6 flex flex-col md:flex-row 
          justify-between items-center gap-3">
          <p className="text-xs text-slate-500">
            © 2026 LeaseAccounting.software. 
            All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
