import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MR. WICK OS",
    short_name: "Mr. WICK",
    description:
      "Sistema Operacional MR. WICK: Alfaiataria, Ajustes, Auditoria e Gestao Executiva.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#1C1917",
    orientation: "any",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
