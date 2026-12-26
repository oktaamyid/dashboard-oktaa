import { defineTheme } from "@astryxdesign/core/theme";
import { neutralTheme } from "@astryxdesign/theme-neutral";

export const oktaaTheme = defineTheme({
  name: "oktaa",
  extends: neutralTheme,
  components: {
    "side-nav-item": {
      base: {
        borderRadius: "9999px",
      },
    },
    button: {
      base: {
        borderRadius: "9999px",
      },
    },
  },
});

export default oktaaTheme;
