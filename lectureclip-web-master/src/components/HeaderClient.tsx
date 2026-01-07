"use client";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Moon, Sun, LogOut, LogIn } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface User {
  name?: string;
  email?: string;
  picture?: string;
}

interface HeaderClientProps {
  user?: User;
}

export function HeaderClient({ user }: HeaderClientProps) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-2 sm:gap-4">
      <Toggle
        pressed={theme === "dark"}
        onPressedChange={toggleTheme}
        className="data-[state=on]:bg-secondary"
        aria-label="Toggle theme"
      >
        {theme === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </Toggle>

      {user ? (
        <>
          <Button variant="ghost" asChild>
            <a href="/dashboard" className="flex items-center gap-2">
              {user.picture && (
                <img
                  src={user.picture}
                  alt={user.name || "User"}
                  className="h-5 w-5 rounded-full"
                />
              )}
              <span className="hidden sm:inline">{user.name}</span>
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/auth/logout" className="flex items-center gap-2">
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Logout</span>
            </a>
          </Button>
        </>
      ) : (
        <>
          <Button variant="ghost" asChild>
            <a href="/auth/login" className="flex items-center gap-2">
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Login</span>
            </a>
          </Button>
          <Button asChild>
            <a href="/auth/login?screen_hint=signup">Sign Up</a>
          </Button>
        </>
      )}
    </div>
  );
}
