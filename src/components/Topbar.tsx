"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, UserCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { RoleBadge } from "./ui";

export function Topbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="flex h-16 items-center justify-end border-b border-[var(--color-border)] bg-white px-6">
      <div className="relative" ref={ref}>
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50"
        >
          <UserCircle2 className="h-7 w-7 text-gray-400" />
          <div className="text-left">
            <p className="text-sm font-medium text-gray-800">
              {user?.username}
            </p>
          </div>
          <ChevronDown className="h-4 w-4 text-gray-400" />
        </button>

        {open && (
          <div className="absolute right-0 mt-2 w-56 rounded-lg border border-[var(--color-border)] bg-white py-2 shadow-lg">
            <div className="border-b border-[var(--color-border)] px-4 pb-2">
              <p className="text-sm font-medium text-gray-900">
                {user?.username}
              </p>
              <div className="mt-1">
                {user && <RoleBadge role={user.role} />}
              </div>
            </div>
            <button
              onClick={logout}
              className="mt-1 flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
