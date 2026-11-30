import Link from "next/link";

export default function Logo({ href = "/", className = "", priority = false }) {
  return (
    <Link href={href} className={`brand-logo ${className}`} aria-label="CRA Bingerville — Accueil">
      <img
        src="/brand/cra-logo.jpeg"
        alt="Logo de la Commission Régionale des Arbitres de Bingerville"
        width="1224"
        height="676"
        fetchPriority={priority ? "high" : "auto"}
      />
    </Link>
  );
}
