"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";
import { useServer } from "../components/ServerContext";

export default function EconomyPage() {
  const server = useServer();
  const guildId = server?.selectedGuildId || "default";

  const [user, setUser] = useState(null);
  const [moneyPerMessage, setMoneyPerMessage] = useState(1);
  const [dailyReward, setDailyReward] = useState(250);
  const [shopRewards, setShopRewards] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => { if (data) setUser(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`http://localhost:3001/api/economy/config?guildId=${guildId}`)
      .then((res) => res.json())
      .then((data) => {
        setMoneyPerMessage(data.moneyPerMessage || 1);
        setDailyReward(data.dailyReward || 250);
        setShopRewards(data.shopRewards || []);
      })
      .catch(() => {});
  }, [guildId]);

  function updateReward(index, key, value) {
    setShopRewards((old) => {
      const copy = [...old];
      copy[index] = { ...copy[index], [key]: value };
      return copy;
    });
  }

  function addReward() {
    setShopRewards((old) => [
      ...old,
      {
        id: `reward_${old.length + 1}`,
        name: "Nouvelle recompense",
        price: 100,
        description: "Description"
      }
    ]);
  }

  function removeReward(index) {
    setShopRewards((old) => old.filter((_, i) => i !== index));
  }

  async function save() {
    setMessage("");

    const res = await fetch("http://localhost:3001/api/economy/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        guildId,
        moneyPerMessage,
        dailyReward,
        shopRewards
      })
    });

    const data = await res.json();
    setMessage(data.ok ? "Economy sauvegardee pour ce serveur." : "Erreur sauvegarde.");
  }

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Economy System</h1>
      <p className="text-zinc-400 mt-2">
        Serveur actif: {server?.selectedGuild?.name || guildId}
      </p>

      <div className="grid grid-cols-2 gap-5 mt-10">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <label className="text-sm text-zinc-400">Money par message</label>
          <input
            type="number"
            value={moneyPerMessage}
            onChange={(e) => setMoneyPerMessage(Number(e.target.value))}
            className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl"
          />
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <label className="text-sm text-zinc-400">Daily reward</label>
          <input
            type="number"
            value={dailyReward}
            onChange={(e) => setDailyReward(Number(e.target.value))}
            className="mt-2 w-full bg-black border border-zinc-800 p-4 rounded-xl"
          />
        </div>
      </div>

      <div className="mt-8 bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-black">Boutique</h2>
          <button onClick={addReward} className="bg-indigo-600 px-5 py-3 rounded-xl font-bold">
            Ajouter recompense
          </button>
        </div>

        <div className="space-y-4 mt-6">
          {shopRewards.map((reward, index) => (
            <div key={index} className="grid grid-cols-5 gap-3 bg-black border border-zinc-800 p-4 rounded-2xl">
              <input value={reward.id || ""} onChange={(e) => updateReward(index, "id", e.target.value)} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="id" />
              <input value={reward.name || ""} onChange={(e) => updateReward(index, "name", e.target.value)} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="nom" />
              <input type="number" value={reward.price || 0} onChange={(e) => updateReward(index, "price", Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="prix" />
              <input value={reward.description || ""} onChange={(e) => updateReward(index, "description", e.target.value)} className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl" placeholder="description" />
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
