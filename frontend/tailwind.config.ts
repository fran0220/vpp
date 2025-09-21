import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/styles/**/*.css",
  ],
  future: {
    hoverOnlyWhenSupported: true,
  },
  // Tailwind CSS 4: 主题通过CSS @theme指令定义，不需要JavaScript配置
  // 所有颜色、间距、动画等都在 src/styles/theme/electric-theme.css 中定义
};

export default config;
