export interface Theme {
  name: string;
  id?: string;
  primary?: string;
  auto?: boolean;
  hidden?: boolean;
  css?: Record<string, Record<string, string>>;
  flavors?: string[];
}

export const removedThemes = ["Fractal", "Molten", "Sunset"];

export const themes: Theme[] = [
  {
    name: "Automatic",
    auto: true,
  },
  {
    name: "Dark",
    primary: "#151515",
  },
  {
    name: "Light",
    primary: "#fff",
  },
  {
    name: "OLED",
    primary: "#000000",
  },
  {
    name: "Paper",
    primary: "#2d4bc7",
  },
  {
    name: "Top Hat",
    primary: "#ff5861",
  },
  {
    name: "Basalt",
    primary: "#e8955a",
  },
  {
    name: "Zen",
    primary: "#d1cfc0",
  },
  {
    name: "Turtle",
    primary: "#028746",
  },
  {
    name: "Metallic",
    primary: "#2a7152",
  },
  {
    name: "Valve",
    primary: "#1a9fff",
  },
  {
    name: "Ultraviolet",
    primary: "#b49cff",
  },
  {
    name: "Mulberry",
    primary: "#ffb088",
  },
  {
    name: "Nord",
    primary: "#88c0d0",
  },
  {
    name: "Catppuccin",
    primary: "#89b4fa",
    flavors: [
      "Catppuccin Mocha",
      "Catppuccin Macchiato",
      "Catppuccin Frappé",
      "Catppuccin Latte",
    ],
  },
  {
    id: "echo",
    name: "Echo",
    primary: "#4caf50",
    hidden: true,
    css: {
      ".sidebar": {
        position: "relative",
      },
      ".sidebar::before": {
        content: "''",
        "box-shadow": "0 5px 200px var(--color-primary)",
        width: "100%",
        height: "100%",
        transform: "translateY(-100%)",
        position: "absolute",
      },
      ".sidebar > :first-child": {
        background: "transparent",
      },
    },
  },
  {
    name: "Truffle",
    primary: "#ffffff",
    hidden: true,
    css: {
      body: {
        "background-image":
          "linear-gradient(to right, #192525 1px, transparent 1px), linear-gradient(to bottom, #192525 1px, transparent 1px)",
        "background-size": "3rem 3rem",
        "background-position": "center",
      },
    },
  },
  {
    name: "Space",
    primary: "#1d4ed8",
    hidden: true,
    css: {
      ".logo": {
        filter: "drop-shadow(0 0 32px var(--color-primary))",
      },
    },
  },
  {
    name: "Snail",
    primary: "#ff637f",
    hidden: true,
  },
  {
    name: "Lime",
    primary: "#d8fa99",
    hidden: true,
  },
  {
    name: "Phosphor",
    primary: "#3dff7a",
    hidden: true,
  },
];
