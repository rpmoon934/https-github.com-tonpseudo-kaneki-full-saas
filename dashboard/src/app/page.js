"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import Shell from "./components/Shell";

const socket = io("http://localhost:3001");

export default function Home() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    status: "online",
    guilds: 0,
    users: 0,
    tickets: 0,
    premium: false
  });

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data) setUser(data);
      })
      .catch(() => {});

    socket.on("stats", (data) => {
      setStats((old) => ({ ...old, ...data }));
    });

    fetch("http://localhost:3001/api/stats")
      .then((res) => res.json())
      .then((data) => {
        setStats((old) => ({
          ...old,
          guilds: data.guilds ?? old.guilds,
          tickets: data.tickets ?? old.tickets,
          users: data.users ?? old.users
        }));
      })
      .catch(() => {});
  }, []);

  return (
    <Shell user={user}>
      <div className="grid grid-cols-4 gap-5">
        <StatCard title="Status" value={stats.status} accent="text-green-400" />
        <StatCard title="Serveurs" value={stats.guilds} />
        <StatCard title="Tickets" value={stats.tickets} />
        <StatCard title="Premium" value={stats.premium ? "ON" : "OFF"} accent={stats.premium ? "text-yellow-400" : "text-white"} />
      </div>

      <div className="grid grid-cols-3 gap-6 mt-8">

  <a href="/tickets">
    <BigCard
      title="Tickets System"
      text="Panel Discord, salons privés, bouton fermeture et transcripts HTML."
      action="Configurer"
    />
  </a>

  <a href="/economy">
    <BigCard
      title="Economy & Levels"
      text="Coins, daily rewards, XP automatique, niveaux et leaderboard."
      action="Voir le module"
    />
  </a>

  <a href="/billing">
    <BigCard
      title="Commercial SaaS"
      text="OAuth Discord, Stripe ready, multi-serveur et dashboard premium."
      action="Activer Premium"
    />
  </a>

</div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <h3 className="text-2xl font-black">Vue globale des modules</h3>
        <p className="text-zinc-400 mt-2">
          Ce dashboard est maintenant structure avec des pages separÃ©es, un header connecte, et une interface plus propre.
        </p>

        <div className="grid grid-cols-3 gap-4 mt-6">
          <Module name="Tickets + HTML transcripts" status="Ready" />
          <Module name="Giveaways avec reactions" status="Ready" />
          <Module name="Anti-spam / anti-raid" status="Ready" />
          <Module name="Economy + daily" status="Ready" />
          <Module name="Levels + XP" status="Ready" />
          <Module name="Stripe billing" status="Config required" />
        </div>
      </div>
    </Shell>
  );
}

function StatCard({ title, value, accent = "text-white" }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
      <p className="text-zinc-400">{title}</p>
      <p className={`text-4xl font-black mt-2 ${accent}`}>{value}</p>
    </div>
  );
}

function BigCard({ title, text, action }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
      <h3 className="text-2xl font-black">{title}</h3>
      <p className="text-zinc-400 mt-3 min-h-20">{text}</p>
      <div className="mt-5 inline-block bg-zinc-800 hover:bg-indigo-600 transition px-4 py-3 rounded-xl font-bold">
        {action}
      </div>
    </div>
  );
}

function Module({ name, status }) {
  return (
    <div className="bg-black border border-zinc-800 rounded-2xl p-4">
      <p className="font-bold">{name}</p>
      <p className="text-sm text-green-400 mt-1">{status}</p>
    </div>
  );
}
