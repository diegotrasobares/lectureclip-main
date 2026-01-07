export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-border bg-background/50 mt-16 border-t py-8">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="text-center md:text-left">
            <p className="text-foreground font-semibold">lectureclip.ai</p>
            <p className="text-muted-foreground text-sm">
              Transform content into learning tools. <br /> By students for Students!
            </p>
          </div>

          <div className="text-muted-foreground flex gap-6 text-sm">
            <a href="/about" className="hover:text-foreground transition-colors">
              About
            </a>
          </div>

          <div className="text-muted-foreground text-center text-xs">
            © {currentYear} Diego Trasobares. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
