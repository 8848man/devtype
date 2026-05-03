import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), "");
  const env = {
    ...fileEnv,
    ...process.env,
  };

  const appConfig = {
    supabaseUrl: env.VITE_SUPABASE_URL || env.SUPABASE_URL || "",
    supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || "",
    kakaoJavascriptKey: env.VITE_KAKAO_JAVASCRIPT_KEY || env.KAKAO_JAVASCRIPT_KEY || "",
  };

  return {
    define: {
      __APP_CONFIG__: JSON.stringify(appConfig),
    },
  };
});
