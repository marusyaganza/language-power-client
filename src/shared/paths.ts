// App routes, in one place. The router (src/app/router.tsx) maps them to pages.

export const paths = {
  home: "/",
  login: "/login",
  signup: "/signup",
  search: "/words/search",
  vocabulary: "/words/vocabulary",
  newWord: "/words/new",
  games: "/games",
  game: (gameId: number | string) => `/games/${gameId}`,
  texts: "/texts",
  newText: "/texts/new",
  text: (textId: number | string) => `/texts/${textId}`,
  editText: (textId: number | string) => `/texts/${textId}/edit`,
} as const;
