"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clientApi } from "../clientApi";

export default function ClientLicensesPage() {
  const [me, setMe] = useState(null);

  useEffect(() => {
    clientApi("/me").then((data) => {
      if (data?.ok) setMe(data);
    });
  }, []);

  return (
    <main className="min-h-screen bg-black text-white p-8">
      <div className="max-w-6xl mx-auto">
        <Link href="/client" className="text-zinc-400">Retour</Link>
        <h1 className="text-5xl font-black mt-4">Mes licences</h1>
        <p className="text-zinc-400 mt-2">Toutes les licences liees a ton compte client.</p>

        <div className="space-y-4 mt-8">
          {(me?.licenses || []).map((l) => (
            <div key={l.id} className="grid grid-cols-5 gap-4 bg-zinc-900 border border-zinc-800 rounded-3xl p-5">
              <div>
                <p className="text-zinc-500 text-sm">Cle</p>
                <p className="font-black break-all">{l.key}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-sm">Plan</p>
                <p>{l.plan}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-sm">Serveur</p>
                <p>{l.guildId || "-"}</p>
              </div>
              <div>
                <p className="text-zinc-500 text-sm">Statut</p>
                <p className={l.active ? "text-green-400 font-black" : "text-red-400 font-black"}>
                  {l.active ? "ACTIVE" : "OFF"}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 text-sm">Expire</p>
                <p>{l.expiresAt ? new Date(l.expiresAt).toLocaleDateString() : "Jamais"}</p>
              </div>
            </div>
          ))}

          {!me?.licenses?.length && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 text-zinc-400">
              Aucune licence active.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
