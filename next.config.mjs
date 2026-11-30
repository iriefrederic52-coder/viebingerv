/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Autorise le serveur de développement à recevoir les requêtes HMR depuis
  // le téléphone ou un autre poste du réseau local. Ajoutez l'adresse IP du
  // poste qui ouvre le site si elle change.
  allowedDevOrigins: ["192.168.1.71"],
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
