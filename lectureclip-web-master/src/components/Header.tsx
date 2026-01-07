import { auth0 } from "@/lib/auth0";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HeaderClient } from "@/components/HeaderClient";

interface User {
  name?: string;
  email?: string;
  picture?: string;
}

export async function Header() {
  const session = await auth0.getSession();
  const user = session?.user as User | undefined;

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link href="/" className="flex items-center">
          <Logo />
        </Link>

        <HeaderClient user={user} />
      </div>
    </header>
  );
}
