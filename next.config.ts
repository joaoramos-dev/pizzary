import type { NextConfig } from "next";

// quem volta ao site não baixa de novo o filme e as imagens; trocas aparecem em até um dia
const guardar = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const config: NextConfig = {
  headers: async () => (process.env.NODE_ENV === "production" ? ["/filme/:arq*", "/img/:arq*"].map((source) => ({ source, headers: guardar })) : []),
};
export default config;
