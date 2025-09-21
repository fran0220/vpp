import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      // 允许使用 any 类型（临时解决方案）
      "@typescript-eslint/no-explicit-any": "warn",
      // 允许未使用的变量（以下划线开头的变量）
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          "argsIgnorePattern": "^_",
          "varsIgnorePattern": "^_",
          "caughtErrorsIgnorePattern": "^_"
        }
      ],
      // 允许空的接口
      "@typescript-eslint/no-empty-object-type": "warn",
      // 允许 require 导入
      "@typescript-eslint/no-require-imports": "warn",
      // 允许不安全的函数类型
      "@typescript-eslint/no-unsafe-function-type": "warn",
      // 允许转义字符
      "react/no-unescaped-entities": "warn",
      // React hooks 依赖检查改为警告
      "react-hooks/exhaustive-deps": "warn"
    }
  }
];

export default eslintConfig;
