export const ENGINE_BASE_URL = '/external'

export const engineFolders = {
  engine: 'xr',
  slam: 'xr-binary',
  extras: 'xrextras',
} as const

export const engineUrls = {
  engineScript: `${ENGINE_BASE_URL}/${engineFolders.engine}/xr.js`,
  extrasScript: `${ENGINE_BASE_URL}/${engineFolders.extras}/xrextras.js`,
  slamChunk: `${ENGINE_BASE_URL}/${engineFolders.slam}/xr-slam.js`,
} as const
