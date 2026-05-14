"use client";

import { useEffect, useState } from "react";
import Shell from "../components/Shell";

export default function Page() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    fetch("http://localhost:3001/auth/me", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data) setUser(data);
      })
      .catch(() => {});
  }, []);

  return (
    <Shell user={user}>
      <h1 className="text-5xl font-black">Server Settings</h1>
      <p className="text-zinc-400 mt-2">Configuration globale des modules Kaneki Bot.</p>

      <div className="grid grid-cols-2 gap-5 mt-10">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-2xl font-black">Modules</h3>
          <div className="mt-5 space-y-3">
            <label className="flex gap-3"><input type="checkbox" defaultChecked /> Tickets enabled</label>
            <label className="flex gap-3"><input type="checkbox" defaultChecked /> Economy enabled</label>
            <label className="flex gap-3"><input type="checkbox" defaultChecked /> Levels enabled</label>
            <label className="flex gap-3"><input type="checkbox" defaultChecked /> Anti-raid enabled</label>
          </div>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-3xl">
          <h3 className="text-2xl font-black">Branding</h3>
          <input className="mt-5 w-full bg-black border border-zinc-800 p-4 rounded-xl" defaultValue="Kaneki Bot" />
          <button className="mt-4 bg-indigo-600 px-5 py-3 rounded-xl font-bold">Sauvegarder</button>
        </div>
      </div>
    </Shell>
  );
}
