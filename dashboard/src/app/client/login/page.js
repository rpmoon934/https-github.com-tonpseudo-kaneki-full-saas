"use client";

import Link from "next/link";
import { useState } from "react";
import { setClientToken } from "../clientApi";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function login() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/client/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (!data.ok) {
      setMessage(data.error || "Erreur connexion.");
      return;
    }

    setClientToken(data.token);
    location.href = "/client";
  }

  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8">
        <h1 className="text-4xl font-black">Connexion client</h1>
        <p className="text-zinc-400 mt-2">Accede a ton bot, tes licences et ton premium.</p>

        <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nom utilisateur" className="mt-6 w-full bg-black border border-zinc-800 p-4 rounded-xl" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" type="password" className="mt-3 w-full bg-black border border-zinc-800 p-4 rounded-xl" />

        <button onClick={login} className="mt-5 w-full bg-indigo-600 p-4 rounded-xl font-black">
          Se connecter
        </button>

        {message && <div className="mt-4 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}

        <Link href="/client/register" className="block mt-5 text-center text-zinc-400">
          Creer un compte
        </Link>
      </div>
    </main>
  );
}
