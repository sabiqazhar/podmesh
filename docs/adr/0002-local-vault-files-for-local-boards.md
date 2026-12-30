# Local vault files are the canonical store for local boards

PRD US-12 says local boards live permanently in local SQLite, while `design.md` defines a desktop vault as a real folder that mirrors disk. We chose the local vault folder as the canonical store for **Local boards**, with each board stored as a self-contained versioned **Board file**. SQLite holds app state, recovery drafts, indexes, and later **Cloud board** offline cache. This keeps user data inspectable and avoids two masters, at the cost of updating US-12's wording and owning filesystem conflict handling.
