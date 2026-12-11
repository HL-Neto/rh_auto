/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pacotes que leem arquivos próprios em tempo de execução ficam fora do bundle.
  serverExternalPackages: ["firebase-admin", "unpdf"],
};

export default nextConfig;
