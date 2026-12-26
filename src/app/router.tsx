import { Center, Loader } from "@mantine/core";
import { createBrowserRouter } from "react-router-dom";
import { paths } from "@/shared/paths";
import { GuestOnly } from "./GuestOnly";
import { AppShellLayout } from "./layouts/AppShellLayout";
import { NotFoundPage } from "./NotFoundPage";
import { RequireAuth } from "./RequireAuth";
import { RouteError } from "./RouteError";
import { TextsOnly } from "./TextsOnly";

// Pages are lazy-loaded so each one is its own chunk.
export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    // Shown while the first page's chunk loads.
    hydrateFallbackElement: (
      <Center mih="100vh">
        <Loader />
      </Center>
    ),
    children: [
      // Logged out only; a logged-in user goes to the app
      {
        element: <GuestOnly />,
        children: [
          { path: paths.home, lazy: async () => ({ Component: (await import("@/features/landing/pages/LandingPage")).LandingPage }) },
          { path: paths.login, lazy: async () => ({ Component: (await import("@/features/auth/pages/LoginPage")).LoginPage }) },
          { path: paths.signup, lazy: async () => ({ Component: (await import("@/features/auth/pages/SignUpPage")).SignUpPage }) },
        ],
      },

      {
        element: <RequireAuth />,
        children: [
          // Logged in, with the top navigation
          {
            element: <AppShellLayout />,
            errorElement: <RouteError />,
            children: [
              { path: paths.search, lazy: async () => ({ Component: (await import("@/features/words/pages/SearchPage")).SearchPage }) },
              { path: paths.vocabulary, lazy: async () => ({ Component: (await import("@/features/words/pages/VocabularyPage")).VocabularyPage }) },
              { path: paths.newWord, lazy: async () => ({ Component: (await import("@/features/words/pages/NewWordPage")).NewWordPage }) },
              { path: paths.games, lazy: async () => ({ Component: (await import("@/features/games/pages/GamesPage")).GamesPage }) },
              // Private deployments only
              {
                element: <TextsOnly />,
                children: [
                  { path: paths.texts, lazy: async () => ({ Component: (await import("@/features/texts/pages/TextsPage")).TextsPage }) },
                  { path: paths.newText, lazy: async () => ({ Component: (await import("@/features/texts/pages/NewTextPage")).NewTextPage }) },
                  { path: paths.text(":textId"), lazy: async () => ({ Component: (await import("@/features/texts/pages/TextPage")).TextPage }) },
                  { path: paths.editText(":textId"), lazy: async () => ({ Component: (await import("@/features/texts/pages/EditTextPage")).EditTextPage }) },
                ],
              },
            ],
          },
          // Logged in, full screen (a game in progress)
          { path: paths.game(":gameId"), lazy: async () => ({ Component: (await import("@/features/games/pages/GamePage")).GamePage }) },
        ],
      },

      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
