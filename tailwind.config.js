const { themeColors } = require("./theme.config");
const plugin = require("tailwindcss/plugin");

// Colors are CSS variables holding HEX values (set by lib/theme-provider).
// A plain `var(--color-x)` string makes Tailwind skip opacity modifiers
// (bg-primary/90 etc. generate nothing), so DEFAULT uses the function form:
// opacity modifiers become color-mix(), the base case resolves through
// Tailwind's own --tw-*-opacity variable (always 1 unless a */opacity
// utility overrides the color entirely).
const withAlpha = (name) => ({ opacityValue }) => {
  if (opacityValue === undefined) return `var(--color-${name})`;
  const numeric = Number(opacityValue);
  if (Number.isNaN(numeric)) {
    return `color-mix(in srgb, var(--color-${name}) calc(${opacityValue} * 100%), transparent)`;
  }
  return `color-mix(in srgb, var(--color-${name}) ${numeric * 100}%, transparent)`;
};

const tailwindColors = Object.fromEntries(
  Object.entries(themeColors).map(([name, swatch]) => [
    name,
    {
      DEFAULT: withAlpha(name),
      light: swatch.light,
      dark: swatch.dark,
    },
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  // Scan all component and app files for Tailwind classes
  content: ["./app/**/*.{js,ts,tsx}", "./components/**/*.{js,ts,tsx}", "./lib/**/*.{js,ts,tsx}", "./hooks/**/*.{js,ts,tsx}"],

  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: tailwindColors,
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      addVariant("light", ':root:not([data-theme="dark"]) &');
      addVariant("dark", ':root[data-theme="dark"] &');
    }),
  ],
};
