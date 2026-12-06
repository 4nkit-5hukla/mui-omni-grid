import { useEffect, useMemo, useState } from "react";
import type { Preview, StoryFn, StoryContext } from "@storybook/react";
import { DocsContainer, type DocsContainerProps } from "@storybook/blocks";
import { themes } from "@storybook/theming";
import { ThemeProvider, createTheme, CssBaseline, Box } from "@mui/material";

export const globalTypes = {
  themeMode: {
    name: "Theme Mode",
    description: "Global theme mode for MUI components",
    defaultValue: "light",
    toolbar: {
      icon: "mirror",
      items: [
        { value: "light", title: "Light Theme", icon: "sun" },
        { value: "dark", title: "Dark Theme", icon: "moon" },
      ],
      dynamicTitle: true,
    },
  },
};

function readInitialThemeMode(context: any): "light" | "dark" {
  const storeMode = context?.store?.userGlobals?.globals?.themeMode;
  if (storeMode === "dark" || storeMode === "light") return storeMode;
  if (typeof window !== "undefined") {
    const globalsParam = new URLSearchParams(window.location.search).get("globals");
    if (globalsParam?.includes("themeMode:dark")) return "dark";
  }
  return "light";
}

function ThemedDocsContainer({ children, context }: DocsContainerProps) {
  const [mode, setMode] = useState<"light" | "dark">(() =>
    readInitialThemeMode(context)
  );

  useEffect(() => {
    const channel = (context as any)?.channel;
    if (!channel) return;
    const handler = ({ globals }: { globals?: Record<string, any> }) => {
      if (globals?.themeMode === "dark" || globals?.themeMode === "light") {
        setMode(globals.themeMode);
      }
    };
    channel.on("globalsUpdated", handler);
    return () => channel.off("globalsUpdated", handler);
  }, [context]);

  useEffect(() => {
    document.documentElement.dataset.sbThemeMode = mode;
  }, [mode]);

  return (
    <DocsContainer
      context={context}
      theme={mode === "dark" ? themes.dark : themes.light}
    >
      {children}
    </DocsContainer>
  );
}

const withMuiTheme = (Story: StoryFn, context: StoryContext) => {
  const mode = (context.globals.themeMode as "light" | "dark") || "light";
  const isDocs = context.viewMode === "docs";

  useEffect(() => {
    document.documentElement.dataset.sbThemeMode = mode;
  }, [mode]);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: mode === "dark" ? "#38bdf8" : "#0284c7",
          },
          secondary: {
            main: "#a855f7",
          },
          background: {
            default: mode === "dark" ? "#0b0f19" : "#f8fafc",
            paper: mode === "dark" ? "#111827" : "#ffffff",
          },
        },
        shape: {
          borderRadius: 8,
        },
      }),
    [mode]
  );

  return (
    <ThemeProvider theme={theme}>
      {!isDocs && <CssBaseline />}
      <Box
        sx={{
          minHeight: isDocs ? "auto" : "100vh",
          p: { xs: isDocs ? 1 : 1.5, sm: isDocs ? 1.5 : 3 },
          bgcolor: "background.default",
          color: "text.primary",
          borderRadius: isDocs ? 1 : 0,
          border: isDocs ? 1 : 0,
          borderColor: "divider",
          boxSizing: "border-box",
          maxWidth: "100%",
        }}
      >
        <Story />
      </Box>
    </ThemeProvider>
  );
};

const preview: Preview = {
  decorators: [withMuiTheme],
  parameters: {
    layout: "fullscreen",
    options: {
      storySort: {
        order: [
          "Documentation",
          [
            "Introduction",
            "Rows & Columns",
            "Sorting & Filtering",
            "Selection & Editing",
            "Grouping, Tree Data & Details",
            "Server Data, Export & API",
            "Styling & Classes",
          ],
          "Components",
          ["OmniGrid"],
        ],
      },
    },
    docs: {
      container: ThemedDocsContainer,
      toc: {
        contentsSelector: ".sbdocs-content",
        headingSelector: "h2, h3",
        title: "On this page",
      },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
  },
};

export default preview;
