"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function ServersPage() {
  const [user, setUser] = useState(null);
  const server = useServer();

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  return (
    <Shell user={user}>
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-5xl font-black">Gestion des serveurs</h1>
          <p className="text-zinc-400 mt-2">
            Les serveurs affiches sont ceux ou ton compte Discord a la permission Administrateur ou Gerer le serveur.
          </p>
        </div>

        <button
          onClick={() => server?.loadGuilds?.()}
          className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-bold"
        >
          Actualiser
        </button>
      </div>

      {!user && (
        <div className="mt-8 bg-yellow-500 text-black p-6 rounded-3xl">
          <h2 className="text-2xl font-black">Connexion requise</h2>
          <p className="mt-2">Connecte-toi avec Discord pour voir tes serveurs administrables.</p>
          <a href="http://localhost:3001/auth/discord/start" className="inline-block mt-4 bg-black text-white px-5 py-3 rounded-xl font-bold">
            Login Discord
          </a>
        </div>
      )}

      <div className="grid grid-cols-3 gap-5 mt-10">
        {(server?.guilds || []).map((guild) => (
          <button
            key={guild.id}
            onClick={() => server.selectGuild(guild.id)}
            className={`text-left bg-zinc-900 border p-6 rounded-3xl hover:border-indigo-500 transition ${
              server.selectedGuildId === guild.id ? "border-indigo-500" : "border-zinc-800"
            }`}
          >
            <div className="flex items-center gap-4">
              {guild.iconUrl ? (
                <img src={guild.iconUrl} className="w-14 h-14 rounded-2xl" alt="" />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center font-black">
                  {guild.name?.[0] || "S"}
                </div>
              )}
              <div>
                <h3 className="text-xl font-black">{guild.name}</h3>
                <p className="text-zinc-400 text-sm">{guild.id}</p>
                {guild.fallback && <p className="text-yellow-400 text-sm mt-1">Fallback .env</p>}
              </div>
            </div>
          </button>
        ))}

        {server?.loadingGuilds && (
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl col-span-3">
            Chargement des serveurs...
          </div>
        )}

        {!server?.loadingGuilds && (!server?.guilds || server.guilds.length === 0) && (
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl col-span-3">
            Aucun serveur detecte. Connecte-toi avec Discord puis clique Actualiser.
          </div>
        )}
      </div>
    </Shell>
  );
}
