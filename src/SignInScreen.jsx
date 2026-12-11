import React from 'react';

export default function SignInScreen({ onSignIn, onSample }) {
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-800 bg-slate-900 p-8 sm:p-12">
        <h1 className="text-4xl font-bold tracking-tight">NaijaBudget Pro</h1>
        <p className="mt-4 text-lg text-slate-200">
          Compare state budgets, track quarterly performance, and inspect public projects in Eagle Eye.
        </p>
        <p className="mt-4 text-sm text-slate-300">
          Your workspace is saved in this browser. Export a backup before clearing browser data or switching devices.
        </p>
        <button
          type="button"
          className="mt-8 rounded-xl bg-teal-300 px-5 py-3 font-semibold text-slate-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4"
          onClick={() => onSignIn({ name: 'Local workspace' })}
        >
          Open local workspace
        </button>
        {onSample && <button type="button" onClick={onSample} className="mt-4 block rounded-xl border border-teal-300 px-5 py-3 font-semibold text-teal-100 sm:ml-3 sm:inline-block">Explore a sample budget</button>}
      </section>
    </main>
  );
}
