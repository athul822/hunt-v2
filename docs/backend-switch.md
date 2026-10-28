$env:NODE_ENV="production"; npx expo run:android
IMPORTANT

Always include -c (or --clear) when switching environments. Metro aggressively caches bundled files and inlined EXPO_PUBLIC_* variables. Without clearing the cache, it may continue serving the previously cached Supabase URL.