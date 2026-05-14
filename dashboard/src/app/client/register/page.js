"use client";

import Link from "next/link";
import { useState } from "react";
import { setClientToken } from "../clientApi";

export default function RegisterPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [message, setMessage] = useState("");

  async function register() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/client/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, discordId })
    });

    const data = await res.json();

    if (!data.ok) {
      setMessage(data.error || "Erreur inscription.");
      return;
    }

    setClientToken(data.token);
    location.href = "/client";
  }

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
        <h1 className="text-4xl font-black">Creer un compte</h1>
        <p className="text-zinc-400 mt-2">Compte client Kaneki + future liaison Discord.</p>

        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nom utilisateur" className="mt-6 w-full bg-black border border-zinc-800 p-4 rounded-xl" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" type="password" className="mt-3 w-full bg-black border border-zinc-800 p-4 rounded-xl" />
        <input value={discordId} onChange={(e) => setDiscordId(e.target.value)} placeholder="ID Discord optionnel" className="mt-3 w-full bg-black border border-zinc-800 p-4 rounded-xl" />

        <button onClick={register} className="mt-5 w-full bg-indigo-600 p-4 rounded-xl font-black">
          Creer mon compte
        </button>

        {message && <div className="mt-4 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}

        <Link href="/client/login" className="block mt-5 text-center text-zinc-400">
          J ai deja un compte
        </Link>
      </div>
    </main>
  );
}
