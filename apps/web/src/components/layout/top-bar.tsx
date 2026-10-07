export function TopBar() {
  return (
    <div className="hidden border-b border-slate-200 bg-white md:block">
      <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6 text-sm text-slate-600">
        <div className="flex items-center gap-6">
          <span>Engineering Hub</span>
          <span>Chuka University</span>
        </div>

        <div className="flex items-center gap-5">
          <a
            href="#"
            className="transition-colors hover:text-[#29258F]"
          >
            Opportunities
          </a>

          <a
            href="#"
            className="transition-colors hover:text-[#29258F]"
          >
            Contact
          </a>

          <a
            href="#"
            className="transition-colors hover:text-[#29258F]"
          >
            About
          </a>
        </div>
      </div>
    </div>
  );
}