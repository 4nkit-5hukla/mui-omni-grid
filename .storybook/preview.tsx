import { useMemo } from "react";
import type { Preview, StoryFn, StoryContext } from "@storybook/react";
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

const withMuiTheme = (Story: StoryFn, context: StoryContext) => {
  const mode = (context.globals.themeMode as "light" | "dark") || "light";
  const isDocs = context.viewMode === "docs";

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
          p: isDocs ? 1.5 : 3,
          bgcolor: isDocs ? "transparent" : "background.default",
          color: "text.primary",
          boxSizing: "border-box",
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
          ],
          "Components",
          ["OmniGrid"],
        ],
      },
    },
    docs: {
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
