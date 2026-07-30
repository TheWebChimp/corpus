# Namespaced Multi-Instance State (useState por slug)

## Patrón

Un mismo composable que maneja estado independiente por slug. Cada instancia tiene su propio `useState` namespaced. Datos compartidos (account options) usan una key sin slug.

```js
// composables/use-expert.js
export function useExpert(slug = 'isabel') {
  const { apiFetch } = useApi()
  const router = useRouter()

  const ns = (key) => `expert:${slug}:${key}`
  const conversations = useState(ns('conversations'), () => [])
  const activeId = useState(ns('active-id'), () => null)
  const messages = useState(ns('messages'), () => [])
  const artifacts = useState(ns('artifacts'), () => [])
  const listings = useState(ns('listings'), () => [])
  const sending = useState(ns('sending'), () => false)
  const error = useState(ns('error'), () => null)
  const loading = useState(ns('loading'), () => false)

  const active = computed(() => conversations.value.find((c) => c.id === activeId.value) || null)

  const baseUrl = slug === 'isabel' ? '/isabel' : `/expertos/${slug}`

  // Shared account options (not namespaced — same across all experts)
  const accountOptions = useState('expert:account-options', () => ({ ga: null, gads: null, meta: null }))

  async function loadConversations() { /* ... */ }
  async function loadMessages(initial = false) { /* ... */ }
  async function switchTo(id, { navigate = true, hydrate = true } = {}) { /* ... */ }
  function startPolling() { /* ... */ }
  function stopPolling() { /* ... */ }
  async function send(text) { /* ... */ }

  return {
    slug, baseUrl, conversations, active, activeId, messages, artifacts, listings,
    sending, error, loading, loadConversations, loadMessages, loadArtifacts, loadListings,
    switchTo, send, createNew, rename, updateConversation, archive,
    deleteArtifact, retryArtifact, deleteListing, accountOptions,
    loadGaProperties, loadGoogleAdsAccounts, loadMetaAccounts,
    startPolling, stopPolling,
  }
}
```

## Retrocompat alias

```js
// composables/use-isabel.js
export function useIsabel() {
  return useExpert('isabel')
}
```

## Namespace function

```js
const ns = (key) => `expert:${slug}:${key}`
// Produce keys como "expert:isabel:conversations", "expert:juan:messages"
// Cada slug tiene su propio state sin colisiones.
```

## Cuándo usarlo

- Múltiples instancias del mismo tipo de entidad en paralelo (ej: expertos de IA)
- Datos globales que viven aparte del estado namespaced (account options)
- Migración gradual: wrapper legacy que delega al composable namespaced sin cambiar imports
