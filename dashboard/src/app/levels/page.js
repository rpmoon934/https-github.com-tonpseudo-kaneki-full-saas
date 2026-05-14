"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function LevelsPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [xpPerMessage, setXpPerMessage] = useState(8);
  const [xpPerLevel, setXpPerLevel] = useState(100);
  const [rewards, setRewards] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`http://localhost:3001/api/levels/config?guildId=${guildId}`)
      .then((res) => res.json())
      .then((data) => {
        setXpPerMessage(data.xpPerMessage || 8);
        setXpPerLevel(data.xpPerLevel || 100);
        setRewards(data.rewards || []);
      })
      .catch(() => {});
  }, [guildId]);

  function updateReward(index, key, value) {
    setRewards((old) => {
      const copy = [...old];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  }

  function addReward() {
    setRewards((old) => [
      ...old,
      {
        level: old.length + 1,
        reward: "Nouvelle recompense"
      }
    ]);
  }

  function removeReward(index) {
    setRewards((old) => old.filter((_, i) => i !== index));
  }

  async function save() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/levels/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guildId,
        xpPerMessage,
        xpPerLevel,
        rewards
      })
    });

    const data = await res.json();
    setMessage(data.ok ? "Levels sauvegardes pour ce serveur." : "Erreur sauvegarde.");
  }

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Levels System</h1>
      <p className="text-zinc-400 mt-2">
        Serveur actif: {server?.selectedGuild?.name || guildId}
      </p>

      <div className="grid grid-cols-2 gap-5 mt-10">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <label className="text-sm text-zinc-400">XP par message</label>
          <input
            type="number"
            value={xpPerMessage}
            onChange={(e) => setXpPerMessage(Number(e.target.value))}
            className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl"
          />
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <label className="text-sm text-zinc-400">XP par niveau</label>
          <input
            type="number"
            value={xpPerLevel}
            onChange={(e) => setXpPerLevel(Number(e.target.value))}
            className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl"
          />
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-black">Recompenses de niveau</h2>
          <button onClick={addReward} className="bg-indigo-600 px-5 py-3 rounded-xl font-bold">
            Ajouter recompense
          </button>
        </div>

        <div className="space-y-4 mt-6">
          {rewards.map((reward, index) => (
            <div key={index} className="grid grid-cols-3 gap-3 bg-black border border-zinc-800 p-4 rounded-2xl">
              <input type="number" value={reward.level || 1} onChange={(e) => updateReward(index, "level", Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="niveau" />
              <input value={reward.reward || ""} onChange={(e) => updateReward(index, "reward", e.target.value)} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="recompense" />
              <button onClick={() => removeReward(index)} className="bg-red-600 rounded-xl font-bold">Supprimer</button>
            </div>
          ))}
        </div>

        <button onClick={save} className="mt-6 bg-indigo-600 px-6 py-4 rounded-xl font-black">
          Sauvegarder
        </button>

        {message && <div className="mt-4 bg-black border border-zinc-800 p-4 rounded-xl">{message}</div>}
      </div>
    </Shell>
  );
}
