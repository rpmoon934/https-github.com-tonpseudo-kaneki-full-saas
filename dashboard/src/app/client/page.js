"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { clientApi, clearClientToken } from "./clientApi";

export default function ClientHome() {
  const [me, setMe] = useState(null);

  async function load() {
    const data = await clientApi("/me").catch(() => null);
    if (data?.ok) setMe(data);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <main className="min-h-screen bg-black text-white overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#4f46e5_0,transparent_35%),radial-gradient(circle_at_bottom_left,#7c3aed_0,transparent_30%)] opacity-25" />

      <div className="relative max-w-7xl mx-auto px-8 py-10">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-black text-indigo-400">Kaneki Bot</h1>
            <p className="text-zinc-400 mt-1">Client Portal - SaaS Panel</p>
          </div>

          <div className="flex gap-3">
            <Link href="/client/login" className="bg-zinc-900 border border-zinc-800 hover:border-indigo-500 px-5 py-3 rounded-2xl font-bold transition">
              Connexion
            </Link>
            <Link href="/client/register" className="bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-2xl font-bold transition">
              Creer un compte
            </Link>
          </div>
        </header>

        <section className="mt-16 grid grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex bg-indigo-600/20 border border-indigo-500/40 text-indigo-200 px-4 py-2 rounded-full font-bold">
              Panel client professionnel
            </div>

            <h2 className="text-7xl font-black mt-6 leading-tight">
              Gere ton bot Discord avec une licence Kaneki.
            </h2>

            <p className="text-zinc-400 text-xl mt-6 leading-relaxed">
              Connecte ton compte, active ton abonnement, gere tes licences et configure ton bot depuis un espace client simple et moderne.
            </p>

            <div className="flex gap-4 mt-8">
              <Link href="/client/register" className="bg-indigo-600 hover:bg-indigo-500 px-7 py-4 rounded-2xl font-black transition">
                Commencer maintenant
              </Link>
              <Link href="/client/billing" className="bg-zinc-900 border border-zinc-800 hover:border-yellow-400 px-7 py-4 rounded-2xl font-black transition">
                Voir les offres
              </Link>
            </div>
          </div>

          <div className="bg-zinc-900/80 border border-zinc-800 rounded-[2rem] p-7 shadow-2xl">
            <div className="grid grid-cols-2 gap-4">
              <Stat title="Licences" value={me?.licenses?.length || 0} />
              <Stat title="Serveurs" value={me?.client?.guilds?.length || 0} />
              <Stat title="Paiement" value="PayPal" />
              <Stat title="Status" value={me?.client?.paid ? "Premium" : "Free"} />
            </div>

            {me?.client ? (
              <div className="mt-6 bg-black border border-zinc-800 rounded-3xl p-6">
                <p className="text-zinc-400">Connecte en tant que</p>
                <h3 className="text-3xl font-black mt-1">{me.client.username}</h3>
                <p className="text-zinc-500 mt-2">Plan actuel : {me.client.plan}</p>

                <div className="grid grid-cols-3 gap-3 mt-6">
                  <Link href="/client/billing" className="bg-yellow-500 text-black p-4 rounded-xl font-black text-center">
                    Billing
                  </Link>
                  <Link href="/client/licenses" className="bg-indigo-600 p-4 rounded-xl font-black text-center">
                    Licences
                  </Link>
                  <button onClick={() => { clearClientToken(); location.reload(); }} className="bg-red-600 p-4 rounded-xl font-black">
                    Quitter
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 bg-black border border-zinc-800 rounded-3xl p-6">
                <h3 className="text-2xl font-black">Ton espace client</h3>
                <p className="text-zinc-400 mt-2">
                  Cree un compte ou connecte-toi pour acceder a tes licences.
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-3 gap-6 mt-16">
          <Offer
            title="Free"
            price="0 EUR"
            text="Compte client, connexion et liaison Discord."
            features={["Espace client", "Liaison Discord", "Support basic"]}
          />
          <Offer
            title="Premium"
            price="4.99 EUR"
            text="Bot avec licence serveur et modules PRO."
            features={["Tickets avances", "Giveaways PRO", "Dashboard serveur"]}
            highlighted
          />
          <Offer
            title="Total Access"
            price="19.99 EUR"
            text="Acces complet, multi-serveur et support prioritaire."
            features={["Modules illimites", "Multi serveur", "Support prioritaire"]}
          />
        </section>
      </div>
    </main>
  );
}

function Stat({ title, value }) {
  return (
    <div className="bg-black border border-zinc-800 rounded-2xl p-5">
      <p className="text-zinc-500 text-sm">{title}</p>
      <p className="text-3xl font-black mt-2">{value}</p>
    </div>
  );
}

function Offer({ title, price, text, features, highlighted }) {
  return (
    <div className={`rounded-[2rem] p-7 border ${highlighted ? "bg-indigo-600/20 border-indigo-500 shadow-2xl shadow-indigo-900/30" : "bg-zinc-900 border-zinc-800"}`}>
      <h2 className="text-3xl font-black">{title}</h2>
      <p className="text-yellow-400 text-5xl font-black mt-4">{price}</p>
      <p className="text-zinc-400 mt-4 min-h-[48px]">{text}</p>

      <div className="space-y-3 mt-6">
        {features.map((feature) => (
          <div key={feature} className="bg-black border border-zinc-800 rounded-xl p-3">
            {feature}
          </div>
        ))}
      </div>

      <Link href="/client/register" className={`block text-center mt-6 p-4 rounded-xl font-black ${highlighted ? "bg-indigo-600 hover:bg-indigo-500" : "bg-zinc-800 hover:bg-zinc-700"}`}>
        Commencer
      </Link>
    </div>
  );
}
