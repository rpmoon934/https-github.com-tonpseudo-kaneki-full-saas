"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";

const commands = [
  { name: "/help", description: "Affiche l aide du bot" },
  { name: "/ticket", description: "Affiche le panel ticket Discord" },
  { name: "/giveaway", description: "Lance un giveaway avec reaction" },
  { name: "/balance", description: "Voir son argent" },
  { name: "/daily", description: "Recuperer 250 coins" },
  { name: "/rank", description: "Voir son niveau et XP" },
  { name: "/premium", description: "Voir ton statut premium" },
  { name: "/serverinfo", description: "Infos du serveur" },
  { name: "/avatar", description: "Avatar utilisateur" },
  { name: "/ping", description: "Latence du bot" },
  { name: "/addmoney", description: "Admin: donner des coins" },
  { name: "/setmoney", description: "Admin: definir les coins" },
  { name: "/addxp", description: "Admin: donner de l XP" },
  { name: "/setxp", description: "Admin: definir l XP" }
];

export default function CommandsPage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Commandes Kaneki Bot</h1>
      <p className="text-zinc-400 mt-2">Liste des commandes slash incluses dans le bot.</p>

      <div className="grid grid-cols-2 gap-5 mt-10">
        {commands.map((cmd) => (
          <div key={cmd.name} className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
            <h3 className="text-2xl font-black text-indigo-400">{cmd.name}</h3>
            <p className="text-zinc-400 mt-2">{cmd.description}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}
