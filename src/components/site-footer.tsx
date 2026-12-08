import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#332B2B] bg-[#1F1818] text-[#FAF7F2]">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <Link
              href="/"
              className="font-heading text-2xl font-semibold tracking-tight text-[#FAF7F2]"
            >
              Clarity
            </Link>
            <p className="text-sm font-medium text-[#F3EFE8]">Less hunting. More clarity.</p>
            <p className="max-w-sm text-xs leading-relaxed text-[#BDB5AE]">
              Question papers and syllabi are credited to their official university exam cells,
              boards of studies, and student contributors.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-8 text-sm sm:grid-cols-3 md:col-span-7"
          >
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#9E948C]">
                Explore
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/browse" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Browse subjects
                  </Link>
                </li>
                <li>
                  <Link href="/search" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Global search
                  </Link>
                </li>
                <li>
                  <Link href="/upload" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Upload paper
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#9E948C]">
                Trust &amp; Community
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/guidelines" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Community guidelines
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    href="/takedown"
                    className="font-medium text-[#E5A3B2] hover:text-[#FAF7F2]"
                  >
                    Report wrong file / takedown
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#9E948C]">
                Legal &amp; Privacy
              </p>
              <ul className="space-y-2">
                <li>
                  <Link href="/privacy" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-[#D6CEC6] hover:text-[#FAF7F2]">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link href="/login?role=admin" className="text-[#9E948C] hover:text-[#FAF7F2]">
                    Admin sign in
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#332B2B] pt-6 text-xs text-[#9E948C] sm:flex-row">
          <p>Built for engineering college students. Free and calm by design.</p>
          <p>Takedown &amp; archive desk: clarity-desk@college.edu</p>
        </div>
      </div>
    </footer>
  );
}
