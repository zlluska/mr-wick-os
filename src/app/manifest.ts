import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MR. WICK OS",
    short_name: "Mr. WICK",
    description:
      "Sistema Operacional MR. WICK: Alfaiataria, Ajustes, Auditoria e Gestao Executiva.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0A0D0C",
    theme_color: "#0A0D0C",
    orientation: "any",
    icons: [
      {
        src: "/brand/mr-wick-mark.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
