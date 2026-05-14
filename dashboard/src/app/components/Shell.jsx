"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useServer } from "./ServerContext";

const links = [
  { href: "/", label: "Dashboard", icon: "DB" },
  { href: "/servers", label: "Serveurs", icon: "SV" },
  { href: "/tickets", label: "Tickets", icon: "TK" },
  { href: "/giveaways", label: "Giveaways", icon: "GW" },
  { href: "/welcome", label: "Bienvenue", icon: "WL" },
  { href: "/commands", label: "Commandes", icon: "CM" },
  { href: "/economy", label: "Economy", icon: "EC" },
  { href: "/levels", label: "Levels", icon: "LV" },
  { href: "/billing", label: "Billing", icon: "PR" },
  { href: "/premium", label: "Premium PRO", icon: "PM" },
  { href: "/admin-clients", label: "Clients", icon: "CL" },
  { href: "/settings", label: "Settings", icon: "ST" },
  { href: "/system", label: "System", icon: "SY" }
];

export default function Shell({ children, user }) {
  const pathname = usePathname();
  const server = useServer();

  return (
    <main className="min-h-screen bg-[#070707] text-white flex">
      <aside className="w-80 min-h-screen bg-[#0b0b0f] border-r border-zinc-800 p-6 flex flex-col">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-indigo-400">Kaneki Bot</h1>
          <p className="text-sm text-zinc-400 mt-1">Createur de bots - SaaS Panel</p>
        </div>

        <div className="mt-6 bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <p className="text-xs text-zinc-400 mb-2">Serveur selectionne</p>
          <select
            value={server?.selectedGuildId || ""}
            onChange={(e) => server?.selectGuild(e.target.value)}
            className="w-full bg-black border border-zinc-800 rounded-xl p-3 outline-none"
          >
            <option value="">Choisir un serveur</option>
            {(server?.guilds || []).map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        </div>

        <nav className="mt-6 space-y-3">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}>
                <div className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition border ${
                  active ? "bg-indigo-600 border-indigo-500 shadow-lg shadow-indigo-900/30" : "bg-zinc-900 border-zinc-800 hover:bg-zinc-800"
                }`}>
                  <span className="text-xs font-bold bg-black/40 border border-white/10 px-2 py-1 rounded-lg">{link.icon}</span>
                  <span className="font-semibold">{link.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-sm text-zinc-400">System status</p>
            <p className="text-green-400 font-black mt-1">ONLINE</p>
          </div>
        </div>
      </aside>

      <section className="flex-1 p-8 xl:p-10">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-4xl xl:text-5xl font-black tracking-tight">Kaneki SaaS Dashboard</h2>
            <p className="text-zinc-400 mt-2">Gestion multi-serveur du bot, des tickets, du premium et des modules.</p>
            {server?.selectedGuild && (
              <p className="text-indigo-400 mt-2 font-bold">Serveur actif: {server.selectedGuild.name}</p>
            )}
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3">
                {user.avatar ? (
                  <img src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`} className="w-10 h-10 rounded-full" alt="avatar" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold">{user.username?.[0] || "U"}</div>
                )}
                <div>
                  <p className="text-xs text-zinc-400">Connecte en tant que</p>
                  <p className="font-bold">{user.username || "Utilisateur"}</p>
                </div>
              </div>
            ) : (
              <a href="http://localhost:3001/auth/discord/start" className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-2xl font-bold transition">
                Login Discord
              </a>
            )}

            <Link href="/billing" className="bg-yellow-500 hover:bg-yellow-400 text-black px-5 py-3 rounded-2xl font-black transition">
              Premium
            </Link>
          </div>
        </header>

        {children}
      </section>
    </main>
  );
}



