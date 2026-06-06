import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

// Unit tests target the pure logic (readiness math, FSRS wrapper). The `@/`
// alias mirrors tsconfig so source imports resolve the same way they do in Next.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
  test: {
    include: ["lib/**/*.test.ts"],
    environment: "node",
  },
})
