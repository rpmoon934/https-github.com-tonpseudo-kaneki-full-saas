"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";

export default function SystemPage() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setUser(data))
      .catch(() => {});

    fetch("http://localhost:3001/api/stats")
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, []);

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">System PRO</h1>
      <p className="text-zinc-400 mt-2">Etat global du SaaS Kaneki.</p>

      <div className="grid grid-cols-4 gap-5 mt-10">
        <Card title="Backend" value={stats?.status || "online"} />
        <Card title="Serveurs" value={stats?.guilds ?? 1} />
        <Card title="Tickets" value={stats?.tickets ?? 0} />
        <Card title="Mongo" value={stats?.mongo || "ready"} />
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
        <h2 className="text-3xl font-black">Modules Kaneki</h2>
        <div className="grid grid-cols-3 gap-4 mt-6">
          {[
            "Tickets PRO",
            "Reponse officielle via bot",
            "Premium licenses",
            "PayPal ready",
            "Welcome / Goodbye",
            "Economy + Levels",
            "Anti spam",
            "Transcripts HTML",
            "Multi serveur"
          ].map((x) => (
            <div key={x} className="bg-black border border-zinc-800 rounded-xl p-4">
              <p className="font-black">{x}</p>
              <p className="text-green-400 text-sm mt-1">Ready</p>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

function Card({ title, value }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
      <p className="text-zinc-400">{title}</p>
      <p className="text-4xl font-black mt-2">{value}</p>
    </div>
  );
}
