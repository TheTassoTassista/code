# @modrinth/ui

The shared Vue 3 component library used by the [Icarus app](../../apps/app-frontend). Components are platform-agnostic, with platform-specific behavior provided through dependency injection.

## Structure

```
src/
├── components/   # Vue components, grouped by feature
├── composables/  # Composition API hooks
├── layouts/      # Shared page layouts
├── providers/    # Dependency injection contexts
├── utils/        # Utility functions and constants
├── locales/      # Translations
├── styles/       # Tailwind CSS utilities
└── stories/      # Storybook stories
```

Everything public is re-exported from [`index.ts`](./index.ts).

## Development

Browse and develop components in isolation with Storybook, from the repository root:

```bash
pnpm storybook
```

## License

Licensed under the GNU General Public License v3. See [COPYING.md](./COPYING.md) for details.
