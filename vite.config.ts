import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/chaos-primer/",
  test: {
    globals: true,
    environment: "node",
  },
});
