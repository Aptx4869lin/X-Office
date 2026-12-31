/** Browser-safe settings surface. Keep Node-backed transports out of renderer bundles. */
export type {
  AiCustomCompat,
  AiCustomEndpoint,
  AiCustomModelProfile,
  AiCustomProfile,
  AiCustomProtocol,
  AiProviderConfig,
  AiProviderId,
  AiProviderMeta,
  AiSettings,
  CodexModelCatalog,
} from './types'
export {
  AI_PROVIDERS,
  activeProvider,
  cloudToolsEnabled,
  DEFAULT_MAX_OUTPUT_TOKENS,
  MAX_MAX_OUTPUT_TOKENS,
  MIN_MAX_OUTPUT_TOKENS,
  clampMaxOutputTokens,
} from './providers'
export {
  activeCustomEndpoint,
  customEndpointLabel,
  newCustomEndpointId,
  removeCustomEndpoint,
  resolveCustomEndpoints,
  selectCustomEndpoint,
  upsertCustomEndpoint,
} from './custom-endpoints'
export { addAiSource, listAiSources, removeAiSource, selectAiSource } from './ai-sources'
export type { AiSource } from './ai-sources'
export { vendorOf } from './vendor-account'
export {
  AI_CUSTOM_PROTOCOLS,
  declaredModelProfile,
  normalizeCustomProfile,
  resolveCustomProfile,
} from './custom-profile'
export type { ResolvedCustomProfile } from './custom-profile'
export { builtInAiEnabled, withoutBuiltInAi } from './builtin-ai'
export { isOpenAiChatModel, liveModelList } from './live-models'
export { AI_WATCHDOG_MAX_TIMEOUT_MS } from './watchdog'
export {
  endpointSupportsVision,
  getProviderAdapter,
  isUnsupportedImageInputError,
  modelLacksVision,
} from './registry'
export { thinkingShapeFor, type ThinkingEffort, type ThinkingShape } from './thinking-effort'
export {
  AI_MEDIA_PROVIDERS,
  activeMediaConfig,
  imageGenerationAvailable,
  mediaAnalysisAvailable,
} from './media'
export { AI_SEARCH_PROVIDERS } from './search-settings'
